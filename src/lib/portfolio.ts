import { randomUUID } from "node:crypto";
import type pg from "pg";
import { getExercise } from "./curriculum";
import { HttpError } from "./store";

export type Portfolio = {
  id: string;
  title: string;
  explanation: string;
  files: Record<string, string>;
  exercise_version: number;
  receipt_hash: string;
  receipt_block: string | null;
  alias: string | null;
  published_at: string;
};

const columns =
  "id,title,explanation,files,exercise_version,receipt_hash,receipt_block,alias,published_at";

export async function verifiedCapstoneSource(pool: pg.Pool, userId: string) {
  const exercise = getExercise("m6-11");
  if (!exercise) throw new Error("Capstone checkpoint is unavailable.");
  return (
    (
      await pool.query<{ files: Record<string, string> }>(
        `SELECT j.files FROM jobs j JOIN attempts a ON a.id=j.id
         WHERE j.user_id=$1 AND j.exercise_id='m6-11' AND j.kind='submit'
         AND j.status='passed' AND a.passed AND NOT a.assisted AND a.version=$2
         ORDER BY j.created_at DESC LIMIT 1`,
        [userId, exercise.version],
      )
    ).rows[0]?.files || null
  );
}

export async function publicPortfolio(pool: pg.Pool, id: string) {
  return (
    (
      await pool.query<Portfolio>(
        `SELECT ${columns} FROM project_portfolios WHERE id=$1`,
        [id],
      )
    ).rows[0] || null
  );
}

export async function myPortfolio(pool: pg.Pool, userId: string) {
  return (
    (
      await pool.query<Portfolio>(
        `SELECT ${columns} FROM project_portfolios WHERE user_id=$1`,
        [userId],
      )
    ).rows[0] || null
  );
}

export async function publishPortfolio(
  pool: pg.Pool,
  userId: string,
  title: string,
  explanation: string,
  showAlias: boolean,
) {
  const exercise = getExercise("m6-11");
  if (!exercise) throw new Error("Capstone checkpoint is unavailable.");
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const pass = await db.query<{ files: Record<string, string> }>(
      `SELECT j.files FROM jobs j JOIN attempts a ON a.id=j.id
       WHERE j.user_id=$1 AND j.exercise_id='m6-11' AND j.kind='submit'
       AND j.status='passed' AND a.passed AND NOT a.assisted AND a.version=$2
       ORDER BY j.created_at DESC LIMIT 1`,
      [userId, exercise.version],
    );
    if (!pass.rowCount)
      throw new HttpError(403, "Pass the capstone checkpoint independently first.");
    const receipt = (
      await db.query<{ tx_hash: string; block_number: string | null }>(
        `SELECT tx_hash,block_number FROM chain_receipts
         WHERE user_id=$1 AND network='devnet' AND value IS NOT NULL
         AND value<>'0' ORDER BY created_at DESC LIMIT 1`,
        [userId],
      )
    ).rows[0];
    if (!receipt)
      throw new HttpError(403, "Commit a counter increment on devnet first.");
    const owner = (
      await db.query<{ alias: string }>("SELECT alias FROM users WHERE id=$1", [
        userId,
      ])
    ).rows[0];
    const row = (
      await db.query<Portfolio>(
        `INSERT INTO project_portfolios
         (id,user_id,title,explanation,files,exercise_version,receipt_hash,receipt_block,alias)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT(user_id) DO UPDATE SET
         title=EXCLUDED.title,explanation=EXCLUDED.explanation,files=EXCLUDED.files,
         exercise_version=EXCLUDED.exercise_version,receipt_hash=EXCLUDED.receipt_hash,
         receipt_block=EXCLUDED.receipt_block,alias=EXCLUDED.alias,updated_at=now()
         RETURNING ${columns}`,
        [
          randomUUID(),
          userId,
          title,
          explanation,
          pass.rows[0].files,
          exercise.version,
          receipt.tx_hash,
          receipt.block_number,
          showAlias ? owner.alias : null,
        ],
      )
    ).rows[0];
    await db.query("COMMIT");
    return row;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}

export async function withdrawPortfolio(pool: pg.Pool, userId: string) {
  await pool.query("DELETE FROM project_portfolios WHERE user_id=$1", [userId]);
}
