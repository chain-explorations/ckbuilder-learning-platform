/** Read-only operator review queue. Avoid displaying wallet identities or private code. */
import pg from "pg";
import { getExercise } from "../src/lib/curriculum";
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL required");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  const rows = (
    await pool.query(
      "SELECT id,exercise_id,exercise_version,body,show_alias,created_at FROM knowledge_cards WHERE status='pending' ORDER BY created_at LIMIT 50",
    )
  ).rows;
  for (const row of rows) {
    const exercise = getExercise(row.exercise_id);
    console.log(
      JSON.stringify({
        id: row.id,
        exercise: row.exercise_id,
        title: exercise?.title,
        contentCurrent: row.exercise_version === exercise?.version,
        body: row.body,
        source: exercise?.sources[0]?.url,
        submittedAt: row.created_at,
      }),
    );
  }
  if (!rows.length) console.log("No pending knowledge cards.");
} finally {
  await pool.end();
}
