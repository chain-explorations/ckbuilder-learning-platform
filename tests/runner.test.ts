import test from "node:test";
import assert from "node:assert/strict";
import { compareOutput, sandboxArgs } from "../worker/sandbox";
test("grader compares returned values instead of trusting pass claims", () => {
  assert.equal(compareOutput('{"passed":true}', 42), false);
  assert.equal(compareOutput("42", 42), true);
  assert.equal(compareOutput('42\n{"passed":true}', 42), false);
  assert.equal(compareOutput('{"b":2,"a":1}', { a: 1, b: 2 }), true);
});
test("untrusted execution requires runsc and has no network or host credentials", () => {
  assert.throws(
    () => sandboxArgs("runc", "img", "task", "/tmp/task", ["node", "main.js"]),
    /runsc/,
  );
  const args = sandboxArgs("runsc", "img", "task", "/tmp/task", [
    "node",
    "main.js",
  ]);
  assert.ok(args.includes("--network=none"));
  assert.ok(args.includes("--read-only"));
  assert.ok(args.includes("--runtime=runsc"));
  assert.ok(!args.some((a) => a.includes("DATABASE_URL")));
});
