import { ccc } from "@ckb-ccc/core";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
const genesis =
  "0xb15fa8a50781f3a8bf84759682e2ce4027b7ae5361df45e8b68855ee413104be";
// Public offckb Alice fixture, usable only on the pinned localhost dev chain.
const fixtureKey =
  "0x6109170b275a09ad54877b82f7d9930f88cab5717d484fb4741ae9d1dd078cd6";
export const devClient = () =>
  new ccc.ClientPublicTestnet({
    url: "http://127.0.0.1:8114",
    fallbacks: [],
    timeout: 10000,
    scripts: {
      [ccc.KnownScript.NervosDao]: {
        codeHash:
          "0x82d76d1b75fe2fd9a27dfbaa65a039221a380d76c926f378d3f81cf3e7e13f2e",
        hashType: "type",
        cellDeps: [
          {
            cellDep: {
              outPoint: {
                txHash:
                  "0x1bb87da347a776a927ab6593e1e10304ca195f8e24279f039008d5e3115b1bf7",
                index: 2,
              },
              depType: "code",
            },
          },
        ],
      },
      [ccc.KnownScript.AnyoneCanPay]: {
        codeHash:
          "0xe09352af0066f3162287763ce4ddba9af6bfaeab198dc7ab37f8c71c9e68bb5b",
        hashType: "type",
        cellDeps: [
          {
            cellDep: {
              outPoint: {
                txHash:
                  "0x1bb87da347a776a927ab6593e1e10304ca195f8e24279f039008d5e3115b1bf7",
                index: 8,
              },
              depType: "code",
            },
          },
        ],
      },
      [ccc.KnownScript.Secp256k1Blake160]: {
        codeHash:
          "0x9bd7e06f3ecf4be0f2fcd2188b23f1b9fcc88e5d4b65a8637b17723bbda3cce8",
        hashType: "type",
        cellDeps: [
          {
            cellDep: {
              outPoint: {
                txHash:
                  "0x4d804f1495612631da202fe9902fa9899118554b08138cfe5dfb50e1ede76293",
                index: 0,
              },
              depType: "depGroup",
            },
          },
        ],
      },
    },
  });
export async function localSigner() {
  const client = devClient();
  if ((await client.getBlockByNumber(0))?.header.hash !== genesis)
    throw new Error("The RPC is not the pinned learning devnet.");
  return new ccc.SignerCkbPrivateKey(client, fixtureKey);
}
export const encodeCounter = (n: bigint) => {
  if (n < 0n || n > 0xffffffffffffffffn)
    throw new Error("Counter out of range");
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(n);
  return "0x" + b.toString("hex");
};
export async function confirmed(signer: ccc.Signer, tx: ccc.Transaction) {
  await tx.completeInputsByCapacity(signer);
  await tx.completeFeeBy(signer, 1000);
  const hash = await signer.sendTransaction(tx);
  const receipt = await signer.client.waitTransaction(hash, 0, 90000, 1000);
  if (receipt?.status !== "committed")
    throw new Error("Transaction was not committed.");
  return { hash, block: receipt.blockNumber?.toString() };
}
export async function deployment() {
  return JSON.parse(
    await readFile(resolve("artifacts/devnet/deployment.json"), "utf8"),
  ) as { hash: string; codeHash: string };
}
export async function counterTransaction(
  user: string,
  previous?: { hash: string; value: string },
  after?: string,
) {
  const signer = await localSigner(),
    dep = await deployment();
  const lock = (await signer.getRecommendedAddressObj()).script;
  const type = ccc.Script.from({
    codeHash: dep.codeHash,
    hashType: "data1",
    args: "0x" + createHash("sha256").update(user).digest("hex"),
  });
  const value = previous ? BigInt(after ?? "") : 0n;
  if (previous && value !== BigInt(previous.value) + 1n)
    throw new Error("Propose exactly the previous counter plus one.");
  const tx = ccc.Transaction.from({
    cellDeps: [{ outPoint: { txHash: dep.hash, index: 0 }, depType: "code" }],
    inputs: previous
      ? [{ previousOutput: { txHash: previous.hash, index: 0 } }]
      : [],
    outputs: [{ capacity: ccc.fixedPointFrom(200), lock, type }],
    outputsData: [encodeCounter(value)],
  });
  const result = await confirmed(signer, tx);
  return { ...result, value: value.toString(), mode: "devnet execution" };
}
