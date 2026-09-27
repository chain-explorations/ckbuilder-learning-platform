import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import { Store } from "../src/lib/store";
import { tutor } from "../src/lib/tutor";
import { promoteCard } from "../src/lib/knowledge-promotion";
const url = process.env.TEST_DATABASE_URL;
const cleanUrl = url ? (() => {const u=new URL(url);u.searchParams.delete("options");return u.toString();})() : undefined;
test(
  "tutor grounds its next question in a trusted mistake and an authored source",
  { skip: !url },
  async () => {
    const schema = "test_" + randomUUID().replaceAll("-", "");
    const admin = new pg.Pool({ connectionString: cleanUrl });
    await admin.query(`CREATE SCHEMA ${schema}`);
    const pool = new pg.Pool({
      connectionString: cleanUrl,
      options: `-c search_path=${schema}`,
    });
    const originalFetch = globalThis.fetch;
    const old = [
      process.env.TUTOR_API_URL,
      process.env.TUTOR_API_KEY,
      process.env.TUTOR_MODEL,
    ];
    try {
      await pool.query(
        await readFile(
          new URL("../src/lib/schema.sql", import.meta.url),
          "utf8",
        ),
      );
      const user = randomUUID();
      await pool.query(
        "INSERT INTO users(id,identity,sign_type,alias) VALUES($1,$2,'test','Learner')",
        [user, user],
      );
      await pool.query(
        "INSERT INTO attempts(id,user_id,exercise_id,version,passed,assisted,concepts,feedback) VALUES($1,$2,'m1-1',1,false,false,'[\"cells\"]',$3)",
        [
          randomUUID(),
          user,
          {
            mode: "objective",
            selected: "It is edited in place",
            feedback: "Incorrect",
          },
        ],
      );
      const cardId = randomUUID();
      const sharedExplanation = "The counter changes by consuming the old cell and creating a new output cell; the old cell remains as dead history and is never edited in place.";
      await pool.query("INSERT INTO knowledge_cards(id,user_id,exercise_id,exercise_version,body,status) VALUES($1,$2,'m1-1',1,$3,'published')",[cardId,user,sharedExplanation]);
      await promoteCard(pool,cardId,"Reviewed against the linked CKB documentation.");
      const store = new Store(pool);
      delete process.env.TUTOR_API_URL;
      const fallback = await (
        await tutor(store, user, "m1-1", "Help me see my mistake", {})
      ).text();
      assert.match(fallback, /immutable/);
      let prompt = "";
      process.env.TUTOR_API_URL = "https://example.invalid/tutor";
      process.env.TUTOR_API_KEY = "fixture";
      process.env.TUTOR_MODEL = "fixture";
      globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
        const request = JSON.parse(String(init?.body));
        prompt = request.messages[0].content;
        return new Response(
          'data: {"choices":[{"delta":{"content":"Check the input cell."}}]}\n\ndata: [DONE]\n',
          { status: 200 },
        );
      }) as typeof fetch;
      const response = await tutor(
        store,
        user,
        "m1-1",
        "Try another question",
        {},
      );
      assert.match(await response.text(), /Check the input cell/);
      assert.match(prompt, /in-place update model/);
      assert.match(prompt, /docs.nervos.org/);
      assert.match(prompt, /dead history/);
    } finally {
      globalThis.fetch = originalFetch;
      [
        process.env.TUTOR_API_URL,
        process.env.TUTOR_API_KEY,
        process.env.TUTOR_MODEL,
      ] = old;
      await pool.end();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      await admin.end();
    }
  },
);
