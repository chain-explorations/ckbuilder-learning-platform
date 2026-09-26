import { readFile, writeFile } from "node:fs/promises";
import { ccc } from "@ckb-ccc/core";
import { localSigner, confirmed } from "../src/lib/devnet";
const data = await readFile("artifacts/devnet/counter");
const signer = await localSigner();
const lock = (await signer.getRecommendedAddressObj()).script;
const tx = ccc.Transaction.from({
  outputs: [{ lock }],
  outputsData: [ccc.hexFrom(data)],
});
const result = await confirmed(signer, tx);
await writeFile(
  "artifacts/devnet/deployment.json",
  JSON.stringify({ ...result, codeHash: ccc.hashCkb(data) }, null, 2),
);
console.log(result);
