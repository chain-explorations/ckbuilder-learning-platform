# 03 — CKB Concept Inventory (CKB-CI v1.0)

**Compiled:** 2026-10-15
**Modelled on:** Hestenes, Wells & Swackhamer, "Force Concept Inventory", *The Physics Teacher* 30 (1992) 141–158, and the Hake (1998) normalised-gain protocol built on it.
**Inputs:** `01-misconception-catalogue.md` (19 error classes, 105 instances) and `02-knowledge-component-map.md` (47 knowledge components, verified RFC index). Every distractor below is a belief a real developer held in one of the catalogue's threads; every key is justified by an RFC section or a `ckb`/`ckb-std`/`ckb-system-scripts` source line from the KC map, re-read in the clones for this document.

## 0. What this is and is not

The FCI works because each wrong option is not a random foil but a *commonsense alternative* that students actually hold, so a wrong answer tells the instructor which belief to attack. This inventory does the same for CKB: the 30 items present a concrete transaction, cell, script or node error string and ask what happens or why; the three wrong options are the catalogue's misconceptions, verbatim in spirit and cited by instance URL.

It is **not** a mastery test for the course. Inventory items are never used as exercises, never explained to learners, and never reused in mastery checks (section 4). Its purpose is to measure, with a pre/post/delayed design, whether the course changes the *model* a developer carries, independently of whether they can imitate the tutorials.

Scope follows the KC map: sections A–K (cell model, capacity, lock/type, transaction structure, witnesses, cell deps and code location, `since`, Molecule, CKB-VM, standard scripts, CKB2021/2023). Section L (Fiber) is excluded: the catalogue has no field misconceptions about Fiber, so no honest distractors exist yet.

### Design constraints honoured

- 30 items, 4 options, exactly one key. No "all/none of the above", no negated stems ("which is NOT"), no definition-recall.
- Weighting follows the catalogue ranking: Molecule 4 items, capacity 3, change/fee 3, VM 3, cell deps 3, state-transition model 2, witness/signing 3, Type ID/script identity 3, `hash_type` 2, lock-vs-type 1, `since` 1, cycles 1, ACP/owner 1, DAO 1 (the DAO item also covers witnesses and header deps).
- Numbers used in keys are the KC map's verified values, re-read in source for this document: 61 CKB = 8 + 32 + 1 + 20 bytes (`ckb/util/gen-types/src/extension/capacity.rs:14-41`); `hash_type` encodings 0/1/2/4 (`ckb/util/constant/src/consensus.rs:7-12`); `max_tx_verify_cycles` default = 3,500,000 × 20 = 70,000,000 (`ckb/util/app-config/src/legacy/tx_pool.rs:14`, `ckb/spec/src/consensus.rs:70`); min fee rate 1000 shannons/KB (`tx_pool.rs:10`); block limits 597,000 bytes / 3.5 × 10⁹ cycles (`consensus.rs:81-84`); sUDT amount u128 LE in the first 16 bytes (RFC 25 Rule 1); Type ID args 32 bytes, ≤ 1 input and ≤ 1 output per group, creation hash = ckbhash(`inputs[0]` bytes ‖ first output index as u64 LE) (`ckb/script/src/type_id.rs:36-75`); DAO phase-2 `since` flag byte `0x20` (`ckb-system-scripts/c/dao.c:259-261`).
- Option order was randomised per item after writing (key positions: A 7, B 8, C 8, D 7).

## 1. Blueprint

| Item | Primary catalogue class (rank) | KC ids | Difficulty |
|---|---|---|---|
| CI-01 | 1 Molecule | H1, H2 | easy |
| CI-02 | 1 Molecule | H1, J1 | easy |
| CI-03 | 1 Molecule | H1, I2, C5 | hard |
| CI-04 | 1 Molecule | H1, B1 | medium |
| CI-05 | 2 Occupied capacity | B2 | easy |
| CI-06 | 2 Occupied capacity | B2, H3 | medium |
| CI-07 | 2 Occupied capacity | B2, J1 | medium |
| CI-08 | 3 Change/fee | B2, B3, B4 | medium |
| CI-09 | 3 Change/fee | B3 | easy |
| CI-10 | 3 Change/fee | B4 | hard |
| CI-11 | 4 VM semantics | I1, K2 | medium |
| CI-12 | 4 VM semantics | I2 | medium |
| CI-13 | 4 VM semantics | C4, I3, E5 | medium |
| CI-14 | 5 Cell deps | A2, D2, F1 | easy |
| CI-15 | 5 Cell deps | F2 | hard |
| CI-16 | 5 Cell deps | C5, F5 | medium |
| CI-17 | 6 State-transition model | A1, A2 | easy |
| CI-18 | 6 State-transition model | A3, C3, J1 | easy |
| CI-19 | 7 Witness/signing | C4, E1, E2 | medium |
| CI-20 | 7 Witness/signing | E2, E5, J2 | hard |
| CI-21 | 7 Witness/signing (+15 DAO) | E1, F6, J5 | hard |
| CI-22 | 8 Type ID / identity | C6, F2, F4 | easy |
| CI-23 | 8 Type ID / identity | C6, A4 | medium |
| CI-24 | 8 Type ID / identity | J1 | medium |
| CI-25 | 9 hash_type | F3, K2 | easy |
| CI-26 | 9 hash_type | F2, F3, F5 | medium |
| CI-27 | 10 Lock vs type | C2, C3, J5 | easy |
| CI-28 | 11 since | G1, G2, D1, A4 | medium |
| CI-29 | 12 Cycles | B4, D3 | medium |
| CI-30 | 14 ACP / owner (+8) | J1, J2 | hard |

KC coverage: A1 A2 A3 A4 · B1 B2 B3 B4 · C2 C3 C4 C5 C6 · D1 D2 D3 · E1 E2 E5 · F1 F2 F3 F4 F5 F6 · G1 G2 · H1 H2 H3 · I1 I2 I3 · J1 J2 J5 · K2. Every section A–K is measured at least once. Not measured: A5, C1, D4, E3, E4, G3, I4, I5, I6, J3, J4, J6, J7, K1, K3 (these are taught and mastery-checked in the course but have no field misconception instance strong enough to make a defensible distractor set; candidates for v1.1 once the catalogue grows).

## 2. Item bank

Format: stem; options (key marked ✔); for each distractor the catalogue class and instance URL(s); source for the key; difficulty with reason.

---

### CI-01 — Which Molecule type is `Script`?

**KCs:** H1, H2. **Class:** 1.

A developer defines a Molecule schema for a script reference with the fields `code_hash: Byte32`, `hash_type: byte`, `args: Bytes` and must pick the container type. Which declaration is the one `blockchain.mol` uses, and why?

- A. ✔ `table Script { … }` — `Bytes` is a variable-length vector, so the container must be dynamic and carry a header of offsets.
- B. `struct Script { … }` — every CKB layout is fixed-size, so `struct` is the default container.
  *Class 1, lumos#539: a `byteVecOf` string codec placed inside a `struct` ("not assignable to type FixedBytesCodec").* https://github.com/ckb-js/lumos/issues/539
- C. `union Script { … }` — `hash_type` selects which variant of the script is encoded.
  *Class 1, ccc#126: union dispatch confused with a plain record ("no matching molecule").* https://github.com/ckb-devrel/ccc/issues/126
- D. A plain byte vector with the three fields concatenated; readers split it by known offsets.
  *Class 1, Talk 8316: a team hand-parsed a Molecule table by byte offset instead of using the schema.* https://talk.nervos.org/t/what-information-is-contained-in-the-witness-of-a-cellbase-cell/8316

**Key source:** `ckb/util/gen-types/schemas/blockchain.mol:30-34` (`table Script`), `:19` (`vector Bytes <byte>`); RFC 8 L17-41 (fixed vs dynamic types), L154-179 (`table` layout).
**Difficulty: easy** — the fixed/dynamic split is the first Molecule rule taught and the schema is public.

---

### CI-02 — Reading an sUDT amount from 24 bytes of cell data

**KCs:** H1, J1. **Class:** 1.

An sUDT cell's `data` field is 24 bytes long:

```
e8 03 00 00 00 00 00 00 00 00 00 00 00 00 00 00  01 02 03 04 05 06 07 08
```

What is the token amount, and what should a correct reader do with the trailing 8 bytes?

- A. The reader must reject the cell: an sUDT cell's data is exactly 16 bytes, so 24 bytes is malformed.
  *Class 1, lumos#548: `prepareSigningEntries` "just unpacks the whole cell.data" and failed on sUDT cells with extra data.* https://github.com/ckb-js/lumos/issues/548
- B. ✔ 1000 — the amount is the little-endian u128 in bytes 0..16; bytes 16..24 are extra data the sUDT rule permits and the reader ignores.
- C. 1000 — the amount is the little-endian u64 in bytes 0..8; bytes 8..24 are extra data.
  *Class 1, ckb-sdk-rust#105: `add_output(.., sudt_amount: u64)` "should be a 128-bit unsigned integer".* https://github.com/nervosnetwork/ckb-sdk-rust/issues/105
- D. 0xe803… — the hex string read from the RPC is the amount as big-endian, as with every JSON-RPC number.
  *Class 1, ccc#316: JSON-RPC hex numbers (big-endian, minimal) confused with cell/Molecule bytes (little-endian).* https://github.com/ckb-devrel/ccc/issues/316

**Key source:** RFC 25 L15-37, Rule 1 ("first 16 bytes of cell data … little endian, 128-bit unsigned integer"; "the SUDT amount must still be located at the initial 16 bytes" in composable cases). `0x03e8` = 1000.
**Difficulty: easy** — one rule, one number; the distractors are the three most common wrong widths.

---

### CI-03 — A decoder returned a value from bytes with a bad offset

**KCs:** H1, I2, C5. **Class:** 1.

A front-end Molecule library decodes a two-field `table` from these bytes and returns `{ a: undefined, b: 0 }` without throwing: total size 12, first offset 12, second offset 8 (the second offset is *smaller* than the first). The same bytes are placed in a cell's `args` and an on-chain Rust script (ckb-std, generated `from_slice` reader) parses them. What happens when the transaction is verified?

- A. The script sees the same `{a: absent, b: 0}` view; Molecule is lenient about offsets as long as they lie inside the total size.
  *Class 1, ccc#569: decoders that "accept invalid offsets" and return a value were taken as proof the bytes were valid.* https://github.com/ckb-devrel/ccc/issues/569
- B. The node rejects the transaction before any script runs, because `args` must be valid Molecule for the declared schema.
  *Class 5/6, Talk 10423: the belief that the node inspects script-level data before resolution/scripts ("The script had not rejected the witness").* https://talk.nervos.org/t/where-is-the-abi-also-why-is-my-cell-dead/10423
- C. ✔ The reader's verification fails (offsets must be non-decreasing and inside the total size), the script returns a non-zero exit code, and the node reports `ValidationFailure` for that script group.
- D. Decoding in "compatible" mode accepts the bytes, so the script proceeds with `b = 0`.
  *Class 1, ccc#199: `from_compatible_slice` understood as a general tolerance mode rather than "tolerate extra trailing fields".* https://github.com/ckb-devrel/ccc/issues/199

**Key source:** RFC 8 L154-179 (`table` = full size + offsets; offsets index items in order); docs.nervos.org common-script-error-code `MOL2_ERR_OFFSET`, `CKB_INVALID_DATA` (catalogue "Node error strings"); `ckb/script/src/verify.rs:258-262` (non-zero exit → failure) and `ckb/script/src/error.rs:135-151` (`validation_failure`). The node itself never parses `args` or cell data (`ckb/verification/src/transaction_verifier.rs:94-102`, `:230-241`): only the script does.
**Difficulty: hard** — requires knowing both that off-chain decoders can be lax and that the node does not validate application bytes; two layers must be held at once.

---

### CI-04 — The same capacity in JSON-RPC and in a cell

**KCs:** H1, B1. **Class:** 1.

An output's capacity is 1 CKB (100,000,000 shannons, `0x5f5e100`). A wallet serialises the transaction and calls `send_transaction`. Which JSON value of `capacity` does the node accept, and how does that relate to the bytes inside the cell?

- A. `"0x0000000005f5e100"` — numbers are padded to 8 bytes so the JSON matches the Molecule `Uint64` width.
  *Class 1, ccc#316: padded hex rejected with "Invalid Uint64 0x00: with redundant leading zeros".* https://github.com/ckb-devrel/ccc/issues/316
- B. ✔ `"0x5f5e100"` — JSON-RPC integers are minimal big-endian hex; inside the serialised cell the same value is 8 little-endian bytes `00 e1 f5 05 00 00 00 00`. The two encodings are never interchangeable.
- C. `"0x00e1f50500000000"` — JSON carries the exact Molecule bytes of the `Uint64` field as hex.
  *Class 1, ccc#316 (same thread: emitting the byte layout where the RPC expects a number).* https://github.com/ckb-devrel/ccc/issues/316
- D. `"0x5f5e100"` in JSON and the same big-endian bytes `05 f5 e1 00` in the cell, because Molecule integers are big-endian too.
  *Class 1, ckb-std#85 / Talk 4783: numbers in cells read with the wrong width or endianness ("data 位数不对，没有补0").* https://github.com/nervosnetwork/ckb-std/issues/85 · https://talk.nervos.org/t/dao-withdraw-phase-1-error-code/4783

**Key source:** RFC 8 L17-41 (all Molecule integers little-endian); `blockchain.mol:47` (`capacity: Uint64`); catalogue node-error string "Invalid Uint64 0x00: with redundant leading zeros" (ccc#316, node JSON-RPC parser); `ckb/util/occupied-capacity/core/src/units.rs:75` (`BYTE_SHANNONS = 100_000_000`).
**Difficulty: medium** — the padding rule is rarely stated explicitly; many learners have only ever seen SDK output.

---

### CI-05 — "The balance is sufficient but the transfer fails"

**KCs:** B2. **Class:** 2.

Alice has one live cell of 6000 CKB under the secp256k1-blake160 lock (20-byte args). She builds a transaction sending 34.2454 CKB to Bob's secp256k1-blake160 address, with correct change and a 0.001 CKB fee, and the node answers `Transaction(InsufficientCellCapacity)`. Why?

- A. ✔ Bob's output occupies 61 bytes (8 capacity + 32 code_hash + 1 hash_type + 20 args) and so needs at least 61 CKB; 34.2454 CKB cannot store its own cell.
- B. The input total is less than outputs plus fee; the SDK is miscounting the 6000 CKB cell.
  *Class 2, ckb-sdk-js#364 / lumos#162: "the balance is sufficient" / "from" read as an account balance.* https://github.com/nervosnetwork/ckb-sdk-js/issues/364 · https://github.com/ckb-js/lumos/issues/162
- C. The fee is below the node's minimum fee rate; the error names the output that cannot pay it.
  *Class 3, ckb#1438: fee understood as a fixed amount the node demands per transaction.* https://github.com/nervosnetwork/ckb/issues/1438
- D. The secp256k1 dep group is missing, so the output's lock cannot be checked.
  *Class 5, ckb#4788: dep errors assumed whenever a transfer fails.* https://github.com/nervosnetwork/ckb/issues/4788

**Key source:** `ckb/util/gen-types/src/extension/capacity.rs:14-16` (`Script::occupied_capacity` = args + 32 + 1), `:29-41` (`CellOutput::occupied_capacity` = 8 + data + lock + type), `:47-50` (`is_lack_of_capacity` = occupied > capacity); `ckb/verification/src/transaction_verifier.rs:544-560` (`InsufficientCellCapacity`); RFC 22 L91-99.
**Difficulty: easy** — the single most-reported CKB error; the key is the first thing any builder learns, but the belief in B is the first thing they bring.

---

### CI-06 — Minimum capacity for a data-carrying cell

**KCs:** B2, H3. **Class:** 2.

A cell has a secp256k1-blake160 lock (20-byte args), no type script and 256 bytes of data. The builder sets its capacity to 256 CKB and the node rejects it: `InsufficientCellCapacity(Outputs[0]): expected occupied capacity (…) <= capacity (…)`. What is the smallest capacity that passes?

- A. 256 CKB — one CKByte per byte of data, and the capacity was already non-zero so the check should have been skipped.
  *Class 2, ccc#364: 256 CKB for 256 bytes; believed non-zero capacity skipped the check.* https://github.com/ckb-devrel/ccc/issues/364
- B. 264 CKB — 8 bytes for the capacity field plus 256 bytes of data; the lock is a reference and takes no space.
  *Class 2, Talk 1602: early answers counting only "mandatory fields" (~10 CKB) and omitting the lock's bytes.* https://talk.nervos.org/t/topic/1602
- C. 61 CKB — the fixed minimum for any cell; data is paid for separately by the fee.
  *Class 2, Talk 3770 / Talk 5668: "61 CKB" treated as a universal minimum rather than one case of occupied ≤ capacity.* https://talk.nervos.org/t/insufficientcellcapacity/3770 · https://talk.nervos.org/t/how-many-ckb-bytes-needed/5668
- D. ✔ 317 CKB — 8 (capacity) + 32 + 1 + 20 (lock) + 256 (data); equality is allowed, so exactly 317 CKB passes.

**Key source:** `ckb/util/gen-types/src/extension/capacity.rs:29-50`; KC map "Tutorial claims" row 1; RFC 22 L91-99.
**Difficulty: medium** — arithmetic is simple, but the learner must know the lock's 33 fixed bytes count and that there is no universal 61.

---

### CI-07 — "Why do I get a CKB error when transferring UDT?"

**KCs:** B2, J1. **Class:** 2.

Carol holds one sUDT cell with 3 tokens (cell capacity 142 CKB, sUDT type, secp256k1 lock) and one plain 100 CKB cell. She sends 0.5 tokens to Dave via a transaction that creates Dave's new UDT cell, and the SDK fails with "not enough ckb". What is going on?

- A. Nothing about CKB should be checked: a UDT transfer only moves the `amount` field, and the SDK has a bug.
  *Class 2, ccc#214: "Why got an error related to CKB when transfer UDT?"* https://github.com/ckb-devrel/ccc/issues/214
- B. The sUDT type script rejects partial transfers unless the whole balance moves, so the SDK refuses to build it.
  *Class 8, offckb#517: a tool-level misreading of RFC 25's sum rule (refusing to destroy a full balance; the mirror image here).* https://github.com/ckb-devrel/offckb/issues/517
- C. The 2.5 remaining tokens can be folded into the fee, as CKB change is; the SDK's threshold is set too high.
  *Class 3, Talk 3893 / ckb-sdk-js#402: change treated as an amount that can always be dropped into the fee.* https://talk.nervos.org/t/ckb-sdk-js-2/3893 · https://github.com/nervosnetwork/ckb-sdk-js/issues/402
- D. ✔ The 2.5-token change must live in a new sUDT cell, which itself occupies 8 + 16 (data) + 65 (type: 32 + 1 + 32 args) + 53 (lock) = 142 bytes, so ~142 CKB more capacity is needed than the 100 CKB cell plus the UDT cell's own 142 can supply alongside Dave's new cell.

**Key source:** `ckb/util/gen-types/src/extension/capacity.rs:29-41` (type script args count: 32 + 1 + 32 bytes for sUDT's owner-lock-hash args); RFC 25 L15-37 (Rules 1–2: 16-byte amount, 32-byte owner lock hash in args), L47-77 (Rule 4: Σin ≥ Σout, change is a new cell).
**Difficulty: medium** — requires composing the capacity rule with the UDT cell shape; the 142 figure is in the catalogue (class 2 #8, #10).

---

### CI-08 — Sending 62 CKB from a 65 CKB wallet

**KCs:** B2, B3, B4. **Class:** 3.

Eve's only cell holds 65 CKB (secp256k1-blake160 lock). She wants to send 62 CKB to Frank (same lock type). Which of these transactions does a default-configured node accept?

- A. Input 65 CKB → outputs [Frank 62 CKB, Eve change 3 CKB]; fee 0.
  *Class 2, ckb-sdk-js#588 / #390: change assumed to be "whatever is left".* https://github.com/nervosnetwork/ckb-sdk-js/issues/588 · https://github.com/nervosnetwork/ckb-sdk-js/issues/390
- B. Input 65 CKB → outputs [Frank 65 CKB]; fee 0, because a transaction with no change needs no fee.
  *Class 3, ckb#2218: fee treated as optional when no estimate is available.* https://github.com/nervosnetwork/ckb/issues/2218
- C. Input 65 CKB → outputs [Frank 62 CKB, Eve change 2.999 CKB]; fee 0.001 CKB.
  *Class 3, lumos#340: `outputs[1].capacity = collected - needed` with a hard-coded fee; mainnet rejected it.* https://github.com/ckb-js/lumos/issues/340
- D. ✔ Input 65 CKB → outputs [Frank 62 CKB]; the remaining 3 CKB is the fee.

**Key source:** A and C fail at `InsufficientCellCapacity` (change < 61 bytes occupied; `capacity.rs:47-50`); D is consensus-valid (Σin = Σout, `transaction_verifier.rs:526-542`) but the tx-pool rejects it with `PoolRejectedTransactionByMinFeeRate` (-1104) because the default `min_fee_rate` is 1000 shannons/KB (`ckb/util/app-config/src/legacy/tx_pool.rs:10`; catalogue node-error list). B passes: Σin ≥ Σout with the 3 CKB difference as fee (RFC 22 L65-77; catalogue class 2 #4: "or it must send its full balance").
**Difficulty: medium** — the learner must apply three rules (occupied capacity, conservation, pool fee policy) to four concrete layouts.

---

### CI-09 — `PoolRejectedMalformedTransaction: Malformed Overflow transaction`

**KCs:** B3. **Class:** 3.

A builder reuses an input's `cellOutput` object as the template for a larger output, mutates its `capacity`, and the node answers `PoolRejectedMalformedTransaction: Malformed Overflow transaction`. What does the node mean?

- A. A `Uint64` field exceeded 8 bytes in the JSON encoding.
  *Class 1, ccc#316: JSON number width errors assumed behind any "overflow".* https://github.com/ckb-devrel/ccc/issues/316
- B. ✔ Σ outputs.capacity > Σ inputs.capacity: the mutation raised the input's recorded capacity too, so the transaction creates value; conservation fails (`OutputsSumOverflow`).
- C. A witness exceeded the 32 KB limit, which the VM reports as an out-of-bound memory write.
  *Class 7, ckb#1082: witness-size failures (`VMError(OutOfBound)`) conflated with other overflows.* https://github.com/nervosnetwork/ckb/issues/1082
- D. The transaction's cycles overflowed the per-block cycle budget.
  *Class 12, ckb#2037: cycle limits assumed behind unrelated rejections.* https://github.com/nervosnetwork/ckb/issues/2037

**Key source:** `ckb/verification/src/transaction_verifier.rs:526-542` (`CapacityVerifier::verify` → `OutputsSumOverflow { inputs_sum, outputs_sum }`); RFC 22 L65-77; catalogue class 3 #9 (ccc#570: "inputs and outputs are distinct values; outputs > inputs is an overflow, not a fee").
**Difficulty: easy** — once "fee = inputs − outputs" is held, the message reads itself.

---

### CI-10 — Minimum fee on an empty devnet

**KCs:** B4. **Class:** 3.

On a freshly started devnet, `get_fee_rate_statistics` returns `null`. A transaction serialises to 597 bytes. The node runs the default tx-pool configuration. What is the smallest fee the pool accepts?

- A. 0 shannons — with no fee history the node cannot enforce a rate, so any fee is accepted.
  *Class 3, ccc#269: `completeFeeBy` crashed on `null` statistics; the surrounding assumption was that the statistic *is* the rule.* https://github.com/ckb-devrel/ccc/issues/269
- B. 597 shannons — 1000 shannons/KB × 597 bytes / 1000.
  *Class 3, lumos#705: fee computed from the serialised size without the 4-byte in-block overhead that the pool uses.* https://github.com/ckb-js/lumos/issues/705
- C. ✔ 601 shannons — the pool measures the transaction's size *in a block* (serialised size + 4 bytes) and requires fee / size ≥ 1000 shannons per 1000 bytes, i.e. 601 × 1000 / 601 = 1000.
- D. 100,000 shannons — the standard fixed fee that wallets add.
  *Class 3, lumos#340: `neededCapacity = amount + 100000` hard-coded.* https://github.com/ckb-js/lumos/issues/340

**Key source:** `ckb/util/app-config/src/legacy/tx_pool.rs:10` (`DEFAULT_MIN_FEE_RATE = 1000`); catalogue node-error list, `PoolRejectedTransactionByMinFeeRate` computed over `tx_serialization_size_in_block_in_bytes`; catalogue class 3 #5 (jjy: "a 597-byte 2-in-2-out tx needs 601 shannons") and #1 (`(tx_size + 4) * feeRate / 1000`). RFC 14 L21-23: this is pool policy, not consensus.
**Difficulty: hard** — hinges on the 4-byte in-block framing, which most tutorials omit; expected p near 0.3 post-instruction.

---

### CI-11 — `VM Internal Error: MemWriteOnExecutablePage`

**KCs:** I1, K2. **Class:** 4.

A Rust lock script built with ckb-std 1.1 is deployed with `hash_type: data2` on a CKB2023 network. Every transaction that runs it fails with `Script: VM Internal Error: MemWriteOnExecutablePage`; the same ELF passed on an older devnet. The ELF's `.rodata` segment has the `W` flag set. What is the cause?

- A. ✔ VM v2 enforces W^X on loaded segments: a page mapped executable may not be written, and a segment flagged both writable and executable is rejected; the ELF must be linked so that `.rodata`/`.text` are not writable.
- B. The script tried to modify a cell's data; cells are read-only inside the VM.
  *Class 6, Talk 10423: "A CKB script is not the state" — learners expecting scripts to mutate state misread VM memory errors as state-write errors.* https://talk.nervos.org/t/where-is-the-abi-also-why-is-my-cell-dead/10423
- C. The script exceeded its cycle budget; a release build would fit.
  *Class 12, lumos#579 / ckb-std#77: debug/release build differences blamed for VM errors.* https://github.com/ckb-js/lumos/issues/579 · https://github.com/nervosnetwork/ckb-std/issues/77
- D. ckb-std 1.1 scripts must be referenced with `hash_type: type`; `data2` runs them on the wrong VM.
  *Class 9, ckb-sdk-js#443: `hash_type` treated as a compatibility switch rather than lookup + VM version.* https://github.com/nervosnetwork/ckb-sdk-js/issues/443

**Key source:** RFC 3 L47-74 (W^X memory); RFC 49 (VM v2); `ckb/util/gen-types/src/core.rs:18-32` (`data2` → v2); catalogue class 4 #1 (ckb-std#150: `.rodata` carried a W flag) and #2.
**Difficulty: medium** — the error string is explicit, but the learner must know that W^X is a VM property, not a toolchain bug.

---

### CI-12 — `load_cell_data` returns `LengthNotEnough`

**KCs:** I2. **Class:** 4.

A type script calls the raw syscall `ckb_load_cell_data(buf, &len, 0, 0, CKB_SOURCE_GROUP_INPUT)` with a 32 KB buffer on a cell whose data is 200 KB. The syscall returns `CKB_LENGTH_NOT_ENOUGH` (3) and `len` now reads 204,800. What should the script do?

- A. Fail the script: a non-zero syscall code means the cell data is invalid and the transaction must not pass.
  *Class 4, ckb-std#100: after moving to raw syscalls, contracts "stopped validating completely" because the partial-loading code was treated as an error.* https://github.com/nervosnetwork/ckb-std/issues/100
- B. Treat the data as malformed Molecule and return `CKB_INVALID_DATA`.
  *Class 1, ccc#569: length/offset problems conflated with serialisation validity.* https://github.com/ckb-devrel/ccc/issues/569
- C. Add the cell to `cell_deps` as well; `LengthNotEnough` means the data cell is not resolvable from a group source.
  *Class 5, ckb-std#47: `ItemMissing`/missing-dep errors assumed behind any load failure.* https://github.com/nervosnetwork/ckb-std/issues/47
- D. ✔ Keep the 32 KB already copied; `len` holds the full remaining size (204,800), so loop with increasing `offset` (or probe with `len = 0` first) until the whole 200 KB has been processed.

**Key source:** RFC 9 L19-38 (partial loading: on return `*len` is the full remaining size, data written = min(buffer, remaining)); `ckb/script/src/syscalls/mod.rs:61-74` (`SLICE_OUT_OF_BOUND = 3` = length not enough); `ckb-std/src/error.rs:3-47` (`SysError::LengthNotEnough(usize)`); catalogue class 4 #6, #7.
**Difficulty: medium** — the protocol is documented but counter-intuitive to anyone used to "non-zero = error".

---

### CI-13 — Which input does group index 0 name?

**KCs:** C4, I3, E5. **Class:** 4.

A transaction has four inputs. Inputs 1 and 3 carry the *same* lock script (same code_hash, hash_type and args); inputs 0 and 2 carry different locks. The lock script executes `load_input(0, Source::GroupInput)` and `load_witness(0, Source::GroupInput)`. What does it get?

- A. Transaction input 0 and `witnesses[0]`: group index 0 is the start of the transaction.
  *Class 7, Talk 10386: "mentally equated 'group index 0' with transaction-global witnesses[0]".* https://talk.nervos.org/t/cellscript-amm-builder-integration-log-from-bootstrap-friction-to-devnet-transactions/10386
- B. ✔ Transaction input 1 and `witnesses[1]`: the script runs once for the group {1, 3}; group sources are virtual arrays over the group's own indices, and the syscall maps group index 0 → transaction index 1.
- C. `IndexOutOfBound`: group sources accept only absolute indices, so the script must scan `Source::Input` and find its own index.
  *Class 4, ckb-std#56: loaded via `GroupInput` then "searched the whole tx to recover the absolute index".* https://github.com/nervosnetwork/ckb-std/issues/56
- D. The script runs twice, once per cell; in each run group index 0 is "the current input", so the first run sees input 1 and the second sees input 3.
  *Class 7, ckb-sdk-js#397: one signature pushed per input/key, implying one execution per input rather than per group.* https://github.com/nervosnetwork/ckb-sdk-js/issues/397

**Key source:** `ckb/script/src/types.rs:642-652` (lock groups keyed by lock hash from inputs), `:128-139` (`ScriptGroup { input_indices, … }`); `ckb/script/src/syscalls/load_cell.rs:47-82` and `load_witness.rs:32-44` (`group_inputs().get(index)` → actual index); RFC 22 L167-204; RFC 9 L494-525.
**Difficulty: medium** — the "once per group, virtual index" rule is stated in RFC 22 but almost every first script gets it wrong.

---

### CI-14 — `TransactionFailedToResolve: Resolve failed Unknown(OutPoint(…))`

**KCs:** A2, D2, F1. **Class:** 5.

A transfer to a JoyID-locked address fails with `Client request error TransactionFailedToResolve: Resolve failed` and the detail `Unknown(OutPoint(0x…, 0))`. The developer has verified the signature locally and it is correct. What has happened?

- A. ✔ The node could not find that out point (an input or a `cell_deps` entry) in its live-cell set, so it stopped *before running any script*; the hard-coded JoyID dep out points are stale or belong to another network.
- B. The signature is still wrong; `Unknown` is how the JoyID lock reports a failed verification.
  *Class 5, Talk 8609: "I have checked and all signatures are correct" — the fix was deps, not signatures.* https://talk.nervos.org/t/issues-with-transaction-signing-for-multisig-addresses/8609
- C. The referenced cell has been spent by a previous attempt; re-sign with a fresh nonce and resend.
  *Class 6, ccc#378: a rejected/pending transaction treated as having changed chain state.* https://github.com/ckb-devrel/ccc/issues/378
- D. The dep was added as `dep_type: code` but JoyID requires `dep_group`; swapping the type fixes it.
  *Class 5, ckb#4788: naive dep-type switching (`ScriptNotFound` / `InvalidDepGroup`).* https://github.com/nervosnetwork/ckb/issues/4788

**Key source:** `ckb/util/types/src/core/cell.rs:683-746` (`resolve_transaction`: `CellStatus::Unknown` → `OutPointError::Unknown`), `ckb/util/types/src/core/error.rs:12-38` (`Dead`, `Unknown`); `ckb/verification/src/transaction_verifier.rs:230-241` (scripts run only in the contextual stage, after resolution); catalogue RPC error -301; catalogue class 5 #1, #3 ("`Client.getCellDeps` resolves by type ID, so configured outpoints are a starting point only").
**Difficulty: easy** — the most common dep error; separates "scripts verify" from "resolution precedes scripts".

---

### CI-15 — Two dep cells match the same type hash

**KCs:** F2. **Class:** 5.

A lock script is referenced with `hash_type: type` and `code_hash = T`. The transaction's `cell_deps` resolve (after dep-group expansion) to two live cells whose type-script hash is `T`; the cells hold *different* data because the type script is an ordinary script that does not enforce uniqueness. What does the node do?

- A. ✔ Fails with `MultipleMatches`: since RFC 29, several type-hash matches are accepted only when all matched cells have identical data; differing data is rejected.
- B. Fails with `ScriptNotFound`: a type-hash lookup must be unique to count as found.
  *Class 5, ckb#4788: `ScriptNotFound` encountered when switching deps and read as a general "ambiguous dep" error.* https://github.com/nervosnetwork/ckb/issues/4788
- C. Runs the first match in `cell_deps` order; later matches are ignored.
  *Class 5, ccc#531: "I had verified the value and not the path" — dep lists treated as ordered configuration.* https://github.com/ckb-devrel/ccc/issues/531
- D. Accepts the transaction and runs both candidates; the lock passes if either exits 0.
  *Class 5, ckb#4788 (same thread: adding both old and new multisig code cells "just in case").* https://github.com/nervosnetwork/ckb/issues/4788

**Key source:** RFC 29 L46-50 ("multiple matches are allowed if all the matched cells have the same data, otherwise … verification fails"); `ckb/script/src/types.rs:754-787` (`Binaries::Multiple → MultipleMatches`, `ScriptNotFound`); `ckb/script/src/error.rs:12-43`; KC map "Tutorial claims" row 6.
**Difficulty: hard** — needs the post-CKB2021 rule, not the older "any duplicate fails" rule many tutorials still state.

---

### CI-16 — `ValidationFailure: see error code -52`

**KCs:** C5, F5. **Class:** 5.

A 9-of-15 multisig transaction is rejected with `Script: ValidationFailure: see error code -52 on page https://nervosnetwork.github.io/ckb-script-error-codes/…`. The developer searches the `ckb` node source for `-52` and finds nothing. Where does -52 come from, and what does it tell them?

- A. It is a node consensus error listed in `rpc/README.md`; -52 is the RPC code for a dep-group failure.
  *Class 5, Talk 8609: searched node source for -52 ("could not find -52 in node source").* https://talk.nervos.org/t/issues-with-transaction-signing-for-multisig-addresses/8609
- B. ✔ It is the multisig *script's* own exit code (threshold not met), passed through unchanged by the node; the error-code page is the script author's. In the reported case the cause was the cell deps (the buggy genesis multisig was still being resolved), not the signatures.
- C. It is a Molecule decode error (`MOL2_ERR_*`) from parsing the witness.
  *Class 1, ccc#569 / Talk 4783: Molecule errors assumed behind any numeric script code.* https://github.com/ckb-devrel/ccc/issues/569 · https://talk.nervos.org/t/dao-withdraw-phase-1-error-code/4783
- D. It means the witness used a signature format from a newer SDK than the node supports.
  *Class 7, ckb-sdk-js#383: "The signature has changed in v0.24" — version drift blamed for every negative code.* https://github.com/nervosnetwork/ckb-sdk-js/issues/383

**Key source:** `ckb/script/src/verify.rs:258-262` (exit code ≠ 0 → failure), `ckb/script/src/error.rs:12-43` (`ValidationFailure { source, exit_code }` with the error-code page URL); `ckb-system-scripts/c/secp256k1_blake160_multisig_all.c` (multisig codes; catalogue node-error list: -52 threshold not met); catalogue class 5 #4 (ckb#4788: fix was including both the dep group and the new code cell).
**Difficulty: medium** — learners must separate the three error layers (RPC, node verifier, script exit code).

---

### CI-17 — Two quick sends from the same wallet

**KCs:** A1, A2. **Class:** 6.

A wallet sends transaction T1 spending cell X. Two seconds later, before T1 is committed, the wallet builds T2; its collector picks cell X again. The node answers with a rejection. What is the correct understanding of the situation?

- A. The node remembers that X was already used by this wallet, so T2 is deduplicated and will not be needed; T1 covers both.
  *Class 6, ckb-sdk-js#475: "the same transaction should not be made because the previous cell was used".* https://github.com/nervosnetwork/ckb-sdk-js/issues/475
- B. ✔ The node tracks live cells, not the wallet's intentions; X is pending-spent in the pool, so T2 conflicts (`Dead`/duplicate/RBF rejection). The wallet must track its own pending inputs (or new change outputs) off-chain until T1 is committed.
- C. T1's rejection or acceptance has already changed on-chain state, so T2 must be rebuilt from the new cell set returned by the pool.
  *Class 6, ccc#378: the client cache "may hide inputs that can still be spent and return outputs that do not exist" after a rejection.* https://github.com/ckb-devrel/ccc/issues/378
- D. Add a nonce to T2 so the node can order it after T1 from the same account.
  *Class 6, Talk 5042: account/nonce model expected ("call a method and pass values").* https://talk.nervos.org/t/topic/5042

**Key source:** `ckb/util/types/src/core/cell.rs:683-746` (`resolve_transaction`: `seen_inputs`, second use → `Dead`); RFC 22 L45-62 (`OutPoint` identifies outputs; no accounts); catalogue class 6 #3 (Keith-CY: `sendTransaction` "is not aware of the status of cells"; "create a database to track cells you've used"); catalogue RPC errors -1107/-1111.
**Difficulty: easy** — the UTXO lesson; diagnostic for account-model carry-over.

---

### CI-18 — "Where is the ABI?"

**KCs:** A3, C3, J1. **Class:** 6.

A developer coming from Ethereum wants to "call `transfer(to, amount)` on the sUDT contract". What does a correct sUDT transfer on CKB actually consist of?

- A. A call to the sUDT type script's `transfer` entry point with an ABI-encoded argument list; the script updates balances.
  *Class 6, Talk 10423 / Talk 5042: expected "a contract with an ABI to call".* https://talk.nervos.org/t/where-is-the-abi-also-why-is-my-cell-dead/10423 · https://talk.nervos.org/t/topic/5042
- B. A transfer of CKB to the sUDT script's address with the token amount in the memo; the script credits the recipient.
  *Class 6, ckb#1438 / Talk 2615: outputs identified by an "address" and a balance to debit.* https://github.com/nervosnetwork/ckb/issues/1438 · https://talk.nervos.org/t/tx-output-args-code-hash-address/2615
- C. ✔ A transaction whose inputs consume one or more live cells carrying the sUDT type script, and whose outputs create new cells with the same type script, the recipient's lock and a 16-byte amount; the type script only *verifies* Σ in ≥ Σ out, it does not move anything.
- D. Running `offckb create --script sudt-script`, which generates and deploys the transfer logic.
  *Class 6, offckb#205: "sudt-script is just a name".* https://github.com/ckb-devrel/offckb/issues/205

**Key source:** RFC 22 L51, L83-89 (transaction = destroy inputs, create outputs), L206-228 (type scripts verify); `ckb/script/src/types.rs:653-666` (type groups over inputs and outputs); RFC 25 L47-77 (Rule 4).
**Difficulty: easy** — foundational; a wrong answer here predicts failure on most later items.

---

### CI-19 — How many signatures, and where?

**KCs:** C4, E1, E2. **Class:** 7.

A transaction has three inputs: inputs 0 and 2 are locked by secp256k1-blake160 with Alice's 20-byte args; input 1 by secp256k1-blake160 with Bob's args. There are no extra witnesses. What does a valid `witnesses` list look like?

- A. Three witnesses, each a `WitnessArgs` whose `lock` holds the signature of that input's key (Alice, Bob, Alice).
  *Class 7, ckb-sdk-js#397: "I push each witness from different keys into witnesses" → -31.* https://github.com/nervosnetwork/ckb-sdk-js/issues/397
- B. One witness at index 0 containing both signatures concatenated; a transaction has one signature block.
  *Class 7, Talk 10386: "group index 0" equated with transaction-global `witnesses[0]`.* https://talk.nervos.org/t/cellscript-amm-builder-integration-log-from-bootstrap-friction-to-devnet-transactions/10386
- C. ✔ Three witnesses: `witnesses[0]` is `WitnessArgs{lock: Alice's 65-byte signature}` covering witnesses 0 and 2 (her group), `witnesses[1]` is `WitnessArgs{lock: Bob's signature}`, and `witnesses[2]` carries no signature (it may be `0x` or an empty `WitnessArgs`) but is still hashed into Alice's message.
- D. Three raw 65-byte signatures (no `WitnessArgs` wrapper), one per input, since the witness *is* the signature.
  *Class 7, Talk 1883 / Talk 8316: witnesses treated as bare signature bytes.* https://talk.nervos.org/t/topic/1883 · https://talk.nervos.org/t/what-information-is-contained-in-the-witness-of-a-cellbase-cell/8316

**Key source:** `ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:112-136` (first witness of `CKB_SOURCE_GROUP_INPUT`, `lock` must be 65 bytes), `:139-191` (tx hash ‖ zeroed first witness ‖ remaining group witnesses, each length-prefixed); `ckb/script/src/types.rs:642-652` (groups by lock hash, so different args = different groups); `blockchain.mol:114-118` (`WitnessArgs`); KC map "Tutorial claims" rows 13–15.
**Difficulty: medium** — grouping plus the "first witness of the group" rule plus the wrapper, in one layout.

---

### CI-20 — Signing when an anyone-can-pay cell is input 0

**KCs:** E2, E5, J2. **Class:** 7.

Grace deposits CKB into Heidi's anyone-can-pay (ACP) cell. The transaction's input 0 is Heidi's ACP cell (unlocked without a signature), input 1 is Grace's secp256k1-blake160 cell. Grace's SDK builds the sighash message starting from `witnesses[0]` and the node rejects with `ValidationFailure(-31)`. CKB Studio signs the same raw transaction and it passes. Why?

- A. -31 means Grace used the wrong private key; the SDK derived a different pubkey hash than her args.
  *Class 7, ckb#2306: -31 read only as "wrong key", though it is "recovered pubkey hash ≠ args" for any message mismatch.* https://github.com/nervosnetwork/ckb/issues/2306
- B. Heidi's ACP cell also needs her signature in `witnesses[0]`; ACP cells behave like normal secp cells.
  *Class 14, Talk 6121: ACP owner semantics confused with ordinary secp cells.* https://talk.nervos.org/t/acp-lock-check-onwer-mode/6121
- C. ✔ Grace's lock group is {input 1}; its message is blake2b(tx_hash ‖ len ‖ `witnesses[1]` with `lock` zeroed ‖ witnesses at index ≥ 2). `witnesses[0]` belongs to the ACP group and is not part of her message, so hashing it yields a different digest and the recovered pubkey hash no longer matches her args.
- D. The witness format changed between node versions; the SDK is emitting the old layout.
  *Class 7, ckb-sdk-js#383: version drift blamed for a message-construction error.* https://github.com/nervosnetwork/ckb-sdk-js/issues/383

**Key source:** `ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:112-136` (`ckb_load_witness(…, 0, CKB_SOURCE_GROUP_INPUT)` = first witness *of the group*), `:139-191`, `:198-216` (only witnesses beyond `inputs.len()` are added from `CKB_SOURCE_INPUT`), `:235-259` (recover → blake160 → compare; mismatch = -31); `ckb/script/src/syscalls/load_witness.rs:32-44`; RFC 26 L38-66 (ACP unlock without signature); catalogue class 7 #2 (ckb-sdk-js#443: "starts signing at index 1").
**Difficulty: hard** — requires the exact message definition and the group mapping together; the symptom (-31) points learners the wrong way.

---

### CI-21 — The witness of a Nervos DAO phase-2 input

**KCs:** E1, F6, J5. **Classes:** 7, 15.

Ivan withdraws from the DAO. Input 0 is his withdrawing cell (secp256k1-blake160 lock, DAO type). `header_deps` = [deposit block hash, withdrawing block hash]. What must `witnesses[0]` contain?

- A. A 65-byte signature followed by the 32-byte deposit block hash, so the DAO script can find the header.
  *Class 15, lumos#504: header identity confused (`getHeader(txHash)`) and header data placed in the witness by hand.* https://github.com/ckb-js/lumos/issues/504
- B. `WitnessArgs{ lock: signature }` only; the DAO script locates the deposit header by the input's own out point.
  *Class 5, ckb-std#47: hours lost to `ItemMissing` because header deps/indices were not supplied.* https://github.com/nervosnetwork/ckb-std/issues/47
- C. `WitnessArgs{ lock: signature, output_type: 0x00… }` — the header index belongs to the output side because the withdrawal creates the final output.
  *Class 7, Talk 10386: witness bytes wrapped in the wrong `WitnessArgs` field "by default".* https://talk.nervos.org/t/cellscript-amm-builder-integration-log-from-bootstrap-friction-to-devnet-transactions/10386
- D. ✔ `WitnessArgs{ lock: 65-byte signature, input_type: 0x0000000000000000 }` — `input_type` carries the u64 little-endian *index* (here 0) of the deposit header within `header_deps`; the DAO type script reads it, the lock script reads `lock`.

**Key source:** RFC 23 L65-88 (phase 2: both headers in `header_deps`; witness `input_type` at the input's index = u64 LE index of the deposit header), L75; `blockchain.mol:114-118` (`WitnessArgs { lock, input_type, output_type }`); RFC 22 L328-360 (header deps); `ckb/script/src/syscalls/load_header.rs:57-66`.
**Difficulty: hard** — three fields, two header deps, one index; every element has a plausible wrong home.

---

### CI-22 — "I redeployed but the old contract is still used"

**KCs:** C6, F2, F4. **Class:** 8.

A developer changes a script, redeploys it with a tool that writes the ELF into a new cell (no Type ID), and sees that dependents still execute the old code. Their `Script` references use `hash_type: data1`. What is the correct account of what happened?

- A. The tool should have replaced the old cell because a script is identified by its name/project.
  *Class 8, offckb#150: "a new contract was deployed instead of the existing one being upgraded".* https://github.com/ckb-devrel/offckb/issues/150
- B. ✔ A data-hash deploy creates a *new* code cell with a new data hash; existing `Script`s still name the old hash and the old cell is still live. In-place upgrade requires the code cell to carry a Type ID type script and dependents to reference it by `hash_type: type`; then spending that cell with new data updates what they run.
- C. Switching dependents to `hash_type: type` is enough: `type` means "upgradable", whoever deploys last wins.
  *Class 8, lumos#638: upgradability assumed to come from `hash_type` alone, not from the code cell's type + lock.* https://github.com/ckb-js/lumos/issues/638
- D. The old cell was consumed automatically because two live cells cannot hold the same script.
  *Class 6, offckb#205: deployment imagined as registering a named contract.* https://github.com/ckb-devrel/offckb/issues/205

**Key source:** RFC 22 L116-118 (data-hash vs type-hash locating), L271-279 (`#upgradable-script`), L281-326 (Type ID); `ckb/script/src/types.rs:754-787`; KC map "Tutorial claims" row 5 (upgradability depends on the code cell's lock); catalogue class 8 #3 (RetricSu: upgrade needs explicit `--type-id`).
**Difficulty: easy** — the content-addressing idea; a wrong answer indicates a "deploy = register" model.

---

### CI-23 — Computing Type ID args for a new code cell

**KCs:** C6, A4. **Class:** 8.

A deployment transaction creates one output (index 2) whose type script is the built-in Type ID (`code_hash` = `0x…545950455f4944`, `hash_type: type`). No input carries that type. What must the type script's `args` be for the node to accept the transaction?

- A. ✔ 32 bytes = ckbhash( Molecule bytes of `inputs[0]` ‖ `2` as u64 little-endian ): the first `CellInput` of the transaction concatenated with the index of the first output in this Type ID group, hashed with blake2b-256 and the `ckb-default-hash` personalisation.
- B. Any unique 32-byte value chosen by the deployer; the node only checks that it is not already in use.
  *Class 8, lumos#728: "Generate a unique Type ID" as if it were a free random identifier.* https://github.com/ckb-js/lumos/issues/728
- C. The 32-byte blake2b hash of the code being deployed, so the ID follows the content.
  *Class 8, offckb#150: identity = content hash carried over from data-hash deploys.* https://github.com/ckb-devrel/offckb/issues/150
- D. The 20-byte blake160 of the deployer's lock script, like an sUDT owner reference.
  *Class 8, offckb#456: a 32-byte identity hash truncated to 20 bytes.* https://github.com/ckb-devrel/offckb/issues/456

**Key source:** `ckb/script/src/type_id.rs:36-75` (args len 32; `ERROR_TOO_MANY_CELLS`; `blake2b.update(first_cell_input.as_slice()); blake2b.update(&first_output_index.to_le_bytes())`); `ckb/util/hash/src/lib.rs:32` (`CKB_HASH_PERSONALIZATION`); RFC 22 L281-326; `ckb/spec/src/consensus.rs:118` (`TYPE_ID_CODE_HASH`).
**Difficulty: medium** — formula recall with two specific operands; distractors each drop one.

---

### CI-24 — What goes in an sUDT type script's `args`?

**KCs:** J1. **Class:** 8.

A tool issues a new sUDT whose owner is Judy's secp256k1-blake160 lock. On a real node the issuance fails with the sUDT script's error -1. The tool had written Judy's 20-byte `lock_arg` into the type script's `args`. What should the `args` be?

- A. The 20-byte blake160 of Judy's public key (her `lock_arg`), as for the lock itself.
  *Class 8, offckb#456: "truncated the 32-byte issuer lock script hash to 20 bytes".* https://github.com/ckb-devrel/offckb/issues/456
- B. ✔ The 32-byte `ckbhash` of Judy's complete lock *script* (code_hash ‖ hash_type ‖ args, Molecule-serialised); the sUDT script compares it to the lock hashes of the transaction's inputs to decide owner mode.
- C. Judy's 33-byte compressed public key, so the sUDT script can verify her signature on mint.
  *Class 17, Talk 5919: key, `lock_arg` and hash confused with one another.* https://talk.nervos.org/t/developer-training-course-labs-questions/5919
- D. The 32-byte hash of the sUDT type script itself, to make each token unique.
  *Class 8, Talk 4931: lock args ↔ type args "cycle dependency" from embedding whole script hashes in each other.* https://talk.nervos.org/t/mint-sudt-via-contract/4931

**Key source:** RFC 25 L15-37 (Rule 2: "the first 32 bytes of the SUDT cells type script args must store the lock script hash of owner lock"), L79-102 (Rule 5: owner mode = an input whose lock hash equals the args); RFC 22 L383-403 (script hash = ckbhash(Molecule(Script))).
**Difficulty: medium** — the three hashes (pubkey hash, script hash, data hash) are routinely conflated.

---

### CI-25 — Which `hash_type` for a script that calls `spawn`?

**KCs:** F3, K2. **Class:** 9.

A script uses the `spawn` syscall (available only on CKB-VM v2) and is deployed as a plain code cell to be located by its *data hash*. What byte must `hash_type` hold, and what happens with the other values?

- A. `0x03` — the next value after `data1 = 2`.
  *Class 9, lumos#551: "the `data2` should be `0b00000100` instead of `0b00000011`".* https://github.com/ckb-js/lumos/issues/551
- B. `0x02` (`data1`) — the newest data-hash type; the VM version follows the chain's current fork automatically.
  *Class 9, lumos#563 / #498: tooling that modelled only `data`/`type`/`data1`.* https://github.com/ckb-js/lumos/issues/563 · https://github.com/ckb-js/lumos/issues/498
- C. `0x00` (`data`) — `hash_type` only chooses the lookup method; the VM version is whatever the node runs today.
  *Class 9, ckb-sdk-js#645 / #443: `hash_type` treated as cosmetic or lookup-only.* https://github.com/nervosnetwork/ckb-sdk-js/issues/645 · https://github.com/nervosnetwork/ckb-sdk-js/issues/443
- D. ✔ `0x04` (`data2`): it selects data-hash lookup *and* VM v2. `0x00` would run v0 and `0x02` v1, where `spawn` does not exist; `0x03` is not an enabled value and is rejected at the non-contextual stage.

**Key source:** `ckb/util/gen-types/src/core.rs:18-32` (`Data = 0`, `Type = 1`, `Data1 = 2`, `Data2 = 4`, with the VM version in the doc comments); `ckb/util/constant/src/consensus.rs:7-12` (`ENABLED_SCRIPT_HASH_TYPE = {0, 1, 2, 4}`); `ckb/verification/src/transaction_verifier.rs:835-865` (`ScriptHashTypeVerifier`); RFC 32 L37-57; RFC 51 L21-27; RFC 50 (spawn is a v2 syscall).
**Difficulty: easy** — one fact, but the "4 not 3" detail is exactly what the catalogue shows people getting wrong.

---

### CI-26 — `ScriptNotFound` for the system lock

**KCs:** F2, F3, F5. **Class:** 9.

A wallet constructs a secp256k1-blake160 lock using the mainnet `code_hash` from RFC 24 but sets `hash_type: data`, and includes the RFC 24 secp256k1 dep group in `cell_deps`. The node rejects with `ScriptNotFound: code_hash …` (older SDKs surface it as `InvalidCodeHash`). Why?

- A. `hash_type` is cosmetic; the real cause is a checksum error in the address.
  *Class 13, lumos#727: address/network errors blamed for script-locating failures.* https://github.com/ckb-js/lumos/issues/727
- B. The dep group must be replaced by the code cell itself; `data` lookups cannot see inside dep groups.
  *Class 5, ckb#4788: dep-group vs code-cell confusion.* https://github.com/nervosnetwork/ckb/issues/4788
- C. ✔ RFC 24 publishes the system lock's `code_hash` as the hash of its *type script* and specifies `hash_type: type`. With `data`, the node searches the expanded deps for a cell whose *data* hash equals that value; none exists, so the script is not found.
- D. Use `data1` instead of `data`; the mainnet lock requires VM v1.
  *Class 9, lumos#498 / #563: `dataN` values treated as the "modern" choice independent of how the code cell is addressed.* https://github.com/ckb-js/lumos/issues/498

**Key source:** RFC 24 L35-37 (secp256k1-blake160: `hash_type: type`, dep group); RFC 22 L116-118; `ckb/script/src/types.rs:754-787` (`binaries_by_data_hash` vs `binaries_by_type_hash`; none → `ScriptNotFound`); catalogue class 9 #5 (Keith-CY: hashType "should be `type`, not `data`").
**Difficulty: medium** — same code_hash, two meanings; the learner must know which table the lookup consults.

---

### CI-27 — A capacity collector picks a DAO cell

**KCs:** C2, C3, J5. **Class:** 10.

A DAO-deposit helper collects inputs by Alice's lock script and includes a live cell whose `type` is the Nervos DAO script (a deposit she made earlier). The transaction fails. Why, and what is the correct collection rule?

- A. ✔ A cell's lock says who may spend it; its type script also runs when the cell is an input and constrains what it may become. Consuming a DAO deposit cell invokes the DAO script's withdrawal rules (phase-1 shape, `since`, header deps), which the deposit transaction does not satisfy. Plain-CKB collection must filter `type == null`.
- B. A cell may carry several type scripts, and the helper only needs to add the deposit type alongside the DAO one.
  *Class 10, Talk 5898: asked for several locks/types per cell.* https://talk.nervos.org/t/would-it-be-possible-to-make-a-cell-contains-more-than-one-type-and-lock-and-use-pre-set-behaviour-to-share-the-data/5898
- C. Any live cell under Alice's lock is spendable capacity; the failure must be a fee problem.
  *Class 10, lumos#279 / #526: cells with a type script injected as plain capacity (DAO cells; sUDT cells "burned to supply capacity").* https://github.com/ckb-js/lumos/issues/279 · https://github.com/ckb-js/lumos/issues/526
- D. The lock script of the DAO cell differs from Alice's because deposits re-lock cells to the DAO; the helper should query by the DAO lock.
  *Class 10, Talk 3805: lock and type roles swapped when checking what was received.* https://talk.nervos.org/t/ckb-udt/3805

**Key source:** `ckb/script/src/types.rs:653-666` (type groups include inputs); RFC 22 L206-228 (type scripts run on inputs and outputs); RFC 23 L49-63 (phase-1 shape rules); `ckb/verification/src/transaction_verifier.rs:565-580` (DAO-typed inputs change capacity checking); KC map "Tutorial claims" row 3.
**Difficulty: easy** — the lock/type distinction; a core threshold concept.

---

### CI-28 — Setting `since` after signing

**KCs:** G1, G2, D1, A4. **Class:** 11.

A multisig signer signs a transaction whose input has `since = 0`. The builder then sets that input's `since` to an absolute epoch (bit 63 clear, metric bits 61–62 = `01`) and submits. What happens?

- A. The node holds the transaction until the epoch is reached and then commits it; `since` is a transaction-level timestamp the pool schedules on.
  *Class 11, ckb-sdk-js#598: expectation that a DAO withdrawal can be submitted immediately and will wait.* https://github.com/nervosnetwork/ckb-sdk-js/issues/598
- B. It works: `since` is not part of what the lock signs, so it may be set any time before submission.
  *Class 11, ccc#589: the signer "signs the inputs with `since` 0" and the builder set it afterwards.* https://github.com/ckb-devrel/ccc/issues/589
- C. ✔ The signature is now invalid: `since` is a field of `CellInput` inside `RawTransaction`, so changing it changes `tx_hash` and therefore the signed message; the multisig script recovers pubkeys that match none of its list and fails. `since` must be set before signing, and it is per input, so each input can carry a different condition.
- D. It works, but only if the same `since` is written on every input, because the node applies one `since` to the whole transaction.
  *Class 11, Talk 4740: "why is `since` per input rather than per transaction".* https://talk.nervos.org/t/since/4740

**Key source:** `blockchain.mol:36-44` (`struct CellInput { since: Uint64, previous_output }`), `:57-64` (`RawTransaction` includes `inputs`); RFC 22 L383-403 (tx hash = ckbhash(Molecule(RawTransaction))); `ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:139-164` (message starts with tx hash); RFC 17 L45-90 (`since` bit layout, per input); `ckb/verification/src/transaction_verifier.rs:783-808` (`Immature`/`InvalidSince` checked per input).
**Difficulty: medium** — requires linking three facts (field location, hash scope, signature scope).

---

### CI-29 — `ExceededMaximumCycles` under the block limit

**KCs:** B4, D3. **Class:** 12.

A lock script consumes about 800,000,000 cycles. The developer notes that the consensus block limit is 3,500,000,000 cycles, yet a default-configured node rejects the transaction with `ExceededMaximumCycles: expect cycles <= …`. What is the correct reading?

- A. The node is wrong: consensus allows up to 3.5 × 10⁹ cycles per transaction, so this is a bug to report.
  *Class 12, ckb#2037: "MAX_BLOCK_CYCLES == 3.5 billion, yet ExceededMaximumCycles".* https://github.com/nervosnetwork/ckb/issues/2037
- B. The transaction exceeds the 512,000-byte pool size limit; cycles are reported because the size check is implemented in the VM.
  *Class 12, Talk 7167: the pool size and cycle limits merged into one notion.* https://talk.nervos.org/t/whats-the-max-size-and-max-cycles-of-a-ckb-tx/7167
- C. ✔ Consensus caps only the *block* (3.5 × 10⁹ cycles, 597,000 bytes). The rejection is tx-pool *policy*: `max_tx_verify_cycles` in `ckb.toml`, default 20 × 3,500,000 = 70,000,000 cycles. The transaction is consensus-valid and would be accepted by a node configured with a higher limit (or by a miner including it directly), but is practically unusable at 800 M.
- D. The script was deployed as a debug build; release builds always fit in the limit.
  *Class 12, lumos#579: build profile treated as the limit's cause.* https://github.com/ckb-js/lumos/issues/579

**Key source:** `ckb/util/app-config/src/legacy/tx_pool.rs:14` (`DEFAULT_MAX_TX_VERIFY_CYCLES = TWO_IN_TWO_OUT_CYCLES * 20`); `ckb/spec/src/consensus.rs:70-84` (`TWO_IN_TWO_OUT_CYCLES = 3_500_000`, `MAX_BLOCK_BYTES = 597 × 1000`, `MAX_BLOCK_CYCLES = 3.5M × 1000`); RFC 14 L21-23 (no per-transaction consensus cycle limit); `ckb/script/src/error.rs:12-43` (`ExceededMaximumCycles`); KC map "Tutorial claims" row 12.
**Difficulty: medium** — policy-vs-consensus is a threshold distinction; the 70 M number is the tell.

---

### CI-30 — An sUDT whose owner lock is anyone-can-pay

**KCs:** J1, J2. **Classes:** 14, 8.

A token issuer creates an sUDT whose owner lock (the 32-byte hash in the type args) is an anyone-can-pay lock with the issuer's pubkey hash and no minimums. Mallory, who has no key, builds a transaction that includes one of the issuer's ACP cells as an input (with an empty witness, satisfying the ACP pairing rules) and creates new sUDT cells with a large amount. What does the sUDT type script do?

- A. Rejects it: owner mode requires the owner's signature, which Mallory cannot produce.
  *Class 14, Talk 6121: the owner check assumed to prove possession of the key.* https://talk.nervos.org/t/acp-lock-check-onwer-mode/6121
- B. Rejects it: ACP cells are ordinary secp256k1 cells for ownership purposes and cannot be consumed without a signature.
  *Class 14, Talk 6121 (the premise the reporter started from).* https://talk.nervos.org/t/acp-lock-check-onwer-mode/6121
- C. Rejects it because the sUDT script also checks `cell_deps` for the issuer's authorisation.
  *Class 10, Talk 3805: `cell_deps` imagined as an authorisation list a type script consults.* https://talk.nervos.org/t/ckb-udt/3805
- D. ✔ Accepts it: sUDT owner mode is satisfied by *any* input whose lock hash equals the owner lock hash, and the ACP lock lets anyone consume such a cell without a signature (as long as the paired output keeps the ACP rules), so Mallory can mint. Issuers must not use a lock with a no-signature path as the owner lock.

**Key source:** RFC 25 L79-102 (Rule 5: owner mode if any input's lock hash equals the owner lock hash; then Σ in ≥ Σ out is not checked); RFC 26 L38-66 (unlock without signature when inputs/outputs pair by type and amounts do not decrease); catalogue class 14 #2 (xxuejie: "a token issuer must ensure its owner lock does not support ACP").
**Difficulty: hard** — requires composing two scripts' rules and reasoning adversarially.

---

## 3. Short form (10 items, for pre/post/delayed administration)

Chosen to span the top nine classes and all threshold sections with one item each, at mixed difficulty, mean expected pre-test p ≈ 0.35:

| # | Item | Class | Difficulty |
|---|---|---|---|
| 1 | CI-02 | Molecule | easy |
| 2 | CI-05 | Occupied capacity | easy |
| 3 | CI-08 | Change/fee | medium |
| 4 | CI-13 | VM / group index | medium |
| 5 | CI-14 | Cell deps / resolution | easy |
| 6 | CI-17 | State-transition model | easy |
| 7 | CI-19 | Witness / signing | medium |
| 8 | CI-22 | Type ID / identity | easy |
| 9 | CI-25 | hash_type | easy |
| 10 | CI-28 | since / signing scope | medium |

Short-form ids as a list: `["CI-02","CI-05","CI-08","CI-13","CI-14","CI-17","CI-19","CI-22","CI-25","CI-28"]`.

The full 30-item form is preferred whenever 35 minutes are available; the short form is for cohorts where the pre-test must fit in 12 minutes. Do not mix forms within one cohort's pre/post pair.

## 4. Administration and scoring protocol

**Timing.**
1. *Pre-test:* before module one, after enrolment and before any course material (including the syllabus's concept list) is shown. Full form 35 min, short form 12 min, untimed overrun allowed up to 1.5×.
2. *Post-test:* immediately after the learner passes the last mastery check of the course, before any debrief or certificate.
3. *Delayed test:* 28 ± 3 days after the post-test, unannounced beyond "there will be a follow-up". Same form as pre/post.

**Conditions.**
- Closed book: no RFCs, no node, no SDK docs, no chat assistant. The proctor (or the platform in proctored mode) states this explicitly.
- Items are presented in the fixed order above; options are presented in the fixed order above (they were randomised once at authoring so that key position is balanced).
- One answer per item; blanks are scored 0 and recorded as "omit", not as "wrong", so omit rates can be analysed separately.
- **No feedback, ever.** Learners never see which items they got right, the key, or any explanation, on any of the three administrations. The platform must not expose per-item correctness in any API response to the learner role.
- **No reuse.** Inventory items, their stems, their numbers and their distractor wordings are never used as exercises, quiz questions, mastery-check items, examples in lessons, or in marketing. Course authors receive the KC coverage table (section 1) but not the item text. If an item leaks (found in course material, forum, or a learner report), retire it, replace it from the reserve pool, and flag the cohort's data.
- Learners are told the test's purpose ("to measure what the course changes, not to grade you") and that scores do not affect certification.

**Scoring.**
- Score = number correct, 0–30 (or 0–10). Report also the per-class sub-scores from the blueprint.
- Per-learner normalised gain (Hake 1998), using percentages:
  `g = (post − pre) / (100 − pre)` for pre < 100; undefined when pre = 100 (exclude from the mean of g).
- Cohort normalised gain: `<g> = (<post> − <pre>) / (100 − <pre>)` using class means (this is Hake's definition and is what the 0.40 threshold refers to); report the mean of individual g alongside it.
- Retention: `r = (delayed − pre) / (post − pre)` per cohort, reported with the delayed-test <g>.
- Distractor profile: for each item, the fraction of the cohort choosing each wrong option on pre and on post. A distractor that stays above 0.25 on post names a misconception the course did not dislodge; route it to the catalogue owner.

## 5. Item-analysis plan

Run after every cohort of n ≥ 30 completed pre/post pairs; pool cohorts for the first validation at n ≥ 100.

**Difficulty.** For item i, `p_i = (number answering i correctly) / (number attempting the form)`, omits counted as incorrect. Target on the *post*-test: `0.20 ≤ p_i ≤ 0.80`. Items with post-test p > 0.90 are retired as non-discriminating (unless they are deliberate floor items CI-05, CI-17, CI-18, which are kept if their pre-test p < 0.60); items with post-test p < 0.15 are reviewed for a flawed key before being revised.

**Discrimination.** Point-biserial correlation between item score and total score with the item removed:
`r_pb,i = ((M₁ − M₀) / s_X) · sqrt(p_i · (1 − p_i))`
where M₁ is the mean corrected total score of those who answered i correctly, M₀ of those who answered it incorrectly, s_X the standard deviation of the corrected total score, and p_i the item difficulty. Accept `r_pb ≥ 0.30`; flag 0.20–0.30 for revision; items < 0.20 are revised or retired. Also compute, for each distractor, the point-biserial of "chose this distractor" with the total; a distractor with positive r_pb (chosen more by high scorers) indicates an ambiguous stem or a defensible alternative key and triggers review.

**Reliability.** Cronbach's alpha on the post-test:
`α = (k / (k − 1)) · (1 − Σ_i σ_i² / σ_X²)`
where k is the number of items, `σ_i² = p_i (1 − p_i)` the variance of item i, and σ_X² the variance of total scores (for dichotomous items this equals KR-20). Accept `α ≥ 0.80` for the full form; for the 10-item short form report α and accept ≥ 0.70, noting that α rises with k (Spearman–Brown: `α_30 ≈ 3α_10 / (1 + 2α_10)`).

**Validity checks.**
- Hake normalised gain `<g> ≥ 0.40` across the course (the FCI "medium-g" band for interactive-engagement courses). `<g> < 0.30` for a cohort means the course is not changing the model; look at the distractor profile before touching the items.
- Ferguson's delta (`δ = (n² − Σ_s f_s²) / (n² − n²/(k+1))`, f_s = number of learners with score s) ≥ 0.90 as a check that the test spreads scores.
- Known-groups: a group of 10+ developers with a merged PR in `nervosnetwork/ckb`, `ckb-std`, `ckb-system-scripts` or a production script should score ≥ 0.85 on the full form without instruction; if any item has p < 0.6 in that group, its key is re-examined against the primary source cited.
- Think-aloud with 6 learners (3 pre, 3 post) on the eight hard/medium items with the highest omit rate, to confirm that wrong answers come from the targeted misconception and not from the wording.
- Test–retest for the delayed administration on a no-instruction control subgroup (learners who registered but did not start) to bound the practice effect; expected Δ ≤ 3 percentage points.

**Revision rule.** An item is changed only between cohorts, never during one; any change increments the item id's version (e.g. `CI-10v2`) and the comparison history restarts for that item. Replacement candidates come from the KC map's unmeasured KCs (section 1) once the catalogue supplies real distractors for them.

## 6. Reserve pool (not administered; for replacements)

Five stems drafted but held back, each with the catalogue class it would replace: multisig `argsLen` 28 vs 20 (class 14, lumos#101); `Uint8Opt.encode(0)` encodes `0x00` not empty (class 1, ccc#204); DAO withdrawing cell must keep the deposit cell's lock size (class 15, ccc#222); indexer `filter.script` is a prefix match (class 16, ccc#515); `ckt`/`ckb` prefix and per-network out points (class 13, lumos#727, ckb-sdk-js#588). These are kept out of the live form so that a leaked item can be replaced without lowering class coverage.

## 7. Item bank (JSON)

```json
{
  "inventory": "CKB-CI",
  "version": "1.0",
  "compiled": "2026-10-15",
  "short_form": [
    "CI-02",
    "CI-05",
    "CI-08",
    "CI-13",
    "CI-14",
    "CI-17",
    "CI-19",
    "CI-22",
    "CI-25",
    "CI-28"
  ],
  "items": [
    {
      "id": "CI-01",
      "stem": "A developer defines a Molecule schema for a script reference with the fields code_hash: Byte32, hash_type: byte, args: Bytes and must pick the container type. Which declaration is the one blockchain.mol uses, and why?",
      "options": [
        "table Script { ... } — Bytes is a variable-length vector, so the container must be dynamic and carry a header of offsets.",
        "struct Script { ... } — every CKB layout is fixed-size, so struct is the default container.",
        "union Script { ... } — hash_type selects which variant of the script is encoded.",
        "A plain byte vector with the three fields concatenated; readers split it by known offsets."
      ],
      "answer": 0,
      "kc_ids": [
        "KC-H1",
        "KC-H2"
      ],
      "distractor_classes": [
        null,
        1,
        1,
        1
      ],
      "distractor_sources": [
        null,
        "https://github.com/ckb-js/lumos/issues/539",
        "https://github.com/ckb-devrel/ccc/issues/126",
        "https://talk.nervos.org/t/what-information-is-contained-in-the-witness-of-a-cellbase-cell/8316"
      ],
      "source": "ckb/util/gen-types/schemas/blockchain.mol:30-34,19; RFC 8 L17-41, L154-179",
      "difficulty": "easy"
    },
    {
      "id": "CI-02",
      "stem": "An sUDT cell's data field is 24 bytes long: e8 03 00 00 00 00 00 00 00 00 00 00 00 00 00 00 01 02 03 04 05 06 07 08. What is the token amount, and what should a correct reader do with the trailing 8 bytes?",
      "options": [
        "The reader must reject the cell: an sUDT cell's data is exactly 16 bytes, so 24 bytes is malformed.",
        "1000 — the amount is the little-endian u128 in bytes 0..16; bytes 16..24 are extra data the sUDT rule permits and the reader ignores.",
        "1000 — the amount is the little-endian u64 in bytes 0..8; bytes 8..24 are extra data.",
        "0xe803... — the hex string read from the RPC is the amount as big-endian, as with every JSON-RPC number."
      ],
      "answer": 1,
      "kc_ids": [
        "KC-H1",
        "KC-J1"
      ],
      "distractor_classes": [
        1,
        null,
        1,
        1
      ],
      "distractor_sources": [
        "https://github.com/ckb-js/lumos/issues/548",
        null,
        "https://github.com/nervosnetwork/ckb-sdk-rust/issues/105",
        "https://github.com/ckb-devrel/ccc/issues/316"
      ],
      "source": "RFC 25 L15-37 Rule 1",
      "difficulty": "easy"
    },
    {
      "id": "CI-03",
      "stem": "A front-end Molecule library decodes a two-field table from bytes with total size 12, first offset 12, second offset 8 (the second offset is smaller than the first) and returns { a: undefined, b: 0 } without throwing. The same bytes are placed in a cell's args and an on-chain Rust script (ckb-std generated from_slice reader) parses them. What happens when the transaction is verified?",
      "options": [
        "The script sees the same {a: absent, b: 0} view; Molecule is lenient about offsets as long as they lie inside the total size.",
        "The node rejects the transaction before any script runs, because args must be valid Molecule for the declared schema.",
        "The reader's verification fails (offsets must be non-decreasing and inside the total size), the script returns a non-zero exit code, and the node reports ValidationFailure for that script group.",
        "Decoding in compatible mode accepts the bytes, so the script proceeds with b = 0."
      ],
      "answer": 2,
      "kc_ids": [
        "KC-H1",
        "KC-I2",
        "KC-C5"
      ],
      "distractor_classes": [
        1,
        6,
        null,
        1
      ],
      "distractor_sources": [
        "https://github.com/ckb-devrel/ccc/issues/569",
        "https://talk.nervos.org/t/where-is-the-abi-also-why-is-my-cell-dead/10423",
        null,
        "https://github.com/ckb-devrel/ccc/issues/199"
      ],
      "source": "RFC 8 L154-179; docs.nervos.org common-script-error-code MOL2_ERR_OFFSET / CKB_INVALID_DATA; ckb/script/src/verify.rs:258-262; ckb/script/src/error.rs:135-151; ckb/verification/src/transaction_verifier.rs:94-102,230-241",
      "difficulty": "hard"
    },
    {
      "id": "CI-04",
      "stem": "An output's capacity is 1 CKB (100,000,000 shannons, 0x5f5e100). A wallet serialises the transaction and calls send_transaction. Which JSON value of capacity does the node accept, and how does that relate to the bytes inside the cell?",
      "options": [
        "\"0x0000000005f5e100\" — numbers are padded to 8 bytes so the JSON matches the Molecule Uint64 width.",
        "\"0x5f5e100\" — JSON-RPC integers are minimal big-endian hex; inside the serialised cell the same value is 8 little-endian bytes 00 e1 f5 05 00 00 00 00. The two encodings are never interchangeable.",
        "\"0x00e1f50500000000\" — JSON carries the exact Molecule bytes of the Uint64 field as hex.",
        "\"0x5f5e100\" in JSON and the same big-endian bytes 05 f5 e1 00 in the cell, because Molecule integers are big-endian too."
      ],
      "answer": 1,
      "kc_ids": [
        "KC-H1",
        "KC-B1"
      ],
      "distractor_classes": [
        1,
        null,
        1,
        1
      ],
      "distractor_sources": [
        "https://github.com/ckb-devrel/ccc/issues/316",
        null,
        "https://github.com/ckb-devrel/ccc/issues/316",
        "https://github.com/nervosnetwork/ckb-std/issues/85"
      ],
      "source": "RFC 8 L17-41; blockchain.mol:47; ckb/util/occupied-capacity/core/src/units.rs:75; node JSON-RPC error 'Invalid Uint64 0x00: with redundant leading zeros' (ccc#316)",
      "difficulty": "medium"
    },
    {
      "id": "CI-05",
      "stem": "Alice has one live cell of 6000 CKB under the secp256k1-blake160 lock (20-byte args). She builds a transaction sending 34.2454 CKB to Bob's secp256k1-blake160 address, with correct change and a 0.001 CKB fee, and the node answers Transaction(InsufficientCellCapacity). Why?",
      "options": [
        "Bob's output occupies 61 bytes (8 capacity + 32 code_hash + 1 hash_type + 20 args) and so needs at least 61 CKB; 34.2454 CKB cannot store its own cell.",
        "The input total is less than outputs plus fee; the SDK is miscounting the 6000 CKB cell.",
        "The fee is below the node's minimum fee rate; the error names the output that cannot pay it.",
        "The secp256k1 dep group is missing, so the output's lock cannot be checked."
      ],
      "answer": 0,
      "kc_ids": [
        "KC-B2"
      ],
      "distractor_classes": [
        null,
        2,
        3,
        5
      ],
      "distractor_sources": [
        null,
        "https://github.com/nervosnetwork/ckb-sdk-js/issues/364",
        "https://github.com/nervosnetwork/ckb/issues/1438",
        "https://github.com/nervosnetwork/ckb/issues/4788"
      ],
      "source": "ckb/util/gen-types/src/extension/capacity.rs:14-50; ckb/verification/src/transaction_verifier.rs:544-560; RFC 22 L91-99",
      "difficulty": "easy"
    },
    {
      "id": "CI-06",
      "stem": "A cell has a secp256k1-blake160 lock (20-byte args), no type script and 256 bytes of data. The builder sets its capacity to 256 CKB and the node rejects it: InsufficientCellCapacity(Outputs[0]): expected occupied capacity (...) <= capacity (...). What is the smallest capacity that passes?",
      "options": [
        "256 CKB — one CKByte per byte of data, and the capacity was already non-zero so the check should have been skipped.",
        "264 CKB — 8 bytes for the capacity field plus 256 bytes of data; the lock is a reference and takes no space.",
        "61 CKB — the fixed minimum for any cell; data is paid for separately by the fee.",
        "317 CKB — 8 (capacity) + 32 + 1 + 20 (lock) + 256 (data); equality is allowed, so exactly 317 CKB passes."
      ],
      "answer": 3,
      "kc_ids": [
        "KC-B2",
        "KC-H3"
      ],
      "distractor_classes": [
        2,
        2,
        2,
        null
      ],
      "distractor_sources": [
        "https://github.com/ckb-devrel/ccc/issues/364",
        "https://talk.nervos.org/t/topic/1602",
        "https://talk.nervos.org/t/insufficientcellcapacity/3770",
        null
      ],
      "source": "ckb/util/gen-types/src/extension/capacity.rs:29-50; RFC 22 L91-99",
      "difficulty": "medium"
    },
    {
      "id": "CI-07",
      "stem": "Carol holds one sUDT cell with 3 tokens (cell capacity 142 CKB, sUDT type, secp256k1 lock) and one plain 100 CKB cell. She sends 0.5 tokens to Dave via a transaction that creates Dave's new UDT cell, and the SDK fails with 'not enough ckb'. What is going on?",
      "options": [
        "Nothing about CKB should be checked: a UDT transfer only moves the amount field, and the SDK has a bug.",
        "The sUDT type script rejects partial transfers unless the whole balance moves, so the SDK refuses to build it.",
        "The 2.5 remaining tokens can be folded into the fee, as CKB change is; the SDK's threshold is set too high.",
        "The 2.5-token change must live in a new sUDT cell, which itself occupies 8 + 16 (data) + 65 (type) + 53 (lock) = 142 bytes, so about 142 CKB more capacity is needed than the inputs can supply alongside Dave's new cell."
      ],
      "answer": 3,
      "kc_ids": [
        "KC-B2",
        "KC-J1"
      ],
      "distractor_classes": [
        2,
        8,
        3,
        null
      ],
      "distractor_sources": [
        "https://github.com/ckb-devrel/ccc/issues/214",
        "https://github.com/ckb-devrel/offckb/issues/517",
        "https://talk.nervos.org/t/ckb-sdk-js-2/3893",
        null
      ],
      "source": "ckb/util/gen-types/src/extension/capacity.rs:29-41; RFC 25 L15-37, L47-77",
      "difficulty": "medium"
    },
    {
      "id": "CI-08",
      "stem": "Eve's only cell holds 65 CKB (secp256k1-blake160 lock). She wants to send 62 CKB to Frank (same lock type). Which of these transactions does a default-configured node accept?",
      "options": [
        "Input 65 CKB -> outputs [Frank 62 CKB, Eve change 3 CKB]; fee 0.",
        "Input 65 CKB -> outputs [Frank 65 CKB]; fee 0, because a transaction with no change needs no fee.",
        "Input 65 CKB -> outputs [Frank 62 CKB, Eve change 2.999 CKB]; fee 0.001 CKB.",
        "Input 65 CKB -> outputs [Frank 62 CKB]; the remaining 3 CKB is the fee."
      ],
      "answer": 3,
      "kc_ids": [
        "KC-B2",
        "KC-B3",
        "KC-B4"
      ],
      "distractor_classes": [
        2,
        3,
        3,
        null
      ],
      "distractor_sources": [
        "https://github.com/nervosnetwork/ckb-sdk-js/issues/588",
        "https://github.com/nervosnetwork/ckb/issues/2218",
        "https://github.com/ckb-js/lumos/issues/340",
        null
      ],
      "source": "ckb/util/gen-types/src/extension/capacity.rs:47-50; ckb/verification/src/transaction_verifier.rs:526-542; ckb/util/app-config/src/legacy/tx_pool.rs:10; RFC 22 L65-77",
      "difficulty": "medium"
    },
    {
      "id": "CI-09",
      "stem": "A builder reuses an input's cellOutput object as the template for a larger output, mutates its capacity, and the node answers PoolRejectedMalformedTransaction: Malformed Overflow transaction. What does the node mean?",
      "options": [
        "A Uint64 field exceeded 8 bytes in the JSON encoding.",
        "Sum of outputs.capacity > sum of inputs.capacity: the mutation raised the input's recorded capacity too, so the transaction creates value; conservation fails (OutputsSumOverflow).",
        "A witness exceeded the 32 KB limit, which the VM reports as an out-of-bound memory write.",
        "The transaction's cycles overflowed the per-block cycle budget."
      ],
      "answer": 1,
      "kc_ids": [
        "KC-B3"
      ],
      "distractor_classes": [
        1,
        null,
        7,
        12
      ],
      "distractor_sources": [
        "https://github.com/ckb-devrel/ccc/issues/316",
        null,
        "https://github.com/nervosnetwork/ckb/issues/1082",
        "https://github.com/nervosnetwork/ckb/issues/2037"
      ],
      "source": "ckb/verification/src/transaction_verifier.rs:526-542; RFC 22 L65-77",
      "difficulty": "easy"
    },
    {
      "id": "CI-10",
      "stem": "On a freshly started devnet, get_fee_rate_statistics returns null. A transaction serialises to 597 bytes. The node runs the default tx-pool configuration. What is the smallest fee the pool accepts?",
      "options": [
        "0 shannons — with no fee history the node cannot enforce a rate, so any fee is accepted.",
        "597 shannons — 1000 shannons/KB x 597 bytes / 1000.",
        "601 shannons — the pool measures the transaction's size in a block (serialised size + 4 bytes) and requires fee / size >= 1000 shannons per 1000 bytes.",
        "100,000 shannons — the standard fixed fee that wallets add."
      ],
      "answer": 2,
      "kc_ids": [
        "KC-B4"
      ],
      "distractor_classes": [
        3,
        3,
        null,
        3
      ],
      "distractor_sources": [
        "https://github.com/ckb-devrel/ccc/issues/269",
        "https://github.com/ckb-js/lumos/issues/705",
        null,
        "https://github.com/ckb-js/lumos/issues/340"
      ],
      "source": "ckb/util/app-config/src/legacy/tx_pool.rs:10; ckb rpc/README.md PoolRejectedTransactionByMinFeeRate (tx_serialization_size_in_block_in_bytes); RFC 14 L21-23",
      "difficulty": "hard"
    },
    {
      "id": "CI-11",
      "stem": "A Rust lock script built with ckb-std 1.1 is deployed with hash_type: data2 on a CKB2023 network. Every transaction that runs it fails with Script: VM Internal Error: MemWriteOnExecutablePage; the same ELF passed on an older devnet. The ELF's .rodata segment has the W flag set. What is the cause?",
      "options": [
        "VM v2 enforces W^X on loaded segments: a page mapped executable may not be written, and a segment flagged both writable and executable is rejected; the ELF must be linked so that .rodata/.text are not writable.",
        "The script tried to modify a cell's data; cells are read-only inside the VM.",
        "The script exceeded its cycle budget; a release build would fit.",
        "ckb-std 1.1 scripts must be referenced with hash_type: type; data2 runs them on the wrong VM."
      ],
      "answer": 0,
      "kc_ids": [
        "KC-I1",
        "KC-K2"
      ],
      "distractor_classes": [
        null,
        6,
        12,
        9
      ],
      "distractor_sources": [
        null,
        "https://talk.nervos.org/t/where-is-the-abi-also-why-is-my-cell-dead/10423",
        "https://github.com/ckb-js/lumos/issues/579",
        "https://github.com/nervosnetwork/ckb-sdk-js/issues/443"
      ],
      "source": "RFC 3 L47-74; RFC 49; ckb/util/gen-types/src/core.rs:18-32; catalogue class 4 #1-2 (ckb-std#150, #77)",
      "difficulty": "medium"
    },
    {
      "id": "CI-12",
      "stem": "A type script calls the raw syscall ckb_load_cell_data(buf, &len, 0, 0, CKB_SOURCE_GROUP_INPUT) with a 32 KB buffer on a cell whose data is 200 KB. The syscall returns CKB_LENGTH_NOT_ENOUGH (3) and len now reads 204,800. What should the script do?",
      "options": [
        "Fail the script: a non-zero syscall code means the cell data is invalid and the transaction must not pass.",
        "Treat the data as malformed Molecule and return CKB_INVALID_DATA.",
        "Add the cell to cell_deps as well; LengthNotEnough means the data cell is not resolvable from a group source.",
        "Keep the 32 KB already copied; len holds the full remaining size (204,800), so loop with increasing offset (or probe with len = 0 first) until the whole 200 KB has been processed."
      ],
      "answer": 3,
      "kc_ids": [
        "KC-I2"
      ],
      "distractor_classes": [
        4,
        1,
        5,
        null
      ],
      "distractor_sources": [
        "https://github.com/nervosnetwork/ckb-std/issues/100",
        "https://github.com/ckb-devrel/ccc/issues/569",
        "https://github.com/nervosnetwork/ckb-std/issues/47",
        null
      ],
      "source": "RFC 9 L19-38; ckb/script/src/syscalls/mod.rs:61-74; ckb-std/src/error.rs:3-47",
      "difficulty": "medium"
    },
    {
      "id": "CI-13",
      "stem": "A transaction has four inputs. Inputs 1 and 3 carry the same lock script (same code_hash, hash_type and args); inputs 0 and 2 carry different locks. The lock script executes load_input(0, Source::GroupInput) and load_witness(0, Source::GroupInput). What does it get?",
      "options": [
        "Transaction input 0 and witnesses[0]: group index 0 is the start of the transaction.",
        "Transaction input 1 and witnesses[1]: the script runs once for the group {1, 3}; group sources are virtual arrays over the group's own indices, and the syscall maps group index 0 to transaction index 1.",
        "IndexOutOfBound: group sources accept only absolute indices, so the script must scan Source::Input and find its own index.",
        "The script runs twice, once per cell; in each run group index 0 is the current input, so the first run sees input 1 and the second sees input 3."
      ],
      "answer": 1,
      "kc_ids": [
        "KC-C4",
        "KC-I3",
        "KC-E5"
      ],
      "distractor_classes": [
        7,
        null,
        4,
        7
      ],
      "distractor_sources": [
        "https://talk.nervos.org/t/cellscript-amm-builder-integration-log-from-bootstrap-friction-to-devnet-transactions/10386",
        null,
        "https://github.com/nervosnetwork/ckb-std/issues/56",
        "https://github.com/nervosnetwork/ckb-sdk-js/issues/397"
      ],
      "source": "ckb/script/src/types.rs:128-139,642-652; ckb/script/src/syscalls/load_cell.rs:47-82; ckb/script/src/syscalls/load_witness.rs:32-44; RFC 22 L167-204; RFC 9 L494-525",
      "difficulty": "medium"
    },
    {
      "id": "CI-14",
      "stem": "A transfer to a JoyID-locked address fails with Client request error TransactionFailedToResolve: Resolve failed and the detail Unknown(OutPoint(0x..., 0)). The developer has verified the signature locally and it is correct. What has happened?",
      "options": [
        "The node could not find that out point (an input or a cell_deps entry) in its live-cell set, so it stopped before running any script; the hard-coded JoyID dep out points are stale or belong to another network.",
        "The signature is still wrong; Unknown is how the JoyID lock reports a failed verification.",
        "The referenced cell has been spent by a previous attempt; re-sign with a fresh nonce and resend.",
        "The dep was added as dep_type: code but JoyID requires dep_group; swapping the type fixes it."
      ],
      "answer": 0,
      "kc_ids": [
        "KC-A2",
        "KC-D2",
        "KC-F1"
      ],
      "distractor_classes": [
        null,
        5,
        6,
        5
      ],
      "distractor_sources": [
        null,
        "https://talk.nervos.org/t/issues-with-transaction-signing-for-multisig-addresses/8609",
        "https://github.com/ckb-devrel/ccc/issues/378",
        "https://github.com/nervosnetwork/ckb/issues/4788"
      ],
      "source": "ckb/util/types/src/core/cell.rs:683-746; ckb/util/types/src/core/error.rs:12-38; ckb/verification/src/transaction_verifier.rs:230-241; ckb rpc/README.md error -301",
      "difficulty": "easy"
    },
    {
      "id": "CI-15",
      "stem": "A lock script is referenced with hash_type: type and code_hash = T. The transaction's cell_deps resolve (after dep-group expansion) to two live cells whose type-script hash is T; the cells hold different data because the type script is an ordinary script that does not enforce uniqueness. What does the node do?",
      "options": [
        "Fails with MultipleMatches: since RFC 29, several type-hash matches are accepted only when all matched cells have identical data; differing data is rejected.",
        "Fails with ScriptNotFound: a type-hash lookup must be unique to count as found.",
        "Runs the first match in cell_deps order; later matches are ignored.",
        "Accepts the transaction and runs both candidates; the lock passes if either exits 0."
      ],
      "answer": 0,
      "kc_ids": [
        "KC-F2"
      ],
      "distractor_classes": [
        null,
        5,
        5,
        5
      ],
      "distractor_sources": [
        null,
        "https://github.com/nervosnetwork/ckb/issues/4788",
        "https://github.com/ckb-devrel/ccc/issues/531",
        "https://github.com/nervosnetwork/ckb/issues/4788"
      ],
      "source": "RFC 29 L46-50; ckb/script/src/types.rs:754-787; ckb/script/src/error.rs:12-43",
      "difficulty": "hard"
    },
    {
      "id": "CI-16",
      "stem": "A 9-of-15 multisig transaction is rejected with Script: ValidationFailure: see error code -52 on page https://nervosnetwork.github.io/ckb-script-error-codes/... The developer searches the ckb node source for -52 and finds nothing. Where does -52 come from, and what does it tell them?",
      "options": [
        "It is a node consensus error listed in rpc/README.md; -52 is the RPC code for a dep-group failure.",
        "It is the multisig script's own exit code (threshold not met), passed through unchanged by the node; the error-code page is the script author's. In the reported case the cause was the cell deps (the buggy genesis multisig was still being resolved), not the signatures.",
        "It is a Molecule decode error (MOL2_ERR_*) from parsing the witness.",
        "It means the witness used a signature format from a newer SDK than the node supports."
      ],
      "answer": 1,
      "kc_ids": [
        "KC-C5",
        "KC-F5"
      ],
      "distractor_classes": [
        5,
        null,
        1,
        7
      ],
      "distractor_sources": [
        "https://talk.nervos.org/t/issues-with-transaction-signing-for-multisig-addresses/8609",
        null,
        "https://github.com/ckb-devrel/ccc/issues/569",
        "https://github.com/nervosnetwork/ckb-sdk-js/issues/383"
      ],
      "source": "ckb/script/src/verify.rs:258-262; ckb/script/src/error.rs:12-43; ckb-script-error-codes multisig page (-52); catalogue class 5 #4 (ckb#4788)",
      "difficulty": "medium"
    },
    {
      "id": "CI-17",
      "stem": "A wallet sends transaction T1 spending cell X. Two seconds later, before T1 is committed, the wallet builds T2; its collector picks cell X again. The node answers with a rejection. What is the correct understanding of the situation?",
      "options": [
        "The node remembers that X was already used by this wallet, so T2 is deduplicated and will not be needed; T1 covers both.",
        "The node tracks live cells, not the wallet's intentions; X is pending-spent in the pool, so T2 conflicts (Dead/duplicate/RBF rejection). The wallet must track its own pending inputs (or new change outputs) off-chain until T1 is committed.",
        "T1's rejection or acceptance has already changed on-chain state, so T2 must be rebuilt from the new cell set returned by the pool.",
        "Add a nonce to T2 so the node can order it after T1 from the same account."
      ],
      "answer": 1,
      "kc_ids": [
        "KC-A1",
        "KC-A2"
      ],
      "distractor_classes": [
        6,
        null,
        6,
        6
      ],
      "distractor_sources": [
        "https://github.com/nervosnetwork/ckb-sdk-js/issues/475",
        null,
        "https://github.com/ckb-devrel/ccc/issues/378",
        "https://talk.nervos.org/t/topic/5042"
      ],
      "source": "ckb/util/types/src/core/cell.rs:683-746; RFC 22 L45-62; ckb rpc/README.md errors -1107/-1111",
      "difficulty": "easy"
    },
    {
      "id": "CI-18",
      "stem": "A developer coming from Ethereum wants to call transfer(to, amount) on the sUDT contract. What does a correct sUDT transfer on CKB actually consist of?",
      "options": [
        "A call to the sUDT type script's transfer entry point with an ABI-encoded argument list; the script updates balances.",
        "A transfer of CKB to the sUDT script's address with the token amount in the memo; the script credits the recipient.",
        "A transaction whose inputs consume one or more live cells carrying the sUDT type script, and whose outputs create new cells with the same type script, the recipient's lock and a 16-byte amount; the type script only verifies sum(in) >= sum(out), it does not move anything.",
        "Running offckb create --script sudt-script, which generates and deploys the transfer logic."
      ],
      "answer": 2,
      "kc_ids": [
        "KC-A3",
        "KC-C3",
        "KC-J1"
      ],
      "distractor_classes": [
        6,
        6,
        null,
        6
      ],
      "distractor_sources": [
        "https://talk.nervos.org/t/where-is-the-abi-also-why-is-my-cell-dead/10423",
        "https://github.com/nervosnetwork/ckb/issues/1438",
        null,
        "https://github.com/ckb-devrel/offckb/issues/205"
      ],
      "source": "RFC 22 L51, L83-89, L206-228; ckb/script/src/types.rs:653-666; RFC 25 L47-77",
      "difficulty": "easy"
    },
    {
      "id": "CI-19",
      "stem": "A transaction has three inputs: inputs 0 and 2 are locked by secp256k1-blake160 with Alice's 20-byte args; input 1 by secp256k1-blake160 with Bob's args. There are no extra witnesses. What does a valid witnesses list look like?",
      "options": [
        "Three witnesses, each a WitnessArgs whose lock holds the signature of that input's key (Alice, Bob, Alice).",
        "One witness at index 0 containing both signatures concatenated; a transaction has one signature block.",
        "Three witnesses: witnesses[0] is WitnessArgs{lock: Alice's 65-byte signature} covering witnesses 0 and 2 (her group), witnesses[1] is WitnessArgs{lock: Bob's signature}, and witnesses[2] carries no signature (it may be 0x or an empty WitnessArgs) but is still hashed into Alice's message.",
        "Three raw 65-byte signatures (no WitnessArgs wrapper), one per input, since the witness is the signature."
      ],
      "answer": 2,
      "kc_ids": [
        "KC-C4",
        "KC-E1",
        "KC-E2"
      ],
      "distractor_classes": [
        7,
        7,
        null,
        7
      ],
      "distractor_sources": [
        "https://github.com/nervosnetwork/ckb-sdk-js/issues/397",
        "https://talk.nervos.org/t/cellscript-amm-builder-integration-log-from-bootstrap-friction-to-devnet-transactions/10386",
        null,
        "https://talk.nervos.org/t/topic/1883"
      ],
      "source": "ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:112-191; ckb/script/src/types.rs:642-652; blockchain.mol:114-118",
      "difficulty": "medium"
    },
    {
      "id": "CI-20",
      "stem": "Grace deposits CKB into Heidi's anyone-can-pay (ACP) cell. The transaction's input 0 is Heidi's ACP cell (unlocked without a signature), input 1 is Grace's secp256k1-blake160 cell. Grace's SDK builds the sighash message starting from witnesses[0] and the node rejects with ValidationFailure(-31). CKB Studio signs the same raw transaction and it passes. Why?",
      "options": [
        "-31 means Grace used the wrong private key; the SDK derived a different pubkey hash than her args.",
        "Heidi's ACP cell also needs her signature in witnesses[0]; ACP cells behave like normal secp cells.",
        "Grace's lock group is {input 1}; its message is blake2b(tx_hash || len || witnesses[1] with lock zeroed || witnesses at index >= 2). witnesses[0] belongs to the ACP group and is not part of her message, so hashing it yields a different digest and the recovered pubkey hash no longer matches her args.",
        "The witness format changed between node versions; the SDK is emitting the old layout."
      ],
      "answer": 2,
      "kc_ids": [
        "KC-E2",
        "KC-E5",
        "KC-J2"
      ],
      "distractor_classes": [
        7,
        14,
        null,
        7
      ],
      "distractor_sources": [
        "https://github.com/nervosnetwork/ckb/issues/2306",
        "https://talk.nervos.org/t/acp-lock-check-onwer-mode/6121",
        null,
        "https://github.com/nervosnetwork/ckb-sdk-js/issues/383"
      ],
      "source": "ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:112-136,139-191,198-216,235-259; ckb/script/src/syscalls/load_witness.rs:32-44; RFC 26 L38-66; catalogue class 7 #2 (ckb-sdk-js#443)",
      "difficulty": "hard"
    },
    {
      "id": "CI-21",
      "stem": "Ivan withdraws from the DAO. Input 0 is his withdrawing cell (secp256k1-blake160 lock, DAO type). header_deps = [deposit block hash, withdrawing block hash]. What must witnesses[0] contain?",
      "options": [
        "A 65-byte signature followed by the 32-byte deposit block hash, so the DAO script can find the header.",
        "WitnessArgs{ lock: signature } only; the DAO script locates the deposit header by the input's own out point.",
        "WitnessArgs{ lock: signature, output_type: 0x00... } — the header index belongs to the output side because the withdrawal creates the final output.",
        "WitnessArgs{ lock: 65-byte signature, input_type: 0x0000000000000000 } — input_type carries the u64 little-endian index (here 0) of the deposit header within header_deps; the DAO type script reads it, the lock script reads lock."
      ],
      "answer": 3,
      "kc_ids": [
        "KC-E1",
        "KC-F6",
        "KC-J5"
      ],
      "distractor_classes": [
        15,
        5,
        7,
        null
      ],
      "distractor_sources": [
        "https://github.com/ckb-js/lumos/issues/504",
        "https://github.com/nervosnetwork/ckb-std/issues/47",
        "https://talk.nervos.org/t/cellscript-amm-builder-integration-log-from-bootstrap-friction-to-devnet-transactions/10386",
        null
      ],
      "source": "RFC 23 L65-88, L75; blockchain.mol:114-118; RFC 22 L328-360; ckb/script/src/syscalls/load_header.rs:57-66",
      "difficulty": "hard"
    },
    {
      "id": "CI-22",
      "stem": "A developer changes a script, redeploys it with a tool that writes the ELF into a new cell (no Type ID), and sees that dependents still execute the old code. Their Script references use hash_type: data1. What is the correct account of what happened?",
      "options": [
        "The tool should have replaced the old cell because a script is identified by its name/project.",
        "A data-hash deploy creates a new code cell with a new data hash; existing Scripts still name the old hash and the old cell is still live. In-place upgrade requires the code cell to carry a Type ID type script and dependents to reference it by hash_type: type; then spending that cell with new data updates what they run.",
        "Switching dependents to hash_type: type is enough: type means upgradable, whoever deploys last wins.",
        "The old cell was consumed automatically because two live cells cannot hold the same script."
      ],
      "answer": 1,
      "kc_ids": [
        "KC-C6",
        "KC-F2",
        "KC-F4"
      ],
      "distractor_classes": [
        8,
        null,
        8,
        6
      ],
      "distractor_sources": [
        "https://github.com/ckb-devrel/offckb/issues/150",
        null,
        "https://github.com/ckb-js/lumos/issues/638",
        "https://github.com/ckb-devrel/offckb/issues/205"
      ],
      "source": "RFC 22 L116-118, L271-279, L281-326; ckb/script/src/types.rs:754-787",
      "difficulty": "easy"
    },
    {
      "id": "CI-23",
      "stem": "A deployment transaction creates one output (index 2) whose type script is the built-in Type ID (code_hash = 0x...545950455f4944, hash_type: type). No input carries that type. What must the type script's args be for the node to accept the transaction?",
      "options": [
        "32 bytes = ckbhash( Molecule bytes of inputs[0] || 2 as u64 little-endian ): the first CellInput of the transaction concatenated with the index of the first output in this Type ID group, hashed with blake2b-256 and the ckb-default-hash personalisation.",
        "Any unique 32-byte value chosen by the deployer; the node only checks that it is not already in use.",
        "The 32-byte blake2b hash of the code being deployed, so the ID follows the content.",
        "The 20-byte blake160 of the deployer's lock script, like an sUDT owner reference."
      ],
      "answer": 0,
      "kc_ids": [
        "KC-C6",
        "KC-A4"
      ],
      "distractor_classes": [
        null,
        8,
        8,
        8
      ],
      "distractor_sources": [
        null,
        "https://github.com/ckb-js/lumos/issues/728",
        "https://github.com/ckb-devrel/offckb/issues/150",
        "https://github.com/ckb-devrel/offckb/issues/456"
      ],
      "source": "ckb/script/src/type_id.rs:36-75; ckb/util/hash/src/lib.rs:32; RFC 22 L281-326; ckb/spec/src/consensus.rs:118",
      "difficulty": "medium"
    },
    {
      "id": "CI-24",
      "stem": "A tool issues a new sUDT whose owner is Judy's secp256k1-blake160 lock. On a real node the issuance fails with the sUDT script's error -1. The tool had written Judy's 20-byte lock_arg into the type script's args. What should the args be?",
      "options": [
        "The 20-byte blake160 of Judy's public key (her lock_arg), as for the lock itself.",
        "The 32-byte ckbhash of Judy's complete lock script (code_hash || hash_type || args, Molecule-serialised); the sUDT script compares it to the lock hashes of the transaction's inputs to decide owner mode.",
        "Judy's 33-byte compressed public key, so the sUDT script can verify her signature on mint.",
        "The 32-byte hash of the sUDT type script itself, to make each token unique."
      ],
      "answer": 1,
      "kc_ids": [
        "KC-J1"
      ],
      "distractor_classes": [
        8,
        null,
        17,
        8
      ],
      "distractor_sources": [
        "https://github.com/ckb-devrel/offckb/issues/456",
        null,
        "https://talk.nervos.org/t/developer-training-course-labs-questions/5919",
        "https://talk.nervos.org/t/mint-sudt-via-contract/4931"
      ],
      "source": "RFC 25 L15-37 Rule 2, L79-102 Rule 5; RFC 22 L383-403",
      "difficulty": "medium"
    },
    {
      "id": "CI-25",
      "stem": "A script uses the spawn syscall (available only on CKB-VM v2) and is deployed as a plain code cell to be located by its data hash. What byte must hash_type hold, and what happens with the other values?",
      "options": [
        "0x03 — the next value after data1 = 2.",
        "0x02 (data1) — the newest data-hash type; the VM version follows the chain's current fork automatically.",
        "0x00 (data) — hash_type only chooses the lookup method; the VM version is whatever the node runs today.",
        "0x04 (data2): it selects data-hash lookup and VM v2. 0x00 would run v0 and 0x02 v1, where spawn does not exist; 0x03 is not an enabled value and is rejected at the non-contextual stage."
      ],
      "answer": 3,
      "kc_ids": [
        "KC-F3",
        "KC-K2"
      ],
      "distractor_classes": [
        9,
        9,
        9,
        null
      ],
      "distractor_sources": [
        "https://github.com/ckb-js/lumos/issues/551",
        "https://github.com/ckb-js/lumos/issues/563",
        "https://github.com/nervosnetwork/ckb-sdk-js/issues/645",
        null
      ],
      "source": "ckb/util/gen-types/src/core.rs:18-32; ckb/util/constant/src/consensus.rs:7-12; ckb/verification/src/transaction_verifier.rs:835-865; RFC 32 L37-57; RFC 51 L21-27",
      "difficulty": "easy"
    },
    {
      "id": "CI-26",
      "stem": "A wallet constructs a secp256k1-blake160 lock using the mainnet code_hash from RFC 24 but sets hash_type: data, and includes the RFC 24 secp256k1 dep group in cell_deps. The node rejects with ScriptNotFound: code_hash ... (older SDKs surface it as InvalidCodeHash). Why?",
      "options": [
        "hash_type is cosmetic; the real cause is a checksum error in the address.",
        "The dep group must be replaced by the code cell itself; data lookups cannot see inside dep groups.",
        "RFC 24 publishes the system lock's code_hash as the hash of its type script and specifies hash_type: type. With data, the node searches the expanded deps for a cell whose data hash equals that value; none exists, so the script is not found.",
        "Use data1 instead of data; the mainnet lock requires VM v1."
      ],
      "answer": 2,
      "kc_ids": [
        "KC-F2",
        "KC-F3",
        "KC-F5"
      ],
      "distractor_classes": [
        13,
        5,
        null,
        9
      ],
      "distractor_sources": [
        "https://github.com/ckb-js/lumos/issues/727",
        "https://github.com/nervosnetwork/ckb/issues/4788",
        null,
        "https://github.com/ckb-js/lumos/issues/498"
      ],
      "source": "RFC 24 L35-37; RFC 22 L116-118; ckb/script/src/types.rs:754-787; catalogue class 9 #5 (ckb-sdk-js#443)",
      "difficulty": "medium"
    },
    {
      "id": "CI-27",
      "stem": "A DAO-deposit helper collects inputs by Alice's lock script and includes a live cell whose type is the Nervos DAO script (a deposit she made earlier). The transaction fails. Why, and what is the correct collection rule?",
      "options": [
        "A cell's lock says who may spend it; its type script also runs when the cell is an input and constrains what it may become. Consuming a DAO deposit cell invokes the DAO script's withdrawal rules (phase-1 shape, since, header deps), which the deposit transaction does not satisfy. Plain-CKB collection must filter type == null.",
        "A cell may carry several type scripts, and the helper only needs to add the deposit type alongside the DAO one.",
        "Any live cell under Alice's lock is spendable capacity; the failure must be a fee problem.",
        "The lock script of the DAO cell differs from Alice's because deposits re-lock cells to the DAO; the helper should query by the DAO lock."
      ],
      "answer": 0,
      "kc_ids": [
        "KC-C2",
        "KC-C3",
        "KC-J5"
      ],
      "distractor_classes": [
        null,
        10,
        10,
        10
      ],
      "distractor_sources": [
        null,
        "https://talk.nervos.org/t/would-it-be-possible-to-make-a-cell-contains-more-than-one-type-and-lock-and-use-pre-set-behaviour-to-share-the-data/5898",
        "https://github.com/ckb-js/lumos/issues/279",
        "https://talk.nervos.org/t/ckb-udt/3805"
      ],
      "source": "ckb/script/src/types.rs:653-666; RFC 22 L206-228; RFC 23 L49-63; ckb/verification/src/transaction_verifier.rs:565-580",
      "difficulty": "easy"
    },
    {
      "id": "CI-28",
      "stem": "A multisig signer signs a transaction whose input has since = 0. The builder then sets that input's since to an absolute epoch (bit 63 clear, metric bits 61-62 = 01) and submits. What happens?",
      "options": [
        "The node holds the transaction until the epoch is reached and then commits it; since is a transaction-level timestamp the pool schedules on.",
        "It works: since is not part of what the lock signs, so it may be set any time before submission.",
        "The signature is now invalid: since is a field of CellInput inside RawTransaction, so changing it changes tx_hash and therefore the signed message; the multisig script recovers pubkeys that match none of its list and fails. since must be set before signing, and it is per input, so each input can carry a different condition.",
        "It works, but only if the same since is written on every input, because the node applies one since to the whole transaction."
      ],
      "answer": 2,
      "kc_ids": [
        "KC-G1",
        "KC-G2",
        "KC-D1",
        "KC-A4"
      ],
      "distractor_classes": [
        11,
        11,
        null,
        11
      ],
      "distractor_sources": [
        "https://github.com/nervosnetwork/ckb-sdk-js/issues/598",
        "https://github.com/ckb-devrel/ccc/issues/589",
        null,
        "https://talk.nervos.org/t/since/4740"
      ],
      "source": "blockchain.mol:36-44,57-64; RFC 22 L383-403; ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:139-164; RFC 17 L45-90; ckb/verification/src/transaction_verifier.rs:783-808",
      "difficulty": "medium"
    },
    {
      "id": "CI-29",
      "stem": "A lock script consumes about 800,000,000 cycles. The developer notes that the consensus block limit is 3,500,000,000 cycles, yet a default-configured node rejects the transaction with ExceededMaximumCycles: expect cycles <= ... What is the correct reading?",
      "options": [
        "The node is wrong: consensus allows up to 3.5e9 cycles per transaction, so this is a bug to report.",
        "The transaction exceeds the 512,000-byte pool size limit; cycles are reported because the size check is implemented in the VM.",
        "Consensus caps only the block (3.5e9 cycles, 597,000 bytes). The rejection is tx-pool policy: max_tx_verify_cycles in ckb.toml, default 20 x 3,500,000 = 70,000,000 cycles. The transaction is consensus-valid and would be accepted by a node configured with a higher limit, but is practically unusable at 800 M.",
        "The script was deployed as a debug build; release builds always fit in the limit."
      ],
      "answer": 2,
      "kc_ids": [
        "KC-B4",
        "KC-D3"
      ],
      "distractor_classes": [
        12,
        12,
        null,
        12
      ],
      "distractor_sources": [
        "https://github.com/nervosnetwork/ckb/issues/2037",
        "https://talk.nervos.org/t/whats-the-max-size-and-max-cycles-of-a-ckb-tx/7167",
        null,
        "https://github.com/ckb-js/lumos/issues/579"
      ],
      "source": "ckb/util/app-config/src/legacy/tx_pool.rs:14; ckb/spec/src/consensus.rs:70-84; RFC 14 L21-23; ckb/script/src/error.rs:12-43",
      "difficulty": "medium"
    },
    {
      "id": "CI-30",
      "stem": "A token issuer creates an sUDT whose owner lock (the 32-byte hash in the type args) is an anyone-can-pay lock with the issuer's pubkey hash and no minimums. Mallory, who has no key, builds a transaction that includes one of the issuer's ACP cells as an input (with an empty witness, satisfying the ACP pairing rules) and creates new sUDT cells with a large amount. What does the sUDT type script do?",
      "options": [
        "Rejects it: owner mode requires the owner's signature, which Mallory cannot produce.",
        "Rejects it: ACP cells are ordinary secp256k1 cells for ownership purposes and cannot be consumed without a signature.",
        "Rejects it because the sUDT script also checks cell_deps for the issuer's authorisation.",
        "Accepts it: sUDT owner mode is satisfied by any input whose lock hash equals the owner lock hash, and the ACP lock lets anyone consume such a cell without a signature (as long as the paired output keeps the ACP rules), so Mallory can mint. Issuers must not use a lock with a no-signature path as the owner lock."
      ],
      "answer": 3,
      "kc_ids": [
        "KC-J1",
        "KC-J2"
      ],
      "distractor_classes": [
        14,
        14,
        10,
        null
      ],
      "distractor_sources": [
        "https://talk.nervos.org/t/acp-lock-check-onwer-mode/6121",
        "https://talk.nervos.org/t/acp-lock-check-onwer-mode/6121",
        "https://talk.nervos.org/t/ckb-udt/3805",
        null
      ],
      "source": "RFC 25 L79-102 Rule 5; RFC 26 L38-66; catalogue class 14 #2",
      "difficulty": "hard"
    }
  ]
}
```
