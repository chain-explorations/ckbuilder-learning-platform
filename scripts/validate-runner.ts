/** Developer-only: runs authored references, never submissions or database jobs.
 * Plain Docker here proves toolchain correctness only, not gVisor isolation.
 */
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  rm,
  chmod,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exercises, getExercise } from "../src/lib/curriculum";
import { command, compareOutput } from "../worker/sandbox";
const cases = [
  ...exercises.filter((e) => e.language !== "typescript" && e.tests.length),
  ...exercises
    .filter((e) => e.language !== "typescript" && e.tests.length)
    .map((e) => getExercise(e.id + "-retry")!),
  ...exercises.filter((e) => e.solution.includes("@ckb-ccc/core")),
];
let count = 0;
const image = process.env.RUNNER_IMAGE || "ckbuilder-runner:1";
for (const e of cases.filter(
  (e) =>
    !process.env.REFERENCE_IDS ||
    process.env.REFERENCE_IDS.split(",").includes(e.id),
)) {
  const dir = await mkdtemp(join(tmpdir(), "ckbuilder-authored-"));
  await mkdir(join(dir, "source"));
  await writeFile(
    join(dir, "source", e.language === "typescript" ? "main.ts" : "main.rs"),
    e.solution,
  );
  const name = "ckbuilder-ref-" + e.id;
  try {
    const boot = await command([
      "run",
      "--rm",
      "--detach",
      "--name",
      name,
      "--network=none",
      "--read-only",
      "--memory=768m",
      "--cpus=1",
      "--pids-limit=128",
      "--cap-drop=ALL",
      "--security-opt=no-new-privileges",
      "--user=65534:65534",
      "--tmpfs=/work:rw,exec,nosuid,size=384m,mode=1777",
      "--tmpfs=/tmp:rw,noexec,nosuid,size=64m",
      "--mount",
      `type=bind,src=${dir}/source,dst=/submission,readonly`,
      image,
      "sleep",
      "300",
    ]);
    if (boot.code) throw new Error(boot.stderr);
    const compiled = await command(
      [
        "exec",
        name,
        ...(e.language === "typescript"
          ? ["node", "/opt/runner/compile.mjs"]
          : ["/opt/runner/compile-rust.sh", e.language]),
      ],
      "",
      120000,
    );
    if (compiled.code)
      throw new Error(e.id + " compilation: " + compiled.stderr);
    for (const t of e.tests) {
      const run = await command(
        [
          "exec",
          "-i",
          name,
          ...(e.language === "typescript"
            ? ["node", "/opt/runner/execute.mjs"]
            : e.language === "rust"
              ? ["/work/program"]
              : ["/opt/runner/harness", "/work/script"]),
        ],
        JSON.stringify(t.input),
      );
      if (run.code || !compareOutput(run.stdout, t.expected))
        throw new Error(e.id + " result: " + run.stdout + " " + run.stderr);
      count++;
    }
    console.log(
      e.id +
        ": " +
        e.tests.length +
        " authored cases verified (" +
        e.language +
        ")",
    );
  } finally {
    await command(["rm", "-f", name]).catch(() => {});
    await rm(dir, { recursive: true, force: true });
  }
}
// Compile the reviewed integration contract, then export its actual binary for devnet deployment.
const dir = await mkdtemp(join(tmpdir(), "ckbuilder-contract-"));
await writeFile(
  join(dir, "main.rs"),
  await readFile("contracts/counter/main.rs"),
);
const name = "ckbuilder-capstone-build";
try {
  await command([
    "run",
    "--rm",
    "--detach",
    "--name",
    name,
    "--network=none",
    "--read-only",
    "--memory=768m",
    "--tmpfs=/work:rw,exec,nosuid,size=384m,mode=1777",
    "--tmpfs=/tmp:rw,noexec,nosuid,size=64m",
    "--mount",
    `type=bind,src=${dir},dst=/submission,readonly`,
    image,
    "sleep",
    "300",
  ]);
  const build = await command(
    ["exec", name, "/opt/runner/compile-rust.sh", "ckb"],
    "",
    120000,
  );
  if (build.code) throw new Error(build.stderr);
  await mkdir("artifacts/devnet", { recursive: true });
  const copy = await command(["exec", name, "base64", "-w0", "/work/script"]);
  if (copy.code) throw new Error(copy.stderr);
  await writeFile(
    "artifacts/devnet/counter",
    Buffer.from(copy.stdout, "base64"),
  );
} finally {
  await command(["rm", "-f", name]).catch(() => {});
  await rm(dir, { recursive: true, force: true });
}
console.log(
  `Verified ${count} authored Rust/CKB/CCC cases and built the devnet contract. This does not verify runsc.`,
);
