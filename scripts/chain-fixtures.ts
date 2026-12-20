/**
 * Chain fixtures: every protocol claim the curriculum makes, expressed as a
 * transaction that a pinned CKB node must accept or reject. The node is the
 * grader; nothing here approximates consensus rules. Run with verify:chain.
 */
import { ccc } from "@ckb-ccc/core";
export const PINNED = { ckb: "0.208.0" } as const;
export type Verdict = { accept: true } | { reject: RegExp };
export type Fixture = {
  id: string;
  /** The claim in one sentence, as a learner would state it. */
  claim: string;
  /** Knowledge-component ids from docs/evidence/knowledge-components.md. */
  kcs: string[];
  /** Misconception-catalogue classes this fixture guards against. */
  classes: number[];
  /** Primary source for the rule. */
  source: string;
  build: (c: Ctx) => Promise<ccc.Transaction>;
  expect: Verdict;
  /** Send with this outputs_validator (default passthrough). */
  validator?: "passthrough" | "well_known_scripts_only";
  /** Skip signing (the fixture is about a pre-signature rejection). */
  unsigned?: boolean;
  /** Capacities to force on the JSON sent to the node, after signing. The
   * SDK raises any output capacity to its occupied minimum every time it
   * touches a transaction (CellOutput.from with outputData), so a fixture
   * about an under-capacity cell must patch the wire form. The node checks
   * capacity before it runs any script, so the verdict is still about
   * capacity, not about the now-stale signature. */
  forceCapacity?: { index: number; shannons: bigint }[];
};
export type Ctx = {
  signer: ccc.SignerCkbPrivateKey;
  stranger: ccc.SignerCkbPrivateKey;
  lock: ccc.Script;
  secpDep: ccc.CellDepLike;
  /** A fresh, committed 1000 CKB cell owned by the fixture key. Each call
   * hands out a different cell so fixtures never share inputs. */
  fund: () => ccc.OutPoint;
  /** A live 200 CKB cell owned by the fixture key, created during setup. */
  spent: ccc.OutPoint;
  /** A cell already consumed on chain, for dead-input fixtures. */
  dead: ccc.OutPoint;
  tip: bigint;
};
export const FUND = ccc.fixedPointFrom(1000);
const ckb = (n: string | number) => ccc.fixedPointFrom(n);
/** Spend one fresh funding cell into the given outputs plus change. Capacities
 * are set after construction because the SDK silently raises an authored
 * capacity to the occupied minimum, which would hide the very rule under test. */
async function funded(
  c: Ctx,
  outputs: {
    capacity: bigint;
    data?: ccc.Hex;
    lock?: ccc.Script;
    type?: ccc.Script;
  }[],
  fee: bigint = 1_000_000n,
) {
  const tx = ccc.Transaction.from({
    cellDeps: [c.secpDep],
    inputs: [{ previousOutput: c.fund() }],
    outputs: outputs.map((o) => ({
      lock: o.lock ?? c.lock,
      type: o.type,
      capacity: o.capacity,
    })),
    outputsData: outputs.map((o) => o.data ?? "0x"),
  });
  const change = FUND - outputs.reduce((a, o) => a + o.capacity, 0n) - fee;
  if (change > 0n) tx.addOutput({ lock: c.lock, capacity: change });
  outputs.forEach((o, i) => (tx.outputs[i].capacity = o.capacity));
  return tx;
}
/** Minimum fee at 1000 shannons/KB on the in-block size: the serialized size
 * of the signed transaction plus 4 bytes (its offset slot in the block's
 * transaction vector). Measured on a signed clone because the signature has a
 * fixed length and only the fee, not the size, changes afterwards. */
export async function minimumFee(c: Ctx, unsigned: ccc.Transaction) {
  const signed = await c.signer.signTransaction(unsigned.clone());
  const size = BigInt(signed.toBytes().length) + 4n;
  return (size * 1000n + 999n) / 1000n;
}
export const fixtures: Fixture[] = [
  {
    id: "capacity-minimum-accept",
    claim:
      "A secp256k1 cell with empty data needs exactly 61 CKB: 8 capacity bytes, 32 code hash, 1 hash type, 20 args.",
    kcs: ["KC-B1", "KC-B2"],
    classes: [2],
    source:
      "ckb util/occupied-capacity capacity.rs:14-50; RFC 0022 occupied(cell) <= capacity",
    build: (c) => funded(c, [{ capacity: ckb(61) }]),
    expect: { accept: true },
  },
  {
    id: "capacity-minimum-reject",
    claim:
      "One shannon below the occupied size is rejected; the node, not the wallet, enforces it.",
    kcs: ["KC-B2"],
    classes: [2],
    source:
      "capacity.rs:14-50; verification CapacityError::InsufficientCellCapacity",
    build: (c) => funded(c, [{ capacity: 6099999999n }]),
    forceCapacity: [{ index: 0, shannons: 6099999999n }],
    expect: { reject: /InsufficientCellCapacity/ },
  },
  {
    id: "capacity-data-counts",
    claim:
      "Cell data occupies capacity too: 61 CKB cannot hold 8 bytes of data; 69 CKB can.",
    kcs: ["KC-B2", "KC-H3"],
    classes: [2],
    source: "capacity.rs occupied_capacity includes data length",
    build: (c) =>
      funded(c, [{ capacity: ckb(61), data: "0x0000000000000000" }]),
    forceCapacity: [{ index: 0, shannons: ckb(61) }],
    expect: { reject: /InsufficientCellCapacity/ },
  },
  {
    id: "capacity-data-counts-accept",
    claim: "A 69 CKB cell holds 8 bytes of data under a 20-byte-args lock.",
    kcs: ["KC-B2", "KC-H3"],
    classes: [2],
    source: "capacity.rs occupied_capacity",
    build: (c) =>
      funded(c, [{ capacity: ckb(69), data: "0x0000000000000000" }]),
    expect: { accept: true },
  },
  {
    id: "outputs-exceed-inputs",
    claim:
      "Outputs may not sum to more than inputs; capacity is conserved, never created.",
    kcs: ["KC-B3", "KC-D2"],
    classes: [3, 6],
    source: "verification CapacityVerifier; RFC 0022 capacity conservation",
    build: async (c) => {
      const tx = ccc.Transaction.from({
        cellDeps: [c.secpDep],
        inputs: [{ previousOutput: c.spent }],
        outputs: [{ lock: c.lock, capacity: ckb(300) }],
        outputsData: ["0x"],
      });
      return tx;
    },
    expect: { reject: /Overflow|OutputsSumOverflow|CapacityOverflow/ },
  },
  {
    id: "fee-zero-rejected",
    claim:
      "A transaction whose outputs equal its inputs pays no fee and is rejected by the pool's minimum fee rate.",
    kcs: ["KC-B3", "KC-B4"],
    classes: [3],
    source:
      "ckb rpc/README PoolRejectedTransactionByMinFeeRate; tx_pool.rs min_fee_rate 1000",
    build: (c) => funded(c, [{ capacity: ckb(200) }], 0n),
    expect: { reject: /PoolRejectedTransactionByMinFeeRate/ },
  },
  {
    id: "fee-exact-minimum",
    claim:
      "The minimum fee is 1000 shannons per 1000 bytes of the transaction's in-block size, which is its serialized size plus 4 bytes.",
    kcs: ["KC-B4", "KC-H3"],
    classes: [3],
    source:
      "ckb rpc/README fee / (1000 * tx_serialization_size_in_block_in_bytes)",
    build: async (c) => {
      const tx = await funded(c, [{ capacity: ckb(200) }], 0n);
      const fee = await minimumFee(c, tx);
      tx.outputs[tx.outputs.length - 1].capacity = FUND - ckb(200) - fee;
      return tx;
    },
    expect: { accept: true },
  },
  {
    id: "fee-one-shannon-short",
    claim:
      "One shannon under the minimum fee rate is rejected; fee is a rate on bytes, not a fixed number.",
    kcs: ["KC-B4", "KC-H3"],
    classes: [3],
    source: "ckb rpc/README PoolRejectedTransactionByMinFeeRate",
    build: async (c) => {
      const tx = await funded(c, [{ capacity: ckb(200) }], 0n);
      const fee = (await minimumFee(c, tx)) - 1n;
      tx.outputs[tx.outputs.length - 1].capacity = FUND - ckb(200) - fee;
      return tx;
    },
    expect: { reject: /PoolRejectedTransactionByMinFeeRate/ },
  },
  {
    id: "cell-dep-missing",
    claim:
      "Without the secp256k1 dep group in cell_deps the lock's code cannot be found, however correct the signature is.",
    kcs: ["KC-F1", "KC-F2"],
    classes: [5],
    source: "script/src/types.rs code locating; RFC 0022 cell_deps",
    unsigned: true,
    build: async (c) => {
      const tx = await funded(c, [{ capacity: ckb(200) }]);
      // prepareTransaction re-adds the signer's known cell deps, so strip
      // them after preparing and sign the dep-less transaction.
      const prepared = await c.signer.prepareTransaction(tx);
      prepared.cellDeps = [];
      return c.signer.signOnlyTransaction(prepared);
    },
    expect: { reject: /ScriptNotFound|InvalidCodeHash/ },
  },
  {
    id: "cell-dep-unknown-outpoint",
    claim:
      "A cell dep pointing at an outpoint that does not exist fails resolution before any script runs.",
    kcs: ["KC-A2", "KC-F1", "KC-D2"],
    classes: [5],
    source:
      "ckb rpc/README -301 TransactionFailedToResolve; resolver Unknown(OutPoint)",
    build: async (c) => {
      const tx = await funded(c, [{ capacity: ckb(200) }]);
      tx.cellDeps = [
        ccc.CellDep.from({
          outPoint: { txHash: ("0x" + "ab".repeat(32)) as ccc.Hex, index: 0 },
          depType: "depGroup",
        }),
      ];
      return tx;
    },
    expect: { reject: /Resolve|Unknown/ },
  },
  {
    id: "input-dead",
    claim:
      "A cell that an earlier committed transaction consumed is dead; spending it again fails resolution.",
    kcs: ["KC-A1", "KC-A2"],
    classes: [6],
    source: "resolver Dead(OutPoint); RFC 0002 cell model",
    build: async (c) =>
      ccc.Transaction.from({
        cellDeps: [c.secpDep],
        inputs: [{ previousOutput: c.dead }],
        outputs: [{ lock: c.lock, capacity: ckb(199) }],
        outputsData: ["0x"],
      }),
    expect: { reject: /Dead|Resolve/ },
  },
  {
    id: "input-duplicate",
    claim:
      "The same outpoint cannot appear twice among a transaction's inputs.",
    kcs: ["KC-A2", "KC-D4"],
    classes: [6],
    source: "verification DuplicateDepsVerifier / DuplicateInputs",
    build: async (c) =>
      ccc.Transaction.from({
        cellDeps: [c.secpDep],
        inputs: [{ previousOutput: c.spent }, { previousOutput: c.spent }],
        outputs: [{ lock: c.lock, capacity: ckb(399) }],
        outputsData: ["0x"],
      }),
    expect: { reject: /Duplicate|Dead|Resolve/ },
  },
  {
    id: "witness-wrong-key",
    claim:
      "A signature from a different key over the same transaction fails the secp256k1 lock with its own error code.",
    kcs: ["KC-E1", "KC-E2", "KC-E3", "KC-C5"],
    classes: [7],
    source:
      "ckb-system-scripts secp256k1_blake160_sighash_all.c; error -31 ERROR_PUBKEY_BLAKE160_HASH",
    unsigned: true,
    build: async (c) => {
      const tx = await funded(c, [{ capacity: ckb(200) }]);
      // The stranger has no cells in this transaction, so its signer would
      // find nothing to sign; prepare with the owner, then sign the owner's
      // witness slot with the stranger's key.
      const prepared = await c.signer.prepareTransaction(tx);
      const info = await prepared.getSignHashInfo(c.lock, c.signer.client);
      const witness = prepared.getWitnessArgs(info!.position)!;
      witness.lock = await c.stranger._signMessage(info!.message);
      prepared.setWitnessArgs(info!.position, witness);
      return prepared;
    },
    expect: { reject: /ValidationFailure|error code -31|-31/ },
  },
  {
    id: "witness-empty",
    claim:
      "An unsigned transaction is not 'pending a signature'; the lock script runs and rejects it.",
    kcs: ["KC-E1", "KC-E3", "KC-C5"],
    classes: [7],
    source:
      "secp256k1_blake160_sighash_all.c witness checks; error -1/-2 on missing or malformed witness",
    unsigned: true,
    build: (c) => funded(c, [{ capacity: ckb(200) }]),
    expect: { reject: /ValidationFailure|error code/ },
  },
  {
    id: "hash-type-data-for-type-script",
    claim:
      "hash_type selects how code is found: the secp256k1 code hash with hash_type data matches no cell data hash and the script is not found.",
    kcs: ["KC-F2", "KC-F3", "KC-K3"],
    classes: [9],
    source:
      "RFC 0032 VM version selection; util/constant consensus.rs hash types",
    build: async (c) => {
      // Spend from a cell locked by a script that uses hash_type data with the type-based code hash.
      const wrong = ccc.Script.from({ ...c.lock, hashType: "data" });
      const fund = await funded(c, [{ capacity: ckb(100), lock: wrong }]);
      const hash = await c.signer.client.sendTransaction(
        await c.signer.signTransaction(fund),
      );
      await c.signer.client.waitTransaction(hash, 0, 120000, 1000);
      const spend = ccc.Transaction.from({
        cellDeps: [c.secpDep],
        inputs: [{ previousOutput: { txHash: hash, index: 0 } }],
        outputs: [{ lock: c.lock, capacity: ckb(99) }],
        outputsData: ["0x"],
      });
      return spend;
    },
    expect: { reject: /InvalidCodeHash|ScriptNotFound|not found/i },
  },
  {
    id: "since-relative-immature",
    claim:
      "An input with a relative since of 1000 blocks is immature until 1000 blocks after the cell was committed; the pool rejects it until then.",
    kcs: ["KC-G1", "KC-G2"],
    classes: [11],
    source: "RFC 0017; verification transaction_verifier.rs SinceVerifier",
    build: async (c) =>
      ccc.Transaction.from({
        cellDeps: [c.secpDep],
        inputs: [{ previousOutput: c.spent, since: 0x80000000000003e8n }],
        outputs: [{ lock: c.lock, capacity: ckb(199) }],
        outputsData: ["0x"],
      }),
    expect: { reject: /Immature|since/i },
  },
  {
    id: "since-absolute-past",
    claim:
      "An absolute block since below the current tip is already satisfied and the transaction is accepted.",
    kcs: ["KC-G1", "KC-G2"],
    classes: [11],
    source: "RFC 0017 absolute block number flag",
    build: async (c) =>
      ccc.Transaction.from({
        cellDeps: [c.secpDep],
        inputs: [{ previousOutput: c.spent, since: 1n }],
        outputs: [{ lock: c.lock, capacity: ckb(199) }],
        outputsData: ["0x"],
      }),
    expect: { accept: true },
  },
  {
    id: "outputs-validator-rejects-custom-lock",
    claim:
      "send_transaction with well_known_scripts_only refuses an output whose lock is not a known script, even though the transaction is valid.",
    kcs: ["KC-B4", "KC-D2"],
    classes: [18],
    source: "ckb rpc/README PoolRejectedTransactionByOutputsValidator (-1102)",
    validator: "well_known_scripts_only",
    build: (c) =>
      funded(c, [
        {
          capacity: ckb(100),
          lock: ccc.Script.from({
            codeHash: "0x" + "11".repeat(32),
            hashType: "data",
            args: "0x",
          }),
        },
      ]),
    expect: { reject: /OutputsValidator|-1102/ },
  },
  {
    id: "outputs-validator-passthrough-accepts-custom-lock",
    claim:
      "The same transaction is accepted with passthrough: outputs_validator is a node-side safety rail, not a consensus rule.",
    kcs: ["KC-B4", "KC-C1"],
    classes: [18],
    source: "ckb rpc/README outputs_validator",
    build: (c) =>
      funded(c, [
        {
          capacity: ckb(100),
          lock: ccc.Script.from({
            codeHash: "0x" + "11".repeat(32),
            hashType: "data",
            args: "0x",
          }),
        },
      ]),
    expect: { accept: true },
  },
];
