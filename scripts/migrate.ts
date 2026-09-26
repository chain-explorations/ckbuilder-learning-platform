import { readFile } from "node:fs/promises";
import pg from "pg";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await pool.query(
  await readFile(new URL("../src/lib/schema.sql", import.meta.url), "utf8"),
);
await pool.end();
console.log("CKBuilder schema ready.");
