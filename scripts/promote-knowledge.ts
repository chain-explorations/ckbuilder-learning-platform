/** Operator-only promotion of a reviewed explanation into an exercise lesson note. */
import pg from "pg";
import { promoteCard, unpromoteCard } from "../src/lib/knowledge-promotion";
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL required");
const [cardId, action, ...noteParts] = process.argv.slice(2);
if (!cardId || !["promote", "remove"].includes(action))
  throw new Error(
    "Usage: npm run knowledge:promote -- <card-uuid> promote <review note> | remove",
  );
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  if (action === "promote")
    console.log(await promoteCard(pool, cardId, noteParts.join(" ")));
  else console.log(await unpromoteCard(pool, cardId));
} finally {
  await pool.end();
}
