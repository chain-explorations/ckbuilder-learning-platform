import { spawn } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
export function compareOutput(output: string, expected: unknown) {
  try {
    return isDeepStrictEqual(JSON.parse(output.trim()), expected);
  } catch {
    return false;
  }
}
export function sandboxArgs(
  runtime: string,
  image: string,
  name: string,
  directory: string,
  command: string[],
) {
  if (runtime !== "runsc")
    throw new Error(
      "Untrusted grading requires runsc; host and plain Docker fallback are disabled.",
    );
  return [
    "run",
    "--rm",
    "--detach",
    "--name",
    name,
    "--runtime=runsc",
    "--network=none",
    "--read-only",
    "--cpus=1",
    "--memory=768m",
    "--pids-limit=128",
    "--cap-drop=ALL",
    "--security-opt=no-new-privileges",
    "--user=65534:65534",
    "--tmpfs=/tmp:rw,noexec,nosuid,size=64m",
    "--tmpfs=/work:rw,exec,nosuid,size=384m,mode=1777",
    "--mount",
    `type=bind,src=${directory}/submission,dst=/submission,readonly`,
    "--workdir=/work",
    image,
    ...command,
  ];
}
export async function command(args: string[], input = "", timeout = 15000) {
  return new Promise<{ stdout: string; stderr: string; code: number }>(
    (resolve, reject) => {
      const p = spawn("docker", args, {
        stdio: ["pipe", "pipe", "pipe"],
        env: {
          NODE_ENV: process.env.NODE_ENV || "production",
          PATH: process.env.PATH,
          HOME: process.env.HOME,
          DOCKER_HOST: process.env.DOCKER_HOST,
        },
      });
      let stdout = "",
        stderr = "",
        limit = false;
      const timer = setTimeout(() => {
        limit = true;
        p.kill("SIGKILL");
      }, timeout);
      p.stdout.on("data", (b) => {
        stdout += b.toString();
        if (stdout.length + stderr.length > 65536) {
          limit = true;
          p.kill("SIGKILL");
        }
      });
      p.stderr.on("data", (b) => {
        stderr += b.toString();
        if (stdout.length + stderr.length > 65536) {
          limit = true;
          p.kill("SIGKILL");
        }
      });
      p.on("error", (e) => {
        clearTimeout(timer);
        reject(e);
      });
      p.on("close", (code) => {
        clearTimeout(timer);
        if (limit)
          reject(new Error("Execution exceeded its time or output budget."));
        else resolve({ stdout, stderr, code: code ?? 1 });
      });
      p.stdin.on("error", () => {});
      p.stdin.end(input);
    },
  );
}
