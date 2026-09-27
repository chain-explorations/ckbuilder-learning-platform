import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import {
  myCard,
  saveDraft,
  submitCard,
  publishedCards,
  withdrawCard,
} from "../src/lib/knowledge";
const url = process.env.TEST_DATABASE_URL;
test(
  "explanations stay private until independently earned and reviewed",
  { skip: !url },
  async () => {
    const schema = "test_" + randomUUID().replaceAll("-", "");
    const admin = new pg.Pool({ connectionString: url });
    await admin.query(`CREATE SCHEMA ${schema}`);
    const pool = new pg.Pool({
      connectionString: url,
      options: `-c search_path=${schema}`,
    });
    try {
      await pool.query(
        await readFile(
          new URL("../src/lib/schema.sql", import.meta.url),
          "utf8",
        ),
      );
      const owner = randomUUID(),
        other = randomUUID();
      for (const id of [owner, other])
        await pool.query(
          "INSERT INTO users(id,identity,sign_type,alias) VALUES($1,$2,'test','Builder')",
          [id, id],
        );
      const body =
        "When a cell is consumed it becomes dead. The new state must be created as an output cell, with enough capacity for its data and scripts.";
      await saveDraft(pool, owner, "m1-1", body, false);
      assert.equal(await myCard(pool, other, "m1-1"), null);
      assert.deepEqual(await publishedCards(pool), []);
      await assert.rejects(submitCard(pool, owner, "m1-1"), /independently/);
      await pool.query(
        "INSERT INTO attempts(id,user_id,exercise_id,version,passed,assisted,concepts,feedback) VALUES($1,$2,'m1-1',1,true,true,'[]','{}')",
        [randomUUID(), owner],
      );
      await assert.rejects(submitCard(pool, owner, "m1-1"), /independently/);
      await pool.query(
        "INSERT INTO attempts(id,user_id,exercise_id,version,passed,assisted,concepts,feedback) VALUES($1,$2,'m1-1',1,true,false,'[]','{\"hintLevel\":0}')",
        [randomUUID(), owner],
      );
      const submitted = await submitCard(pool, owner, "m1-1");
      assert.equal(submitted.status, "pending");
      assert.deepEqual(await publishedCards(pool), []);
      await assert.rejects(
        saveDraft(pool, owner, "m1-1", body, true),
        /review/,
      );
      await pool.query(
        "UPDATE knowledge_cards SET status='published' WHERE id=$1",
        [submitted.id],
      );
      const publicRows = await publishedCards(pool);
      assert.equal(publicRows.length, 1);
      assert.equal(publicRows[0]?.body, body);
      assert.equal(publicRows[0]?.alias, null);
      assert.ok(publicRows[0]?.source.url.startsWith("https://"));
      assert.equal("user_id" in publicRows[0]!, false);
      await pool.query(
        "UPDATE knowledge_cards SET exercise_version=999 WHERE id=$1",
        [submitted.id],
      );
      assert.deepEqual(await publishedCards(pool), []);
      await pool.query(
        "UPDATE knowledge_cards SET exercise_version=1 WHERE id=$1",
        [submitted.id],
      );
      await withdrawCard(pool, owner, "m1-1");
      assert.deepEqual(await publishedCards(pool), []);
      await saveDraft(pool, owner, "m1-1", body, false);
    } finally {
      await pool.end();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      await admin.end();
    }
  },
);
