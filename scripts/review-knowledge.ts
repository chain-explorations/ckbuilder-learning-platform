/** Operator-only local review. Never expose this action through the learner API. */
import pg from "pg";
import { getExercise } from "../src/lib/curriculum";
const [id, decision, ...noteParts] = process.argv.slice(2);
if (
  !id ||
  !["approve", "reject"].includes(decision) ||
  !process.env.DATABASE_URL
) {
  throw new Error(
    "Usage: npm run knowledge:review -- <card-uuid> approve|reject [reviewer note]",
  );
}
const note = noteParts.join(" ").slice(0, 1000);
if (decision === "reject" && !note)
  throw new Error("A rejection needs a reviewer note.");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  const card = (
    await pool.query(
      "SELECT exercise_id,exercise_version,status FROM knowledge_cards WHERE id=$1",
      [id],
    )
  ).rows[0];
  if (
    decision === "approve" &&
    card &&
    card.exercise_version !== getExercise(card.exercise_id)?.version
  )
    throw new Error(
      "Exercise content changed. Re-review a new draft before approval.",
    );
  const result = await pool.query(
    `UPDATE knowledge_cards SET status=$2,reviewer_note=$3,updated_at=now()
     WHERE id=$1 AND status='pending' RETURNING id,status,exercise_id`,
    [id, decision === "approve" ? "published" : "rejected", note || null],
  );
  if (!result.rowCount)
    throw new Error("Pending card not found; nothing changed.");
  console.log(result.rows[0]);
} finally {
  await pool.end();
}
