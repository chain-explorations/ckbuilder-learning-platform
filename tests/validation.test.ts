import test from "node:test";
import assert from "node:assert/strict";
import { filesSchema, assertOrigin } from "../src/lib/validation";
test("workspace rejects traversal, executable manifests and oversized files", () => {
  assert.throws(() => filesSchema.parse({ "../secret": "x" }));
  assert.throws(() => filesSchema.parse({ "package.json": "{}" }));
  assert.throws(() => filesSchema.parse({ "main.ts": "x".repeat(210000) }));
  assert.deepEqual(
    filesSchema.parse({
      "main.ts": "export const x=1",
      "lib/math.ts": "export const y=2",
    }),
    { "main.ts": "export const x=1", "lib/math.ts": "export const y=2" },
  );
});
test("mutations require the configured origin, not request host", () => {
  assert.throws(() =>
    assertOrigin("https://evil.example", "https://learn.example"),
  );
  assert.throws(() => assertOrigin(null, "https://learn.example"));
  assert.doesNotThrow(() =>
    assertOrigin("https://learn.example", "https://learn.example"),
  );
});
