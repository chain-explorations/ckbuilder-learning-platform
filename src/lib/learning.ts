import { curriculum, exercises, getExercise } from "./curriculum";
import type { Evidence, Kind } from "./types";
export function xpFor(kind: Kind, passed: boolean, assisted: boolean) {
  return !passed || assisted
    ? 0
    : kind === "checkpoint"
      ? 100
      : kind === "code"
        ? 30
        : kind === "quiz"
          ? 10
          : 0;
}
export function masteryState(evidence: Evidence[], now = Date.now()) {
  const good = evidence.filter((e) => e.passed && !e.assisted && !e.hints);
  const unique = new Set(good.map((e) => e.exerciseId.replace(/-retry$/, "")));
  if (!evidence.length) return "new";
  if (unique.size < 2) return "practicing";
  const times = good.map((e) => new Date(e.at).getTime());
  if (Math.max(...times) - Math.min(...times) < 86400000) return "practicing";
  return now - Math.max(...times) > 7 * 86400000
    ? "review due"
    : "demonstrated";
}
export function nextActivity(
  evidence: Evidence[],
  completed: string[],
  now = Date.now(),
) {
  const completedSet = new Set(completed);
  const eligible = curriculum
    .filter(
      (m) =>
        !completedSet.has(`${m.id}-11`) &&
        m.prerequisites.every((p) => completedSet.has(`${p}-11`)),
    )
    .flatMap((m) => [...m.exercises, m.checkpoint]);
  const concepts = [...new Set(evidence.map((e) => e.concept))];
  const due = concepts.find(
    (c) =>
      masteryState(
        evidence.filter((e) => e.concept === c),
        now,
      ) === "review due",
  );
  if (due) {
    const e = exercises.find(
      (e) => e.concepts.includes(due) && e.kind !== "explain",
    )!;
    return {
      exercise: e,
      reason: `Review ${due}: retrieve this skill after a break.`,
    };
  }
  const failed = concepts.find((c) => {
    const recent = evidence.filter((e) => e.concept === c).slice(-2);
    return recent.length === 2 && recent.every((e) => !e.passed);
  });
  if (failed) {
    const e =
      exercises.find(
        (e) =>
          e.concepts.includes(failed) &&
          e.kind === "code" &&
          !completedSet.has(e.id),
      ) || exercises.find((e) => e.concepts.includes(failed))!;
    return {
      exercise: e,
      reason: `Repair ${failed}: recent attempts suggest a knowledge gap.`,
    };
  }
  const assisted = evidence.findLast(
    (e) =>
      e.passed &&
      e.assisted &&
      !completedSet.has(e.exerciseId.replace(/-retry$/, "") + "-retry"),
  );
  if (assisted) {
    const e = getExercise(
      assisted.exerciseId.replace(/-retry$/, "") + "-retry",
    )!;
    return {
      exercise: e,
      reason: "Demonstrate this skill independently after using a solution.",
    };
  }
  const hinted = evidence.findLast(
    (e) =>
      e.passed &&
      !e.assisted &&
      (e.hints || 0) >= 2 &&
      !completedSet.has(e.exerciseId.replace(/-retry$/, "") + "-retry"),
  );
  if (hinted) {
    return {
      exercise: getExercise(
        hinted.exerciseId.replace(/-retry$/, "") + "-retry",
      )!,
      reason:
        "Consolidate this concept with an independent variation after using hints.",
    };
  }
  const next = eligible.find((e) => !completedSet.has(e.id)) || exercises[0];
  return {
    exercise: next,
    reason: eligible.every((e) => completedSet.has(e.id))
      ? "Keep skills fresh with another practice session."
      : "Build on your prerequisites with the next exercise.",
  };
}

// Diagnostic placement depends on trusted attempts, never self-reported confidence.
export const diagnosticIds = ["m1-1", "m1-3", "m1-2"];
export function diagnosticNext(evidence: Evidence[], attempted: string[]) {
  const missing = diagnosticIds.find((id) => !attempted.includes(id));
  if (missing)
    return {
      exercise: getExercise(missing)!,
      reason:
        "Starting-point diagnostic: " +
        (missing === "m1-2"
          ? "apply capacity arithmetic in a short coding task."
          : "check your CKB mental model."),
    };
  if (attempted.includes("m1-11")) return null;
  const passed = (id: string) =>
    evidence.some(
      (e) => e.exerciseId === id && e.passed && !e.assisted && !e.hints,
    );
  if (diagnosticIds.every(passed))
    return {
      exercise: getExercise("m1-11")!,
      reason:
        "Your diagnostic shows a strong foundation. Try the checkpoint to test out of this module.",
    };
  return null;
}
