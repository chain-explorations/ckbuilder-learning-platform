import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { ccc } from "@ckb-ccc/core";
import pg from "pg";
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
      user = "";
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
        answer: curriculum[0].exercises[0].options[1],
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
          for (const table of [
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
