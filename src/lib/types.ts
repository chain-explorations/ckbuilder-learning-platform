export type Kind = "quiz" | "code" | "explain" | "checkpoint";
export type Language = "typescript" | "rust" | "ckb";
export type Exercise = {
  id: string;
  moduleId: string;
  title: string;
  kind: Kind;
  language: Language;
  concepts: string[];
  prompt: string;
  lesson: string;
  hints: string[];
  sources: { title: string; url: string }[];
  starter: string;
  answer?: string;
  options?: string[];
  solution: string;
  tests: { input: unknown; expected: unknown }[];
  version: number;
  variantOf?: string;
  /** Knowledge-component ids from docs/evidence/knowledge-components.md. */
  kcs: string[];
  /** Misconception-catalogue error classes (docs/evidence/misconceptions.md) the exercise targets. */
  classes: number[];
  /** Chain fixtures in scripts/chain-fixtures.ts that verify this exercise's claim against the pinned node. */
  fixtures: string[];
};
export type PublicExercise = Omit<Exercise, "answer" | "solution" | "tests"> & {
  // Input shape for browser previews; expected outputs stay server-side.
  sampleInput?: string;
};
export type Evidence = {
  exerciseId: string;
  concept: string;
  passed: boolean;
  assisted: boolean;
  hints?: number;
  at: string;
};
export type LearningModule = {
  id: string;
  title: string;
  description: string;
  prerequisites: string[];
  exercises: Exercise[];
  checkpoint: Exercise;
};
