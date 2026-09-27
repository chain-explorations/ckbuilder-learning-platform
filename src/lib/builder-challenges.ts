import { randomUUID } from "node:crypto";
import type pg from "pg";
import { HttpError } from "./store";

export const builderChallenges = [
  {
    id: "stale-counter",
    title: "Make a stale counter safe",
    prompt: "Start from your counter project. Explain what happens if another transaction consumes the input cell before your transaction commits. Update your transaction-building code or README to show how you refresh state and retry safely.",
    exerciseId: "m6-9",
    deliverable: "A code or README change plus a short account of the stale-input case.",
  },
  {
    id: "capacity-edge",
    title: "Protect the change cell",
    prompt: "Extend your counter transaction builder to reject a fee or output layout that would create an undersized cell. Include a worked capacity calculation and a failing example.",
    exerciseId: "m6-5",
    deliverable: "A guard in code, one passing example, and one rejected example.",
  },
  {
    id: "script-failure",
    title: "Break your own counter script",
    prompt: "List three invalid state transitions your counter script must reject, including overflow or malformed data. Add tests or fixtures where your project supports them, then explain which rule each case checks.",
    exerciseId: "m6-10",
    deliverable: "Three negative cases and a concise explanation of each failure.",
  },
  {
    id: "teach-another",
    title: "Teach the cell transition",
    prompt: "Write a short explanation for a developer coming from an account-based chain. Show the old input cell, new output cell, witness, and script dependency. Ask a peer in your squad to challenge one claim, then revise your explanation.",
    exerciseId: "m6-3",
    deliverable: "A diagram or README explanation, a peer question if available, and your revision.",
  },
] as const;

export function currentBuilderChallenge(now = new Date()) {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const mondayOffset = (day.getUTCDay() + 6) % 7;
  day.setUTCDate(day.getUTCDate() - mondayOffset);
  const week = day.toISOString().slice(0, 10);
  const index = Math.floor(day.getTime() / (7 * 86400000)) % builderChallenges.length;
  return { ...builderChallenges[index], weekStart: week };
}

export async function myBuilderEntries(pool: pg.Pool, userId: string) {
  return (
    await pool.query(
      `SELECT challenge_id,week_start,artifact_url,reflection,created_at,updated_at
       FROM builder_challenge_entries WHERE user_id=$1 ORDER BY week_start DESC LIMIT 12`,
      [userId],
    )
  ).rows;
}

export async function saveBuilderEntry(
  pool: pg.Pool,
  userId: string,
  challengeId: string,
  reflection: string,
  artifactUrl: string | null,
  now = new Date(),
) {
  const challenge = currentBuilderChallenge(now);
  if (challengeId !== challenge.id)
    throw new HttpError(400, "This challenge has ended. Open the current challenge.");
  return (
    await pool.query(
      `INSERT INTO builder_challenge_entries(id,user_id,challenge_id,week_start,reflection,artifact_url)
       VALUES($1,$2,$3,$4,$5,$6)
       ON CONFLICT(user_id,week_start) DO UPDATE SET
       reflection=EXCLUDED.reflection,artifact_url=EXCLUDED.artifact_url,updated_at=now()
       RETURNING challenge_id,week_start,artifact_url,reflection,created_at,updated_at`,
      [randomUUID(), userId, challenge.id, challenge.weekStart, reflection, artifactUrl],
    )
  ).rows[0];
}
