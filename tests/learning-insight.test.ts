import test from "node:test";
import assert from "node:assert/strict";
import { getExercise } from "../src/lib/curriculum";
import { learningInsight } from "../src/lib/learning-insight";
test("a verified wrong cell answer becomes a sourced, tentative teaching question", () => {
  const e = getExercise("m1-1")!;
  const insight = learningInsight(e, {
    passed: false,
    assisted: false,
    created_at: new Date(),
    feedback: {
      mode: "objective",
      selected: "It is edited in place",
      feedback: "Incorrect",
    },
  });
  assert.equal(insight?.status, "hypothesis");
  assert.match(insight!.observation, /suggests/);
  assert.match(insight!.question, /immutable/);
  assert.ok(insight!.source.url.startsWith("https://"));
  assert.equal(
    learningInsight(e, {
      passed: true,
      assisted: false,
      created_at: new Date(),
      feedback: {},
    }),
    null,
  );
});
