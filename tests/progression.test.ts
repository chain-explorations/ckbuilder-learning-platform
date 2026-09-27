import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import { currentBuilderChallenge, myBuilderEntries, saveBuilderEntry } from "../src/lib/builder-challenges";
import { getExercise } from "../src/lib/curriculum";
import {
  myPortfolio,
  publicPortfolio,
  publishPortfolio,
  verifiedCapstoneSource,
  withdrawPortfolio,
} from "../src/lib/portfolio";

test("builder lab rotates on UTC Mondays", () => {
  const sunday = currentBuilderChallenge(new Date("2026-09-27T23:59:59Z"));
  const monday = currentBuilderChallenge(new Date("2026-09-28T00:00:00Z"));
  assert.equal(sunday.weekStart, "2026-09-21");
  assert.equal(monday.weekStart, "2026-09-28");
  assert.notEqual(sunday.id, monday.id);
});

const url = process.env.TEST_DATABASE_URL;
test("portfolio publishes only the independently passed source and can be withdrawn", { skip: !url }, async () => {
  const schema = "test_" + randomUUID().replaceAll("-", "");
  const admin = new pg.Pool({ connectionString: url });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const pool = new pg.Pool({ connectionString: url, options: `-c search_path=${schema}` });
  try {
    await pool.query(await readFile(new URL("../src/lib/schema.sql", import.meta.url), "utf8"));
    const user = randomUUID();
    await pool.query("INSERT INTO users(id,identity,sign_type,alias) VALUES($1,$2,'test','Ada')", [user, user]);
    const explanation = "The input cell is consumed and a new output carries the incremented counter. The type script rejects malformed data and any transition that is not exactly plus one.";
    await assert.rejects(publishPortfolio(pool, user, "Counter", explanation, false), /independently/i);
    const job = randomUUID();
    const verifiedFiles = { "main.rs": "// Independently passed source" };
    await pool.query(
      "INSERT INTO jobs(id,user_id,exercise_id,request_key,files,status,kind) VALUES($1,$2,'m6-11',$3,$4,'passed','submit')",
      [job, user, randomUUID(), verifiedFiles],
    );
    await pool.query(
      "INSERT INTO attempts(id,user_id,exercise_id,version,passed,assisted,concepts,feedback) VALUES($1,$2,'m6-11',$3,true,false,'[]','{}')",
      [job, user, getExercise("m6-11")!.version],
    );
    await pool.query("INSERT INTO workspaces(user_id,id,files) VALUES($1,'m6-11',$2)", [user, { "main.rs": "// Edited after pass" }]);
    await assert.rejects(publishPortfolio(pool, user, "Counter", explanation, false), /devnet/i);
    await pool.query(
      "INSERT INTO chain_receipts(id,user_id,network,tx_hash,block_number,value) VALUES($1,$2,'devnet',$3,'42','1')",
      [randomUUID(), user, "0x" + "a".repeat(64)],
    );
    assert.deepEqual(await verifiedCapstoneSource(pool, user), verifiedFiles);
    const project = await publishPortfolio(pool, user, "Counter", explanation, false);
    assert.deepEqual(project.files, verifiedFiles);
    assert.equal(project.alias, null);
    assert.deepEqual((await publicPortfolio(pool, project.id))?.files, verifiedFiles);
    assert.equal((await myPortfolio(pool, user))?.id, project.id);
    await withdrawPortfolio(pool, user);
    assert.equal(await publicPortfolio(pool, project.id), null);
    const current = currentBuilderChallenge(new Date("2026-09-27T12:00:00Z"));
    await assert.rejects(
      saveBuilderEntry(pool, user, "old-challenge", explanation, null, new Date("2026-09-27T12:00:00Z")),
      /ended/i,
    );
    const entry = await saveBuilderEntry(pool, user, current.id, explanation, null, new Date("2026-09-27T12:00:00Z"));
    assert.equal(entry.challenge_id, current.id);
    assert.equal((await myBuilderEntries(pool, user)).length, 1);
    assert.equal((await pool.query("SELECT count(*) FROM xp_events WHERE user_id=$1", [user])).rows[0].count, "0");
  } finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
