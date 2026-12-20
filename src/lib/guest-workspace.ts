import type { PublicExercise } from "./types";

export const guestWorkspaceKey = (id: string) => `ckbuilder:guest-workspace:${id}`;

export function parseGuestWorkspace(raw: string | null): Record<string, string> | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const files = value as Record<string, unknown>;
    const entries = Object.entries(files);
    if (!entries.length || entries.length > 20) return null;
    if (entries.some(([name, content]) =>
      !/^(?!.*(?:\.\.|node_modules|^\/))[a-zA-Z0-9_./-]+\.(?:ts|rs|md|txt)$/.test(name) ||
      typeof content !== "string" || content.length > 200000,
    )) return null;
    if (entries.reduce((sum, [, content]) => sum + (content as string).length, 0) > 500000) return null;
    return files as Record<string, string>;
  } catch {
    return null;
  }
}

export function starterFiles(exercise: PublicExercise) {
  return { [exercise.language === "typescript" ? "main.ts" : "main.rs"]: exercise.starter };
}
