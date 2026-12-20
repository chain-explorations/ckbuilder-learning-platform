import { z } from "zod";
import { getExercise } from "./curriculum";
import { HttpError } from "./store";
export const filesSchema = z
  .record(
    z
      .string()
      .regex(
        /^(?!.*(?:\.\.|node_modules|^\/))[a-zA-Z0-9_./-]+\.(?:ts|rs|md|txt)$/,
      ),
    z.string().max(200000),
  )
  .refine(
    (v) =>
      Object.keys(v).length > 0 &&
      Object.keys(v).length <= 20 &&
      Object.values(v).join("").length <= 500000,
    "Use 1–20 source files totalling at most 500 KB.",
  );
export function assertOrigin(
  origin: string | null,
  expected: string,
  requestHost?: string | null,
) {
  if (origin === expected) return expected;
  // A developer may open the loopback app while APP_ORIGIN points at a tunnel.
  // Accept only the same loopback host the browser actually requested.
  if (origin && requestHost) {
    try {
      const parsed = new URL(origin);
      if (
        parsed.origin === origin &&
        parsed.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(parsed.hostname) &&
        parsed.host === requestHost
      ) return origin;
    } catch {}
  }
  throw new HttpError(403, "Request origin is not allowed.");
}
export const idSchema = z
  .string()
  .regex(/^m[1-6]-(?:[1-9]|10|11)(?:-retry)?$/)
  .refine((id) => !!getExercise(id), "Exercise not found");
