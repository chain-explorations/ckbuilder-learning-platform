import { exercises, getExercise } from "../src/lib/curriculum";
import { transpileModule, ModuleKind, ScriptTarget } from "typescript";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
await mkdir("artifacts/content", { recursive: true });
let count = 0;
for (const e of [
  ...exercises,
  ...exercises
    .filter((e) => e.kind !== "explain")
    .map((e) => getExercise(e.id + "-retry")!),
]) {
  if (e.language !== "typescript" || !e.tests.length) continue;
  const path = resolve("artifacts/content", e.id + ".mjs");
  await writeFile(
    path,
    transpileModule(e.solution, {
      compilerOptions: {
        module: ModuleKind.ESNext,
        target: ScriptTarget.ES2022,
      },
    }).outputText,
  );
  const { solve } = await import(pathToFileURL(path).href);
  for (const t of e.tests) {
    const actual = await solve(t.input);
    if (!isDeepStrictEqual(actual, t.expected))
      throw new Error(
        `${e.id}: expected ${JSON.stringify(t.expected)}, received ${JSON.stringify(actual)}`,
      );
    count++;
  }
}
console.log(
  `Validated ${count} authored TypeScript cases. Rust and CKB-VM need the runner toolchain; not claimed by this check.`,
);
await rm("artifacts/content", { recursive: true, force: true });
