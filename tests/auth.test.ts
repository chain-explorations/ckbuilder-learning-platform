import test from "node:test";
import assert from "node:assert/strict";
import { ccc } from "@ckb-ccc/shell";
import { buildChallenge, verifyChallenge } from "../src/lib/auth";
const signer = new ccc.SignerCkbPrivateKey(
  new ccc.ClientPublicTestnet(),
  "0x" + "01".repeat(32),
);
test("wallet proof binds domain, identity, scheme and expiry with actual signatures", async () => {
  const identity = await signer.getIdentity();
  const c = buildChallenge(identity, signer.signType, "http://localhost:3026");
  const signature = await signer.signMessage(c.message);
  assert.equal(
    await verifyChallenge(c, signature, "http://localhost:3026"),
    true,
  );
  assert.equal(
    await verifyChallenge(c, signature, "https://other.example"),
    false,
  );
  assert.equal(
    await verifyChallenge(
      { ...c, expiresAt: Date.now() - 1 },
      signature,
      "http://localhost:3026",
    ),
    false,
  );
  assert.equal(
    await verifyChallenge(
      { ...c, used: true },
      signature,
      "http://localhost:3026",
    ),
    false,
  );
  assert.equal(
    await verifyChallenge(
      { ...c, identity: "other" },
      signature,
      "http://localhost:3026",
    ),
    false,
  );
  assert.equal(
    await verifyChallenge(
      { ...c, message: c.message + "x" },
      signature,
      "http://localhost:3026",
    ),
    false,
  );
});
