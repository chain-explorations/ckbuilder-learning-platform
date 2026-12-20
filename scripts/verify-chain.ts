/**
 * Content CI against the pinned CKB node. Every fixture in chain-fixtures.ts
 * is built, signed and submitted to the devnet; the node's verdict is compared
 * with the authored expectation and the verbatim error is recorded as evidence.
 * Requires `npm run devnet` to be running (CKB 0.208.0, offckb genesis).
 */
import { mkdir, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { ccc } from "@ckb-ccc/core";
import { JsonRpcTransformers } from "@ckb-ccc/core/advanced";
import { localSigner, devClient } from "../src/lib/devnet";
import { fixtures, FUND, PINNED, type Ctx } from "./chain-fixtures";
const url = process.env.CKB_RPC_URL || "http://127.0.0.1:8114";
const only = process.argv.slice(2);
async function rpc(method: string, params: unknown[]) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: 1, jsonrpc: "2.0", method, params }),
  });
  return (await r.json()) as {
    result?: unknown;
    error?: { code: number; message: string };
  };
}
const info = (await rpc("local_node_info", [])).result as { version: string };
if (!info.version.startsWith(PINNED.ckb))
  throw new Error(
    `Node is ${info.version}; content is pinned to ckb ${PINNED.ckb}.`,
  );
const signer = await localSigner();
const stranger = new ccc.SignerCkbPrivateKey(
  devClient(),
  "0x" + randomBytes(32).toString("hex"),
);
const lock = (await signer.getRecommendedAddressObj()).script;
const secpDep = (
  await devClient().getKnownScript(ccc.KnownScript.Secp256k1Blake160)
).cellDeps[0].cellDep;
async function commit(tx: ccc.Transaction) {
  const hash = await signer.sendTransaction(tx);
  const r = await signer.client.waitTransaction(hash, 0, 120000, 1000);
  if (r?.status !== "committed")
    throw new Error("setup transaction not committed");
  return hash;
}
// Setup: one live 200 CKB cell to spend, one cell that will be made dead, and
// one fresh 1000 CKB funding cell per fixture so no two fixtures share inputs.
const selected = fixtures.filter((f) => !only.length || only.includes(f.id));
const funding = selected.length + 2;
const setup = ccc.Transaction.from({
  outputs: [
    { lock, capacity: ccc.fixedPointFrom(200) },
    { lock, capacity: ccc.fixedPointFrom(200) },
    ...Array.from({ length: funding }, () => ({ lock, capacity: FUND })),
  ],
  outputsData: Array.from({ length: funding + 2 }, () => "0x"),
});
await setup.completeInputsByCapacity(signer);
await setup.completeFeeBy(signer, 1000);
const setupHash = await commit(setup);
const killer = ccc.Transaction.from({
  cellDeps: [secpDep],
  inputs: [{ previousOutput: { txHash: setupHash, index: 1 } }],
  outputs: [{ lock, capacity: ccc.fixedPointFrom(200) - 1000n }],
  outputsData: ["0x"],
});
await commit(killer);
const tip = await signer.client.getTip();
let next = 2;
const fund = () => {
  if (next >= funding + 2)
    throw new Error("fixture asked for more funding cells than were created");
  return ccc.OutPoint.from({ txHash: setupHash, index: next++ });
};
const ctx: Ctx = {
  signer,
  stranger,
  lock,
  secpDep,
  fund,
  spent: ccc.OutPoint.from({ txHash: setupHash, index: 0 }),
  dead: ccc.OutPoint.from({ txHash: setupHash, index: 1 }),
  tip,
};
type Row = {
  id: string;
  claim: string;
  kcs: string[];
  classes: number[];
  source: string;
  expected: string;
  verdict: "accept" | "reject";
  nodeError?: string;
  txHash?: string;
  cycles?: string;
  ok: boolean;
};
const rows: Row[] = [];
for (const f of selected) {
  let verdict: Row["verdict"] = "reject",
    nodeError: string | undefined,
    txHash: string | undefined,
    cycles: string | undefined;
  try {
    const built = await f.build(ctx);
    const tx = f.unsigned ? built : await signer.signTransaction(built);
    const j = JsonRpcTransformers.transactionFrom(tx);
    for (const { index, shannons } of f.forceCapacity ?? [])
      j.outputs[index].capacity = ccc.numToHex(shannons);
    const validator = f.validator ?? "passthrough";
    const dry = await rpc("test_tx_pool_accept", [j, validator]);
    if (dry.error) nodeError = `${dry.error.code}: ${dry.error.message}`;
    else {
      cycles = (dry.result as { cycles: string }).cycles;
      const sent = await rpc("send_transaction", [j, validator]);
      if (sent.error) nodeError = `${sent.error.code}: ${sent.error.message}`;
      else {
        verdict = "accept";
        txHash = sent.result as string;
        const r = await signer.client.waitTransaction(txHash, 0, 120000, 1000);
        if (r?.status !== "committed") {
          verdict = "reject";
          nodeError = `accepted by pool but status ${r?.status}`;
        }
      }
    }
  } catch (err) {
    nodeError =
      "builder: " + (err instanceof Error ? err.message : String(err));
  }
  const expected =
    "accept" in f.expect ? "accept" : `reject /${f.expect.reject.source}/`;
  const ok =
    "accept" in f.expect
      ? verdict === "accept"
      : verdict === "reject" && !!nodeError && f.expect.reject.test(nodeError);
  rows.push({
    id: f.id,
    claim: f.claim,
    kcs: f.kcs,
    classes: f.classes,
    source: f.source,
    expected,
    verdict,
    nodeError,
    txHash,
    cycles,
    ok,
  });
  console.log(
    `${ok ? "PASS" : "FAIL"} ${f.id} -> ${verdict}${nodeError ? " :: " + nodeError.slice(0, 300) : ""}`,
  );
}
const evidence = {
  verifiedAt: new Date().toISOString(),
  node: info.version,
  pinned: PINNED,
  rpc: url,
  fixtures: rows,
};
await mkdir("artifacts/verification", { recursive: true });
await writeFile(
  "artifacts/verification/chain-evidence.json",
  JSON.stringify(evidence, null, 2),
);
const failed = rows.filter((r) => !r.ok);
console.log(
  `${rows.length - failed.length}/${rows.length} chain claims verified against ckb ${info.version}.`,
);
if (failed.length) {
  console.error("Failed: " + failed.map((r) => r.id).join(", "));
  process.exit(1);
}
