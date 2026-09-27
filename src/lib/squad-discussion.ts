import { randomUUID } from "node:crypto";
import type pg from "pg";
import { getExercise } from "./curriculum";
import { HttpError } from "./store";
export type DiscussionPhase = "claim" | "challenge" | "synthesis";

export async function discussionPosts(
  pool: pg.Pool,
  user: string,
  squad: string,
) {
  const member = await pool.query(
    "SELECT 1 FROM memberships WHERE squad_id=$1 AND user_id=$2",
    [squad, user],
  );
  if (!member.rowCount) throw new HttpError(403, "Squad membership required");
  const rows = await pool.query(
    `SELECT p.id,p.exercise_id,p.phase,p.parent_id,p.body,p.created_at,u.alias,(p.user_id=$2) AS mine
     FROM squad_discussion_posts p JOIN users u ON u.id=p.user_id
     WHERE p.squad_id=$1 AND p.created_at>=date_trunc('week',now())
     ORDER BY p.created_at ASC LIMIT 100`,
    [squad, user],
  );
  return rows.rows;
}

export async function createDiscussionPost(
  pool: pg.Pool,
  user: string,
  squad: string,
  exerciseId: string,
  phase: DiscussionPhase,
  parentId: string | null,
  body: string,
) {
  const exercise = getExercise(exerciseId);
  if (!exercise) throw new HttpError(404, "Exercise not found");
  if (body.trim().length < 30 || body.length > 1200)
    throw new HttpError(400, "Write 30 to 1200 characters.");
  if ((phase === "claim") !== (parentId === null))
    throw new HttpError(400, "A reply needs its parent post.");
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT id FROM squads WHERE id=$1 FOR UPDATE", [squad]);
    const member = await db.query(
      "SELECT 1 FROM memberships WHERE squad_id=$1 AND user_id=$2 FOR SHARE",
      [squad, user],
    );
    if (!member.rowCount) throw new HttpError(403, "Squad membership required");
    const count = await db.query(
      "SELECT count(*)::integer AS n FROM squad_discussion_posts WHERE squad_id=$1 AND created_at>=date_trunc('week',now())",
      [squad],
    );
    if (count.rows[0].n >= 100)
      throw new HttpError(429, "This squad's discussion is full for the week.");
    if (parentId) {
      const parent = (
        await db.query(
          "SELECT id,squad_id,exercise_id,phase,parent_id,user_id,created_at FROM squad_discussion_posts WHERE id=$1 FOR SHARE",
          [parentId],
        )
      ).rows[0];
      if (
        !parent ||
        parent.squad_id !== squad ||
        parent.exercise_id !== exerciseId
      )
        throw new HttpError(
          400,
          "Reply to a post in the same exercise and squad.",
        );
      if (
        new Date(parent.created_at).getTime() <
        (() => {
          const d = new Date();
          const day = (d.getUTCDay() + 6) % 7;
          d.setUTCHours(0, 0, 0, 0);
          d.setUTCDate(d.getUTCDate() - day);
          return d.getTime();
        })()
      )
        throw new HttpError(409, "This week's discussion has ended.");
      if (
        phase === "challenge" &&
        (parent.phase !== "claim" || parent.user_id === user)
      )
        throw new HttpError(
          400,
          "A challenge must come from another member and reply to a claim.",
        );
      if (phase === "synthesis") {
        if (parent.phase !== "challenge")
          throw new HttpError(400, "Synthesis must respond to a challenge.");
        const claim = (
          await db.query(
            "SELECT user_id FROM squad_discussion_posts WHERE id=$1",
            [parent.parent_id],
          )
        ).rows[0];
        if (claim?.user_id !== user)
          throw new HttpError(
            403,
            "Only the original author can synthesize this challenge.",
          );
      }
    }
    const row = (
      await db.query(
        `INSERT INTO squad_discussion_posts(id,squad_id,user_id,exercise_id,phase,parent_id,body)
       VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id,exercise_id,phase,parent_id,body,created_at`,
        [randomUUID(), squad, user, exerciseId, phase, parentId, body.trim()],
      )
    ).rows[0];
    await db.query("COMMIT");
    return row;
  } catch (error) {
    await db.query("ROLLBACK");
    if ((error as { code?: string }).code === "23505")
      throw new HttpError(
        409,
        "A synthesis already exists for this challenge.",
      );
    throw error;
  } finally {
    db.release();
  }
}
