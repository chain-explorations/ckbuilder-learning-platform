import test from "node:test";
import assert from "node:assert/strict";
import {
  curriculum,
  publicExercise,
  gradeObjective,
  getExercise,
} from "../src/lib/curriculum";
import { nextActivity, masteryState, xpFor } from "../src/lib/learning";

test("curriculum contains six complete modules and server-only answer keys", () => {
  assert.equal(curriculum.length, 6);
  for (const module of curriculum) {
    // Depth over size: a module holds between four and ten exercises, and
    // every exercise carries its evidence (knowledge components, the error
    // classes it targets, and the chain fixtures that verify its claim).
    assert.ok(module.exercises.length >= 4 && module.exercises.length <= 10);
    assert.equal(module.checkpoint.kind, "checkpoint");
    for (const e of [...module.exercises, module.checkpoint]) {
      assert.ok(e.sources.length);
      assert.ok(e.concepts.length);
      assert.ok(e.kcs.length, `${e.id} needs a knowledge component`);
      assert.ok(e.classes.length, `${e.id} needs a misconception class`);
      const p = publicExercise(e);
      assert.equal("solution" in p, false);
      assert.equal("tests" in p, false);
      assert.equal("answer" in p, false);
    }
  }
});
test("every concept can reach mastery and lessons teach before testing", () => {
  const all = curriculum.flatMap((module) => [
    ...module.exercises,
    module.checkpoint,
  ]);
  for (const concept of new Set(all.flatMap((exercise) => exercise.concepts))) {
    assert.ok(
      all.filter((exercise) => exercise.concepts.includes(concept)).length >= 2,
      `${concept} needs two distinct exercises`,
    );
    assert.ok(
      all.filter(
        (exercise) =>
          exercise.concepts.includes(concept) && exercise.kind !== "explain",
      ).length >= 2,
      `${concept} needs two independently gradable tasks`,
    );
  }
  for (const exercise of all) {
    assert.ok(exercise.lesson.trim(), `${exercise.id} needs a lesson`);
    assert.notEqual(exercise.lesson, exercise.prompt);
    if (exercise.kind === "quiz")
      assert.ok(
        !exercise.lesson.includes(exercise.answer!),
        `${exercise.id} reveals its answer before submission`,
      );
  }
});
test("quiz answer position does not reveal the correct option", () => {
  const quizzes = curriculum
    .flatMap((module) => [...module.exercises, module.checkpoint])
    .filter((exercise) => exercise.kind === "quiz")
    .flatMap((exercise) => [exercise, getExercise(exercise.id + "-retry")!]);
  const positions = new Map<number, number>();
  for (const exercise of quizzes) {
    const shown = publicExercise(exercise).options!;
    assert.deepEqual([...shown].sort(), [...exercise.options!].sort());
    assert.deepEqual(
      publicExercise(exercise).options,
      shown,
      "order is stable",
    );
    const index = shown.indexOf(exercise.answer!);
    positions.set(index, (positions.get(index) || 0) + 1);
  }
  for (const count of positions.values())
    assert.ok(
      count <= quizzes.length / 2,
      "one option position holds most answers",
    );
  assert.ok(positions.size >= 3);
});
test("code previews start from the task's own input shape, not its expected output", () => {
  for (const exercise of curriculum.flatMap((m) => [
    ...m.exercises,
    m.checkpoint,
  ])) {
    if (exercise.kind === "quiz" || exercise.kind === "explain") continue;
    const shown = publicExercise(exercise);
    assert.ok(shown.sampleInput, `${exercise.id} needs a preview sample`);
    assert.deepEqual(JSON.parse(shown.sampleInput!), exercise.tests[0].input);
    assert.ok(!JSON.stringify(shown).includes('"expected"'));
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
test("delayed recall uses an independent scenario after the original task", () => {
  // Every gradable "cells" exercise has been passed independently, so the
  // only thing left for the concept is delayed recall on a new scenario.
  const cells = ["m1-1", "m3-7", "m6-7"];
  const evidence = cells.map((exerciseId, index) => ({
    exerciseId,
    concept: "cells",
    passed: true,
    assisted: false,
    at: new Date(Date.now() - (12 - index * 2) * 86400000).toISOString(),
  }));
  const activity = nextActivity(evidence, cells);
  assert.equal(activity.exercise.id, "m1-1-retry");
  assert.match(activity.reason, /review/i);
});
test("onboarding preferences shape practice without bypassing the current module", () => {
  const evidence = [
    {
      exerciseId: "m1-1",
      concept: "cells",
      passed: true,
      assisted: false,
      at: new Date().toISOString(),
    },
  ];
  const completed = ["m1-1"];
  const scripts = nextActivity(evidence, completed, Date.now(), {
    background: "Web development",
    goal: "Write and understand CKB scripts",
    minutes: 30,
  });
  const ethereum = nextActivity(evidence, completed, Date.now(), {
    background: "Ethereum",
    goal: "Build my first CKB application",
    minutes: 20,
  });
  const quick = nextActivity(evidence, completed, Date.now(), {
    background: "Web development",
    goal: "Build my first CKB application",
    minutes: 10,
  });
  assert.equal(scripts.exercise.kind, "code");
  assert.equal(ethereum.exercise.kind, "explain");
  assert.equal(quick.exercise.kind, "quiz");
  for (const choice of [scripts, ethereum, quick]) {
    assert.equal(choice.exercise.moduleId, "m1");
    assert.notEqual(choice.exercise.id, "m1-1");
  }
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
