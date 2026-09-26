import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { Store } from "../src/lib/store";
const url = process.env.TEST_DATABASE_URL;
let pool: pg.Pool, admin: pg.Pool, store: Store;
const schema = "test_" + randomUUID().replaceAll("-", "");
before(async () => {
  if (!url) return;
  admin = new pg.Pool({ connectionString: url });
  await admin.query(`CREATE SCHEMA ${schema}`);
  pool = new pg.Pool({
    connectionString: url,
    options: `-c search_path=${schema}`,
  });
  await pool.query(
    await readFile(new URL("../src/lib/schema.sql", import.meta.url), "utf8"),
  );
  store = new Store(pool);
});
after(async () => {
  if (pool) await pool.end();
  if (admin) {
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
async function user() {
  const id = randomUUID();
  await pool.query(
    "INSERT INTO users(id,identity,sign_type,alias) VALUES($1,$2,'test','Learner')",
    [id, id],
  );
  return id;
}
test(
  "duplicate trusted results award XP exactly once",
  { skip: !url },
  async () => {
    const id = await user(),
      attempt = randomUUID();
    await Promise.all([
      store.recordResult(id, "m1-2", attempt, true, { mode: "typescript" }),
      store.recordResult(id, "m1-2", attempt, true, { mode: "typescript" }),
    ]);
    await store.recordResult(id, "m1-2", randomUUID(), true, {});
    assert.equal((await store.profile(id)).xp, 30);
  },
);
test(
  "solution reveal is durable and cannot be cleared by a client",
  { skip: !url },
  async () => {
    const id = await user();
    await store.assist(id, "m1-2", true);
    await store.recordResult(id, "m1-2", randomUUID(), true, {});
    assert.equal((await store.profile(id)).xp, 0);
  },
);
test(
  "workspace ownership and optimistic revisions survive fresh reads",
  { skip: !url },
  async () => {
    const a = await user(),
      b = await user();
    await store.saveWorkspace(a, "playground", { "main.ts": "hello" }, 0);
    assert.equal(
      (await store.workspace(a, "playground")).files["main.ts"],
      "hello",
    );
    assert.equal(await store.workspace(b, "playground"), null);
    await assert.rejects(
      store.saveWorkspace(a, "playground", { "main.ts": "stale" }, 0),
      /changed/i,
    );
  },
);
test("leaderboards omit private learners", { skip: !url }, async () => {
  const id = await user();
  await store.recordResult(id, "m1-1", randomUUID(), true, {});
  assert.equal(
    (await store.leaderboard(false)).some((u: any) => u.id === id),
    false,
  );
  await store.updateProfile(id, { alias: "Visible", leaderboard: true });
  assert.equal(
    (await store.leaderboard(false)).some((u: any) => u.id === id),
    true,
  );
});
test(
  "squad capacity is enforced under concurrent joins and private progress stays hidden",
  { skip: !url },
  async () => {
    const owner = await user();
    const squad = await store.createSquad(owner, "Builders", 5);
    const members = await Promise.all(Array.from({ length: 9 }, () => user()));
    const joins = await Promise.allSettled(
      members.map((id) => store.joinSquad(id, squad.invite)),
    );
    assert.equal(joins.filter((x) => x.status === "fulfilled").length, 7);
    const details = await store.squads(owner);
    assert.equal(details[0].members.length, 8);
    assert.equal(details[0].members[1].xp, null);
    await assert.rejects(
      store.removeMember(members[0], squad.id, owner),
      /owner/i,
    );
  },
);

test(
  "saved reflection advances without awarding XP or recording a misconception",
  { skip: !url },
  async () => {
    const id = await user();
    await store.recordResult(id, "m1-5", randomUUID(), false, {
      mode: "reflection",
      text: "Outputs replace consumed cells.",
    });
    const profile = await store.profile(id);
    assert.ok(profile.completed.includes("m1-5"));
    assert.equal(profile.xp, 0);
    assert.equal(
      profile.skills.find(
        (s: { concept: string; state: string }) => s.concept === "cells",
      )?.state,
      "new",
    );
  },
);
test(
  "fresh transfer earns the original award once, not an additional farmable family",
  { skip: !url },
  async () => {
    const id = await user();
    await store.assist(id, "m1-3", true);
    await store.recordResult(id, "m1-3", randomUUID(), true, {});
    await store.recordResult(id, "m1-3-retry", randomUUID(), true, {});
    await store.recordResult(id, "m1-3-retry", randomUUID(), true, {});
    assert.equal((await store.profile(id)).xp, 10);
  },
);
test(
  "transactional worker retries cannot duplicate XP",
  { skip: !url },
  async () => {
    const id = await user(),
      job = randomUUID();
    await pool.query(
      "INSERT INTO jobs(id,user_id,exercise_id,request_key,files,status) VALUES($1,$2,'m1-2',$3,'{}','running')",
      [job, id, randomUUID()],
    );
    await Promise.all([
      store.finishJob(job, true, {}),
      store.finishJob(job, true, {}),
    ]);
    assert.equal((await store.profile(id)).xp, 30);
  },
);

test(
  "an independent checkpoint retry unlocks the next module and tests out of prior lessons",
  { skip: !url },
  async () => {
    const id = await user();
    await store.assist(id, "m1-11", true);
    await store.recordResult(id, "m1-11", randomUUID(), true, {});
    await store.recordResult(id, "m1-11-retry", randomUUID(), true, {});
    const profile = await store.profile(id);
    assert.ok(profile.completed.includes("m1-11"));
    assert.ok(profile.completed.includes("m1-11-retry"));
    assert.equal(profile.next.exercise.moduleId, "m2");
    assert.equal(profile.xp, 100);
  },
);

test(
  "trusted results retain persisted hint usage for adaptive practice",
  { skip: !url },
  async () => {
    const id = await user();
    await store.assist(id, "m1-2", false);
    await store.assist(id, "m1-2", false);
    await store.recordResult(id, "m1-2", randomUUID(), true, { hintLevel: 0 });
    const saved = await pool.query(
      "SELECT feedback FROM attempts WHERE user_id=$1",
      [id],
    );
    assert.equal(saved.rows[0].feedback.hintLevel, 2);
    const profile = await store.profile(id);
    assert.equal(profile.next.exercise.id, "m1-2-retry");
    assert.equal(profile.xp, 30);
  },
);
