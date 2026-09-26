import type { Exercise } from "./types";

export type AttemptSignal = {
  passed: boolean;
  assisted: boolean;
  created_at: Date;
  feedback: Record<string, unknown>;
};
export function learningInsight(exercise: Exercise, attempt?: AttemptSignal) {
  if (!attempt || attempt.passed || attempt.feedback.mode === "reflection")
    return null;
  const selected = attempt.feedback.selected;
  const knownCellConfusion =
    exercise.id === "m1-1" && selected === "It is edited in place";
  const question = knownCellConfusion
    ? "If cells are immutable, where would the counter's new value live after this transaction?"
    : exercise.concepts.includes("capacity")
      ? "Before editing your answer, calculate the capacity occupied by each output's data and scripts. Which output is short?"
      : exercise.kind === "quiz"
        ? "What evidence supports your choice? Compare it with one other option before trying again."
        : "Predict one input's result before changing the code. Which assumption does the failed check challenge?";
  return {
    concept: exercise.concepts[0],
    status: "hypothesis" as const,
    observation: knownCellConfusion
      ? "Your answer suggests an in-place update model."
      : "A verified attempt did not pass. The exact misconception is still uncertain.",
    question,
    source: exercise.sources[0],
    result: {
      mode: attempt.feedback.mode,
      feedback: attempt.feedback.feedback,
      diagnostics: String(attempt.feedback.diagnostics || "").slice(0, 2000),
      checks: Array.isArray(attempt.feedback.checks)
        ? attempt.feedback.checks.slice(0, 12)
        : undefined,
    },
  };
}
