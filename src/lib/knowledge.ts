import { randomUUID } from "node:crypto";
import type pg from "pg";
import { getExercise } from "./curriculum";
import { HttpError } from "./store";

export type KnowledgeCardStatus =
  | "draft"
  | "pending"
  | "published"
  | "rejected";
export function publicCard(row: Record<string, any>) {
  const exercise = getExercise(row.exercise_id);
  if (!exercise || exercise.version !== row.exercise_version) return null;
  return {
    id: row.id,
    exerciseId: exercise.id,
    title: exercise.title,
    concept: exercise.concepts[0],
    body: row.body,
    source: exercise.sources[0],
    alias: row.show_alias ? row.alias : null,
    updatedAt: row.updated_at,
  };
}
export async function myCard(pool: pg.Pool, user: string, exerciseId: string) {
  const row = (
    await pool.query(
      "SELECT id,exercise_id,body,show_alias,status,reviewer_note FROM knowledge_cards WHERE user_id=$1 AND exercise_id=$2",
      [user, exerciseId],
    )
  ).rows[0];
  return row || null;
}
export async function saveDraft(
  pool: pg.Pool,
  user: string,
  exerciseId: string,
  body: string,
  showAlias: boolean,
) {
  const exercise = getExercise(exerciseId);
  if (!exercise) throw new HttpError(404, "Exercise not found");
  const result = await pool.query(
    `INSERT INTO knowledge_cards(id,user_id,exercise_id,exercise_version,body,show_alias,status)
     VALUES($1,$2,$3,$4,$5,$6,'draft')
     ON CONFLICT(user_id,exercise_id) DO UPDATE SET
       body=EXCLUDED.body,exercise_version=EXCLUDED.exercise_version,show_alias=EXCLUDED.show_alias,status='draft',reviewer_note=NULL,updated_at=now()
     WHERE knowledge_cards.status IN ('draft','rejected')
     RETURNING id,status`,
    [randomUUID(), user, exerciseId, exercise.version, body, showAlias],
  );
  if (!result.rowCount)
    throw new HttpError(
      409,
      "This explanation is already under review or published.",
    );
  return result.rows[0];
}
export async function submitCard(
  pool: pg.Pool,
  user: string,
  exerciseId: string,
) {
  const exercise = getExercise(exerciseId);
  if (!exercise) throw new HttpError(404, "Exercise not found");
  const result = await pool.query(
    `UPDATE knowledge_cards c SET status='pending',updated_at=now()
     WHERE c.user_id=$1 AND c.exercise_id=$2 AND c.exercise_version=$3 AND c.status='draft'
       AND EXISTS (
         SELECT 1 FROM attempts a WHERE a.user_id=$1 AND a.exercise_id=$2
           AND a.passed=true AND a.assisted=false AND coalesce((a.feedback->>'hintLevel')::int,0)=0
       )
     RETURNING id,status`,
    [user, exerciseId, exercise.version],
  );
  if (!result.rowCount)
    throw new HttpError(
      409,
      "Complete this exercise independently and save a draft before submitting it for review.",
    );
  return result.rows[0];
}
export async function publishedCards(pool: pg.Pool, concept?: string) {
  const rows = (
    await pool.query(
      `SELECT c.id,c.exercise_id,c.exercise_version,c.body,c.show_alias,c.updated_at,u.alias
       FROM knowledge_cards c JOIN users u ON u.id=c.user_id
       WHERE c.status='published' ORDER BY c.updated_at DESC LIMIT 100`,
    )
  ).rows;
  return rows
    .map(publicCard)
    .filter((c) => c && (!concept || c.concept === concept));
}

export async function withdrawCard(
  pool: pg.Pool,
  user: string,
  exerciseId: string,
) {
  const result = await pool.query(
    `UPDATE knowledge_cards SET status='rejected',reviewer_note='Withdrawn by author',updated_at=now()
     WHERE user_id=$1 AND exercise_id=$2 AND status IN ('pending','published') RETURNING id,status`,
    [user, exerciseId],
  );
  if (!result.rowCount)
    throw new HttpError(409, "No submitted explanation to withdraw.");
  return result.rows[0];
}
