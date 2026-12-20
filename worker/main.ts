import { mkdtemp, mkdir, writeFile, rm, chmod } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { getStore } from "../src/lib/store";
import { getExercise } from "../src/lib/curriculum";
import { filesSchema } from "../src/lib/validation";
import { command, compareOutput, sandboxArgs } from "./sandbox";
const runtime = process.env.RUNNER_RUNTIME || "runsc",
  image = process.env.RUNNER_IMAGE || "ckbuilder-runner:1",
  workdir = process.env.RUNNER_WORKDIR || tmpdir(),
  store = getStore();
if (runtime !== "runsc") throw new Error("RUNNER_RUNTIME must be runsc.");
const runtimes = await command(["info", "--format", "{{json .Runtimes}}"]);
if (!Object.hasOwn(JSON.parse(runtimes.stdout), "runsc"))
  throw new Error(
    "Docker does not expose runsc. Install the worker on a dedicated Linux sandbox host. No fallback will be used.",
  );
const imageCheck = await command(["image", "inspect", image]);
if (imageCheck.code)
  throw new Error("Build the runner image before starting the worker.");
const workerId = randomUUID();
let running = true;
process.on("SIGTERM", () => {
  running = false;
});
process.on("SIGINT", () => {
  running = false;
});
async function heartbeat() {
  await store.pool.query(
    "INSERT INTO worker_health(id,heartbeat,runtime) VALUES($1,now(),$2) ON CONFLICT(id) DO UPDATE SET heartbeat=now()",
    [workerId, runtime],
  );
}
await heartbeat();
const timer = setInterval(() => heartbeat().catch(console.error), 10000);
console.log("Isolated grader ready", workerId);
while (running) {
  await store.pool.query(
    "UPDATE jobs SET status='error',result='{\"feedback\":\"Worker interrupted. Your files are saved; submit again.\"}' WHERE status='running' AND claimed_at<now()-interval '5 minutes'",
  );
  const job = await store.tx(async (db) => {
    const j = (
      await db.query(
        "SELECT * FROM jobs WHERE status='queued' ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1",
      )
    ).rows[0];
    if (j)
      await db.query(
        "UPDATE jobs SET status='running',claimed_at=now() WHERE id=$1",
        [j.id],
      );
    return j;
  });
  if (!job) {
    await new Promise((r) => setTimeout(r, 1000));
    continue;
  }
  const startedAt = Date.now();
  await mkdir(workdir, { recursive: true });
  const dir = await mkdtemp(join(workdir, "ckbuilder-"));
  await chmod(dir, 0o777);
  const name = "ckbuilder-" + job.id;
  const run = (cmd: string[], input = "", timeout = 15000) =>
    command(["exec", "-i", name, ...cmd], input, timeout);
  try {
    const e = getExercise(job.exercise_id)!;
    const files = filesSchema.parse(job.files);
    for (const [path, source] of Object.entries(files)) {
      const target = join(dir, "submission", path);
      await mkdir(dirname(target), { recursive: true, mode: 0o755 });
      await writeFile(target, source, { mode: 0o644 });
    }
    const started = await command(
      sandboxArgs(runtime, image, name, dir, ["sleep", "300"]),
    );
    if (started.code) throw new Error(started.stderr);
    let compile;
    if (e.language === "typescript")
      compile = await run(["node", "/opt/runner/compile.mjs"]);
    else
      compile = await run(
        ["/opt/runner/compile-rust.sh", e.language],
        "",
        90000,
      );
    if (compile.code !== 0) {
      await store.finishJob(job.id, false, {
        mode: e.language,
        feedback: "Compilation failed.",
        diagnostics: compile.stderr.slice(-16000),
      });
      continue;
    }
    const checks = [];
    let diagnostic = "";
    for (let i = 0; i < e.tests.length; i++) {
      const t = e.tests[i];
      const result = await run(
        e.language === "typescript"
          ? ["node", "/opt/runner/execute.mjs"]
          : e.language === "rust"
            ? ["/work/program"]
            : ["/opt/runner/harness", "/work/script"],
        JSON.stringify(t.input),
        10000,
      );
      diagnostic += result.stderr.slice(0, 2000);
      checks.push({
        name: `Case ${i + 1}`,
        passed: result.code === 0 && compareOutput(result.stdout, t.expected),
      });
    }
    await store.finishJob(
      job.id,
      checks.every((t) => t.passed),
      {
        durationMs: Date.now() - startedAt,
        mode:
          e.language === "ckb"
            ? "CKB-VM validation"
            : e.language === "rust"
              ? "Host Rust execution"
              : "TypeScript execution",
        checks,
        feedback: checks.every((t) => t.passed)
          ? "All verification cases passed."
          : "Some verification cases failed. Revisit the objective and edge cases.",
        diagnostics: diagnostic.slice(0, 8000),
      },
    );
  } catch (err) {
    await store.finishJob(
      job.id,
      false,
      { feedback: err instanceof Error ? err.message : "Execution failed" },
      true,
    );
  } finally {
    await command(["rm", "-f", name]).catch(() => {});
    await rm(dir, { recursive: true, force: true });
  }
}
clearInterval(timer);
await store.pool.query("DELETE FROM worker_health WHERE id=$1", [workerId]);
await store.pool.end();
