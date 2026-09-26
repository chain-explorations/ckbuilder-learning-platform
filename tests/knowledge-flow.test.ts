import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import {
  createDiscussionPost,
  discussionPosts,
} from "../src/lib/squad-discussion";
import {
  promotedLesson,
  promoteCard,
  unpromoteCard,
} from "../src/lib/knowledge-promotion";

const url = process.env.TEST_DATABASE_URL;
const cleanUrl = url
  ? (() => {
      const u = new URL(url);
      u.searchParams.delete("options");
      return u.toString();
    })()
  : undefined;
test(
  "squad debate is private and follows claim, peer challenge, author synthesis",
  { skip: !url },
  async () => {
    const schema = "test_" + randomUUID().replaceAll("-", "");
    const admin = new pg.Pool({ connectionString: cleanUrl });
    await admin.query(`CREATE SCHEMA ${schema}`);
    const pool = new pg.Pool({
      connectionString: cleanUrl,
      options: `-c search_path=${schema}`,
    });
    try {
      await pool.query(
        await readFile(
          new URL("../src/lib/schema.sql", import.meta.url),
          "utf8",
        ),
      );
      const a = randomUUID(),
        b = randomUUID(),
        outsider = randomUUID(),
        squad = randomUUID();
      for (const id of [a, b, outsider])
        await pool.query(
          "INSERT INTO users(id,identity,sign_type,alias) VALUES($1,$2,'test',$3)",
          [id, id, id === a ? "Ada" : "Builder"],
        );
      await pool.query(
        "INSERT INTO squads(id,owner_id,name,invite_hash) VALUES($1,$2,'Study','invite')",
        [squad, a],
      );
      for (const id of [a, b])
        await pool.query(
          "INSERT INTO memberships(squad_id,user_id) VALUES($1,$2)",
          [squad, id],
        );
      await assert.rejects(
        discussionPosts(pool, outsider, squad),
        /membership/i,
      );
      const claim = await createDiscussionPost(
        pool,
        a,
        squad,
        "m1-1",
        "claim",
        null,
        "The old live cell is consumed and a new output holds the counter value.",
      );
      await assert.rejects(
        createDiscussionPost(
          pool,
          a,
          squad,
          "m1-1",
          "challenge",
          claim.id,
          "What if the input is edited instead of consumed?",
        ),
        /another member/i,
      );
      await assert.rejects(
        createDiscussionPost(
          pool,
          b,
          squad,
          "m1-2",
          "challenge",
          claim.id,
          "Does that hold for this different exercise?",
        ),
        /same exercise/i,
      );
      const challenge = await createDiscussionPost(
        pool,
        b,
        squad,
        "m1-1",
        "challenge",
        claim.id,
        "Where does the previous counter value remain visible after spending?",
      );
      await assert.rejects(
        createDiscussionPost(
          pool,
          b,
          squad,
          "m1-1",
          "synthesis",
          challenge.id,
          "It remains in the chain history.",
        ),
        /original author/i,
      );
      const synthesis = await createDiscussionPost(
        pool,
        a,
        squad,
        "m1-1",
        "synthesis",
        challenge.id,
        "The old cell remains in history but is dead, while the output carries the live state.",
      );
      assert.equal((await discussionPosts(pool, a, squad)).length, 3);
      assert.equal(synthesis.phase, "synthesis");
      await assert.rejects(
        createDiscussionPost(
          pool,
          a,
          squad,
          "m1-1",
          "synthesis",
          challenge.id,
          "Another synthesis in the same thread.",
        ),
        /already/i,
      );
      await assert.rejects(
        createDiscussionPost(
          pool,
          outsider,
          squad,
          "m1-1",
          "claim",
          null,
          "Private text must stay private to members.",
        ),
        /membership/i,
      );
    } finally {
      await pool.end();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      await admin.end();
    }
  },
);

test(
  "only reviewed current cards become lesson notes and withdrawal removes them",
  { skip: !url },
  async () => {
    const schema = "test_" + randomUUID().replaceAll("-", "");
    const admin = new pg.Pool({ connectionString: cleanUrl });
    await admin.query(`CREATE SCHEMA ${schema}`);
    const pool = new pg.Pool({
      connectionString: cleanUrl,
      options: `-c search_path=${schema}`,
    });
    try {
      await pool.query(
        await readFile(
          new URL("../src/lib/schema.sql", import.meta.url),
          "utf8",
        ),
      );
      const user = randomUUID(),
        card = randomUUID();
      await pool.query(
        "INSERT INTO users(id,identity,sign_type,alias) VALUES($1,$2,'test','Builder')",
        [user, user],
      );
      await pool.query(
        "INSERT INTO knowledge_cards(id,user_id,exercise_id,exercise_version,body,status) VALUES($1,$2,'m1-1',1,$3,'pending')",
        [
          card,
          user,
          "A counter update consumes the input cell and creates an output cell. The old cell stays in history as dead state, while the output is live.",
        ],
      );
      await assert.rejects(
        promoteCard(pool, card, "Reviewed against the linked source"),
        /published/i,
      );
      await pool.query(
        "UPDATE knowledge_cards SET status='published' WHERE id=$1",
        [card],
      );
      await promoteCard(pool, card, "Reviewed against the linked source");
      await promoteCard(pool, card, "Reviewed again against the linked source");
      assert.equal((await promotedLesson(pool, "m1-1"))?.cardId, card);
      await pool.query(
        "UPDATE knowledge_cards SET exercise_version=999 WHERE id=$1",
        [card],
      );
      assert.equal(await promotedLesson(pool, "m1-1"), null);
      await pool.query(
        "UPDATE knowledge_cards SET exercise_version=1,status='rejected' WHERE id=$1",
        [card],
      );
      assert.equal(await promotedLesson(pool, "m1-1"), null);
      await unpromoteCard(pool, card);
      assert.equal(await promotedLesson(pool, "m1-1"), null);
    } finally {
      await pool.end();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      await admin.end();
    }
  },
);
