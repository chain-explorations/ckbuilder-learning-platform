import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { ccc } from "@ckb-ccc/core";
import pg from "pg";
import { promoteCard } from "../src/lib/knowledge-promotion";
import { getExercise } from "../src/lib/curriculum";
const base = process.env.APP_TEST_URL;
test(
  "HTTP wallet session, replay defense, private persistence, XP, tutor fallback and worker outage",
  { skip: !base },
  async () => {
    const signer = new ccc.SignerCkbPrivateKey(
      new ccc.ClientPublicTestnet(),
      "0x" + randomBytes(32).toString("hex"),
    );
    let cookie = "",
      user = "", squadId = "";
    async function request(path: string, body?: unknown, origin = base!) {
      return fetch(base + "/api/" + path, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          Origin: origin,
          ...(cookie ? { Cookie: cookie } : {}),
          "Content-Type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    }
    const pool = new pg.Pool({
      connectionString: process.env.TEST_DATABASE_URL,
    });
    try {
      const curriculum = await (await request("curriculum")).json();
      assert.equal(curriculum.length, 6);
      assert.ok(!("solution" in curriculum[0].exercises[1]));
      assert.equal((await request("profile", { alias: "Nobody" })).status, 401);
      const challenge = await (
        await request("auth/challenge", {
          identity: await signer.getIdentity(),
          signType: signer.signType,
        })
      ).json();
      const proof = {
        id: challenge.id,
        signature: await signer.signMessage(challenge.message),
      };
      const login = await request("auth/verify", proof);
      assert.equal(login.status, 200);
      cookie = login.headers.get("set-cookie")!.split(";")[0];
      assert.equal((await request("auth/verify", proof)).status, 401);
      const session = await (await request("session")).json();
      user = session.profile.id;
      assert.equal(session.authenticated, true);
      assert.equal(
        (
          await request(
            "profile",
            { alias: "Fixture" },
            "https://wrong.example",
          )
        ).status,
        403,
      );
      await request("profile", {
        alias: "HTTP verification fixture",
        background: "Ethereum",
        onboarded: true,
      });
      const answer = {
        exerciseId: "m1-1",
        // The public option order is shuffled; the key stays server-side.
        answer: getExercise(curriculum[0].exercises[0].id)!.answer!,
        requestKey: randomUUID(),
      };
      assert.equal(
        (await (await request("answer", answer)).json()).awarded,
        10,
      );
      assert.equal((await (await request("answer", answer)).json()).awarded, 0);
      const progress = await (await request("progress")).json();
      assert.equal(progress.xp, 10);
      assert.equal(progress.next.exercise.id, "m1-3");
      assert.equal(
        (
          await request("workspace", {
            id: "test-project",
            files: { "main.ts": "export function solve(){ return 3; }" },
            revision: 0,
          })
        ).status,
        200,
      );
      assert.equal(
        (await (await request("workspace?id=test-project")).json()).revision,
        1,
      );
      assert.equal(
        (
          await request("workspace", {
            id: "test-project",
            files: { "main.ts": "stale" },
            revision: 0,
          })
        ).status,
        409,
      );
      const cardBody =
        "A cell is immutable once committed. A transaction consumes its live input and creates a new output for the next state; the old input remains in history.";
      assert.equal((await request("knowledge/library")).status, 200);
      const draft = await (
        await request("knowledge/draft", {
          exerciseId: "m1-1",
          body: cardBody,
          showAlias: false,
        })
      ).json();
      assert.equal(draft.status, "draft");
      assert.equal(
        (await (await request("knowledge/mine?exerciseId=m1-1")).json()).body,
        cardBody,
      );
      assert.deepEqual(await (await request("knowledge/library")).json(), []);
      const pending = await (
        await request("knowledge/submit", { exerciseId: "m1-1" })
      ).json();
      assert.equal(pending.status, "pending");
      assert.deepEqual(await (await request("knowledge/library")).json(), []);
      await pool.query(
        "UPDATE knowledge_cards SET status='published' WHERE id=$1",
        [pending.id],
      );
      const cards = await (await request("knowledge/library")).json();
      assert.equal(cards.length, 1);
      assert.equal(cards[0].body, cardBody);
      assert.equal(cards[0].alias, null);
      assert.equal("user_id" in cards[0], false);
      await promoteCard(pool,pending.id,"Reviewed the explanation against the CKB source.");
      const lesson = await (await request("knowledge/lesson?exerciseId=m1-1")).json();
      assert.equal(lesson.body,cardBody);
      assert.equal(lesson.alias,null);
      assert.equal(
        (
          await (
            await request("knowledge/withdraw", { exerciseId: "m1-1" })
          ).json()
        ).status,
        "rejected",
      );
      assert.deepEqual(await (await request("knowledge/library")).json(), []);
      assert.equal(await (await request("knowledge/lesson?exerciseId=m1-1")).json(),null);
      const squad = await (await request("squads/create",{name:"HTTP study circle",weeklyGoal:3})).json();
      squadId = squad.id;
      assert.equal((await request("squads/discussion?squadId="+squadId)).status,200);
      const claim = await (await request("squads/discussion",{squadId,exerciseId:"m1-1",phase:"claim",parentId:null,body:"The input cell becomes dead and the output cell is the new live state."})).json();
      assert.equal(claim.phase,"claim");
      assert.equal((await request("squads/discussion",{squadId,exerciseId:"m1-1",phase:"challenge",parentId:claim.id,body:"Could I update the same cell instead of consuming it?"})).status,400);
      assert.equal((await (await request("squads/discussion?squadId="+squadId)).json()).length,1);
      const tutor = await request("tutor", {
        exerciseId: "m1-2",
        message: "What does capacity mean?",
        files: { "main.ts": "// learning" },
      });
      assert.equal(tutor.status, 200);
      assert.ok((await tutor.text()).length > 50);
      assert.equal(
        (await (await request("tutor?exerciseId=m1-2")).json()).length,
        2,
      );
      const submitted = await request("submit", {
        exerciseId: "m1-2",
        files: { "main.ts": "export function solve(){return 61;}" },
        requestKey: randomUUID(),
      });
      assert.equal(submitted.status, 503);
      assert.match((await submitted.json()).error, /offline/i);
      assert.equal((await request("auth/logout", {})).status, 200);
      assert.equal(
        (await (await request("session")).json()).authenticated,
        false,
      );
    } finally {
      if (user) {
        await pool.query("BEGIN");
        try {
          if (squadId) await pool.query("DELETE FROM squads WHERE id=$1",[squadId]);
          for (const table of [
            "knowledge_cards",
            "xp_events",
            "jobs",
            "attempts",
            "assistance",
            "workspaces",
            "tutor_messages",
            "service_events",
            "sessions",
            "chain_receipts",
            "counter_projects",
          ])
            await pool.query(`DELETE FROM ${table} WHERE user_id=$1`, [user]);
          await pool.query("DELETE FROM users WHERE id=$1", [user]);
          await pool.query("COMMIT");
        } catch (e) {
          await pool.query("ROLLBACK");
          throw e;
        }
      }
      await pool.end();
    }
  },
);
test(
  "guest quiz practice gives feedback without recording progress",
  { skip: !base },
  async () => {
    const check = (body: unknown, cookie?: string) =>
      fetch(base + "/api/practice-check", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: base!,
          ...(cookie ? { cookie } : {}),
        },
        body: JSON.stringify(body),
      });
    const key = getExercise("m1-1")!.answer!;
    const right = await (await check({ exerciseId: "m1-1", answer: key })).json();
    assert.equal(right.passed, true);
    assert.equal(right.awarded, 0);
    assert.equal(right.mode, "practice");
    const wrong = await (await check({ exerciseId: "m1-1", answer: "nope" })).json();
    assert.equal(wrong.passed, false);
    assert.equal((await check({ exerciseId: "m1-2", answer: "x" })).status, 400);
    assert.equal(
      (await check({ exerciseId: "m1-1", answer: key }, "ckbuilder-session=x")).status,
      409,
    );
  },
);
