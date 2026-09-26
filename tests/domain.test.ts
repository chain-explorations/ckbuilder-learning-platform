import test from "node:test";
import assert from "node:assert/strict";
import {
  curriculum,
  publicExercise,
  gradeObjective,
} from "../src/lib/curriculum";
import { nextActivity, masteryState, xpFor } from "../src/lib/learning";

test("curriculum contains six complete modules and server-only answer keys", () => {
  assert.equal(curriculum.length, 6);
  for (const module of curriculum) {
    assert.equal(module.exercises.length, 10);
    assert.equal(module.checkpoint.kind, "checkpoint");
    for (const e of [...module.exercises, module.checkpoint]) {
      assert.ok(e.sources.length);
      assert.ok(e.concepts.length);
      const p = publicExercise(e);
      assert.equal("solution" in p, false);
      assert.equal("tests" in p, false);
      assert.equal("answer" in p, false);
    }
  }
});
test("objective grading checks answers, never an arbitrary client pass flag", () => {
  const e = curriculum[0].exercises.find((e) => e.kind === "quiz")!;
  assert.equal(gradeObjective(e, e.answer).passed, true);
  assert.equal(gradeObjective(e, "definitely wrong").passed, false);
});
test("a repeated capacity misconception gets targeted practice", () => {
  const activity = nextActivity(
    [
      {
        exerciseId: "m2-2",
        concept: "capacity",
        passed: false,
        assisted: false,
        at: new Date().toISOString(),
      },
      {
        exerciseId: "m2-2",
        concept: "capacity",
        passed: false,
        assisted: false,
        at: new Date().toISOString(),
      },
    ],
    [],
  );
  assert.ok(activity.exercise.concepts.includes("capacity"));
  assert.match(activity.reason, /capacity|repair/i);
});
test("mastery requires distinct independent passes and later retrieval", () => {
  const now = Date.now();
  const a = {
    exerciseId: "m1-1",
    concept: "cells",
    passed: true,
    assisted: false,
    at: new Date(now - 86400000 * 3).toISOString(),
  };
  assert.equal(masteryState([a, a], now), "practicing");
  assert.equal(
    masteryState(
      [a, { ...a, exerciseId: "m1-2", at: new Date(now).toISOString() }],
      now,
    ),
    "demonstrated",
  );
  assert.equal(
    masteryState([a, { ...a, exerciseId: "m1-2", assisted: true }], now),
    "practicing",
  );
  assert.equal(
    masteryState(
      [
        a,
        {
          ...a,
          exerciseId: "m1-2",
          at: new Date(now - 86400000 * 2).toISOString(),
        },
      ],
      now + 86400000 * 10,
    ),
    "review due",
  );
});
test("XP is never awarded for assisted or failed attempts", () => {
  assert.equal(xpFor("code", true, false), 30);
  assert.equal(xpFor("quiz", true, false), 10);
  assert.equal(xpFor("checkpoint", true, false), 100);
  assert.equal(xpFor("code", true, true), 0);
  assert.equal(xpFor("explain", true, false), 0);
  assert.equal(xpFor("code", false, false), 0);
});

test("diagnostic places verified learners at a checkpoint and beginners at their gap", async () => {
  const { diagnosticNext } = await import("../src/lib/learning");
  const passed = ["m1-1", "m1-3", "m1-2"].map((exerciseId) => ({
    exerciseId,
    concept: "capacity",
    passed: true,
    assisted: false,
    at: new Date().toISOString(),
  }));
  assert.equal(diagnosticNext([], [])?.exercise.id, "m1-1");
  assert.equal(
    diagnosticNext(
      passed,
      passed.map((x) => x.exerciseId),
    )?.exercise.id,
    "m1-11",
  );
  assert.equal(
    diagnosticNext(
      passed.map((x) => ({ ...x, passed: false })),
      passed.map((x) => x.exerciseId),
    ),
    null,
  );
  assert.equal(
    diagnosticNext(passed, [...passed.map((x) => x.exerciseId), "m1-11"]),
    null,
  );
});
test("independent variants require a changed API or state transition", async () => {
  const { getExercise } = await import("../src/lib/curriculum");
  for (const e of curriculum
    .flatMap((m) => [...m.exercises, m.checkpoint])
    .filter((e) => e.kind !== "explain")) {
    const variant = getExercise(e.id + "-retry")!;
    assert.notEqual(variant.prompt, e.prompt);
    assert.notEqual(variant.solution, e.solution);
    if (e.kind === "quiz") assert.notDeepEqual(variant.options, e.options);
    else assert.notDeepEqual(variant.tests, e.tests);
    assert.equal(variant.variantOf, e.id);
  }
});

test("hint-heavy success schedules independent transfer without proving mastery", () => {
  const now = Date.now();
  const previous = {
    exerciseId: "m1-1",
    concept: "capacity",
    passed: true,
    assisted: false,
    at: new Date(now - 2 * 86400000).toISOString(),
  };
  const hinted = {
    ...previous,
    exerciseId: "m1-2",
    hints: 2,
    at: new Date(now).toISOString(),
  };
  assert.equal(masteryState([previous, hinted], now), "practicing");
  const recommendation = nextActivity([hinted], ["m1-2"], now);
  assert.equal(recommendation.exercise.id, "m1-2-retry");
  assert.match(recommendation.reason, /hint/i);
  assert.notEqual(
    nextActivity([hinted], ["m1-2", "m1-2-retry"], now).exercise.id,
    "m1-2-retry",
  );
});
