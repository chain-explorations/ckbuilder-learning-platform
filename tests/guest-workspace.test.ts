import test from "node:test";
import assert from "node:assert/strict";
import { guestWorkspaceKey, parseGuestWorkspace, starterFiles } from "../src/lib/guest-workspace";
import { publicExercise, getExercise } from "../src/lib/curriculum";

test("a guest draft has a stable exercise key and can be restored before account import", () => {
  const exercise = publicExercise(getExercise("m1-2")!);
  const files = { ...starterFiles(exercise), "notes.md": "I think capacity grows with occupied bytes." };
  assert.equal(guestWorkspaceKey("m1-2"), "ckbuilder:guest-workspace:m1-2");
  assert.deepEqual(parseGuestWorkspace(JSON.stringify(files)), files);
});

test("guest draft parser rejects malformed or unsafe files", () => {
  assert.equal(parseGuestWorkspace("not json"), null);
  assert.equal(parseGuestWorkspace(JSON.stringify({ "../secret.ts": "x" })), null);
  assert.equal(parseGuestWorkspace(JSON.stringify({ "main.ts": 42 })), null);
  assert.equal(parseGuestWorkspace(JSON.stringify({ "main.ts": "x".repeat(200001) })), null);
});
