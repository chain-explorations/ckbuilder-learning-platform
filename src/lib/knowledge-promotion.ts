import type pg from "pg";
import { getExercise } from "./curriculum";
import { HttpError } from "./store";

export async function promoteCard(
  pool: pg.Pool,
  cardId: string,
  reviewNote: string,
) {
  if (reviewNote.trim().length < 10 || reviewNote.length > 1000)
    throw new HttpError(400, "Record a 10 to 1000 character review note.");
  const card = (
    await pool.query(
      "SELECT exercise_id,exercise_version,status FROM knowledge_cards WHERE id=$1",
      [cardId],
    )
  ).rows[0];
  if (!card || card.status !== "published")
    throw new HttpError(
      409,
      "Only published explanations can become lesson notes.",
    );
  const exercise = getExercise(card.exercise_id);
  if (!exercise || exercise.version !== card.exercise_version)
    throw new HttpError(
      409,
      "Exercise content changed. Re-review the explanation first.",
    );
  const result = await pool.query(
    `INSERT INTO knowledge_promotions(card_id,exercise_id,exercise_version,review_note)
     SELECT id,exercise_id,exercise_version,$2 FROM knowledge_cards WHERE id=$1 AND status='published'
     ON CONFLICT(exercise_id) DO UPDATE SET card_id=EXCLUDED.card_id,exercise_version=EXCLUDED.exercise_version,review_note=EXCLUDED.review_note,promoted_at=now()
     RETURNING card_id,exercise_id`,
    [cardId, reviewNote.trim()],
  );
  if (!result.rowCount)
    throw new HttpError(409, "Card was withdrawn during promotion.");
  return result.rows[0];
}
export async function unpromoteCard(pool: pg.Pool, cardId: string) {
  const result = await pool.query(
    "DELETE FROM knowledge_promotions WHERE card_id=$1 RETURNING card_id",
    [cardId],
  );
  return { removed: Boolean(result.rowCount) };
}
export async function promotedLesson(pool: pg.Pool, exerciseId: string) {
  const exercise = getExercise(exerciseId);
  if (!exercise) throw new HttpError(404, "Exercise not found");
  const row = (
    await pool.query(
      `SELECT p.card_id,p.exercise_version,c.body,c.show_alias,u.alias,p.promoted_at
     FROM knowledge_promotions p JOIN knowledge_cards c ON c.id=p.card_id JOIN users u ON u.id=c.user_id
     WHERE p.exercise_id=$1 AND c.status='published' AND c.exercise_version=p.exercise_version`,
      [exerciseId],
    )
  ).rows[0];
  if (!row || row.exercise_version !== exercise.version) return null;
  return {
    cardId: row.card_id,
    exerciseId,
    title: exercise.title,
    body: row.body,
    alias: row.show_alias ? row.alias : null,
    source: exercise.sources[0],
    promotedAt: row.promoted_at,
  };
}
