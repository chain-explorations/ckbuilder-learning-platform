import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { ccc } from "@ckb-ccc/core";
import { getStore } from "../src/lib/store";
const base = process.env.APP_ORIGIN || "http://localhost:3026";
let cookie = "",
  user = "";
const request = async (path: string, body?: unknown) => {
  const res = await fetch(base + "/api/" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      Origin: base,
      Cookie: cookie,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  return { res, data };
};
const store = getStore();
try {
  const signer = new ccc.SignerCkbPrivateKey(
    new ccc.ClientPublicTestnet(),
    "0x" + randomBytes(32).toString("hex"),
  );
  const challenge = await request("auth/challenge", {
    identity: await signer.getIdentity(),
    signType: signer.signType,
  });
  const login = await request("auth/verify", {
    id: challenge.data.id,
    signature: await signer.signMessage(challenge.data.message),
  });
  assert.equal(login.res.status, 200);
  cookie = login.res.headers.get("set-cookie")!.split(";")[0];
  user = (await request("session")).data.profile.id;
  assert.equal(
    (await request("integration")).data.ready,
    true,
    "Deploy devnet and enable CKBUILDER_DEVNET",
  );
  const created = await request("integration", { action: "create" });
  assert.equal(created.res.status, 200, JSON.stringify(created.data));
  assert.equal(created.data.value, "0");
  const wrong = await request("integration", {
    action: "increment",
    nextValue: "2",
  });
  assert.equal(wrong.res.status, 400);
  const changed = await request("integration", {
    action: "increment",
    nextValue: "1",
  });
  assert.equal(changed.res.status, 200, JSON.stringify(changed.data));
  assert.equal(changed.data.value, "1");
  const state = await request("integration");
  assert.equal(state.data.project.value, "1");
  assert.equal(state.data.receipts.length, 2);
  await mkdir("artifacts/verification", { recursive: true });
  await writeFile(
    "artifacts/verification/devnet.json",
    JSON.stringify(
      {
        verifiedAt: new Date().toISOString(),
        creation: created.data,
        increment: changed.data,
        invalidTransitionRejected: wrong.res.status === 400,
      },
      null,
      2,
    ),
  );
  console.log(
    "Confirmed devnet creation and increment:",
    created.data.hash,
    changed.data.hash,
  );
} finally {
  if (user)
    await store.tx(async (db) => {
      for (const table of [
        "chain_receipts",
        "counter_projects",
        "service_events",
        "sessions",
      ])
        await db.query(`DELETE FROM ${table} WHERE user_id=$1`, [user]);
      await db.query("DELETE FROM users WHERE id=$1", [user]);
    });
  await store.pool.end();
}
