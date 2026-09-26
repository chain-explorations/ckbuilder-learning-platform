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
};
export type PublicExercise = Omit<Exercise, "answer" | "solution" | "tests">;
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
