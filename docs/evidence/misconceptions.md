# CKB developer misconception catalogue

**Compiled:** 2026-10-15
**Purpose:** real, unedited places where developers got Nervos CKB wrong, classified by error type and ranked by how often each type showed up. Every instance below links to a page that was actually opened during this pass; quotes are verbatim or marked as paraphrase.

## Coverage

| Source | What was scanned | Opened and read |
|---|---|---|
| `ckb-js/lumos` issues (open + closed) | all 170 issue titles (7 list pages) | 33 issues |
| `ckb-devrel/ccc` issues | all 80 issue titles (4 pages) | 28 issues |
| `nervosnetwork/ckb-std` issues | all 20 issue titles | 9 issues |
| `nervosnetwork/ckb-sdk-js` issues | all 45 issue titles (2 pages) | 17 issues |
| `nervosnetwork/ckb-sdk-rust` issues | all 32 issue titles (2 pages) | 4 issues |
| `ckb-devrel/offckb` issues | all 63 issue titles (3 pages) | 8 issues |
| `nervosnetwork/ckb` issues | 28 issues labelled `t:question` + 20 issues matching `Reject OR rejected OR PoolRejected OR ScriptError OR ValidationFailure` | 8 issues |
| Nervos Talk (talk.nervos.org) | 38 Discourse searches over the error vocabulary below, 591 distinct topic hits triaged by title, mostly in the *Infrastructure* (developer) category | 36 threads |
| Node error strings | `rpc/README.md` of `nervosnetwork/ckb` (RPC error list), `script/src/error.rs`, `verification/src/error.rs`, the `ckb-script-error-codes` site (secp256k1 sighash and multisig pages), docs.nervos.org *Common Script Error Code* and *Debug Script* pages | all |
| RFCs used for "correct concept" | 0008, 0009, 0014, 0017, 0019, 0021, 0022, 0023, 0024, 0025, 0026, 0029, 0032, 0036, 0042, 0049, 0050, 0051 (raw text from `nervosnetwork/rfcs`) | all |

Totals: 458 GitHub issue titles scanned, 107 issues opened; 591 Talk topics triaged, 36 opened. 105 instance records below (a handful of URLs are filed under two classes because the thread contains two distinct mistakes; they are marked "also in").

Method notes. GitHub's API was not reachable from this session, so issue lists and bodies were read from the github.com HTML pages; Talk threads were read via the Discourse JSON API and HTML pages. Only question/bug/"how do I" threads were kept; feature requests, CI, packaging and install problems were dropped unless they encode a CKB-model misunderstanding. Searches on Talk used: transaction rejected, capacity not enough, occupied capacity, lock script type script, witness signature, cell dep, since, cycles, molecule, type id, anyone-can-pay, omnilock, change cell fee, outputs_validator, script error, ValidationFailure, Resolve(, dead cell, Unresolvable, testnet address, code_hash, hash_type, immature, InsufficientCellCapacity, PoolRejectedTransactionByMinFeeRate, xudt, sudt amount, ckb-cli error, lumos error, deploy script, ExceededMaximumCycles, DataHash, ckb_std, syscall, blake2b, OutPoint, Overflow.

## Ranked table of error classes

| Rank | Class | Instances | The misconception (one sentence) | The correct concept (one sentence) | Defined by |
|---|---|---|---|---|---|
| 1 | Molecule serialisation / byte-layout errors | 12 | Bytes are "just data": a struct can hold a variable field, an optional zero is the same as absent, a successful decode means the bytes were valid, `Byte32` needs unpacking, the sUDT amount is a u64, a JSON hex number is the same thing as serialized bytes. | Molecule is canonical and strict: `struct` is fixed-size, `table`/`vector` carry offsets that must be verified, `Opt` of a present value still encodes the value, numbers are little-endian in cells but big-endian hex in JSON-RPC, sUDT amount is a 16-byte u128 in the first 16 bytes of cell data. | RFC 0008 Serialization; RFC 0025 Simple UDT; docs.nervos.org common-script-error-code (`CKB_INVALID_DATA`, `MOL2_ERR_*`) |
| 2 | Capacity miscalculated / occupied capacity vs capacity | 11 | "The balance is sufficient" means the transfer must work; capacity is just a balance and any positive change amount can be a cell. | Every cell must satisfy `occupied(cell) <= capacity`; a secp256k1 cell occupies 61 CKB (8 capacity + 33 lock script + 20 args), a UDT cell about 142 CKB, so sends, change and UDT change all need a whole extra cell's worth of capacity. | RFC 0022 Transaction Structure ("occupied(cell) <= cell's capacity"); RFC 0019 Data Structures |
| 3 | Change cell / fee math | 11 | Fee is a fixed number, is independent of cycles, can be deducted from an output that is already at its minimum, or can be computed from a node RPC that always answers. | `fee = sum(inputs) - sum(outputs)`, must be >= `min_fee_rate * size/1000` where size is serialized size (+4 bytes), miners also weigh cycles; on an empty devnet `get_fee_rate_statistics` returns `null`; reused output objects corrupt the input sum ("Malformed Overflow transaction"). | ckb `rpc/README.md` (`PoolRejectedTransactionByMinFeeRate` = `fee / (1000 * tx_serialization_size_in_block_in_bytes)`); RFC 0014 VM Cycle Limits |
| 4 | CKB-VM memory / toolchain / syscall semantics (added) | 9 | A script is "just a program": debug/alloc layout, stack use, atomics or `load_cell_data` sizes don't matter; `Source::GroupInput` index is the absolute input index. | CKB-VM enforces W^X (`MemWriteOnExecutablePage`), fixed memory (`InvalidPermission` on stack exhaustion), no atomics on VM v2 without `lower-atomic`; syscalls return `LengthNotEnough` with the real length so you load partially; group sources are virtual arrays re-indexed from 0. | RFC 0009 VM Syscalls; RFC 0049 CKB-VM version 2; RFC 0050 VM Syscalls 3; RFC 0022 ("CKB_SOURCE_GROUP_INPUT" section) |
| 5 | Cell deps missing / wrong / dead (`Resolve failed`) | 8 | If my signature or script logic is right the node will run it; cell deps are a constant I can copy from a doc; a dep group is interchangeable with the code cell. | The node resolves every input, cell dep and header dep before any script runs (`TransactionFailedToResolve`, `Unknown(OutPoint)`, `Dead(OutPoint)`); a `type`-referenced dep is found by type hash, so hard-coded outpoints rot; multisig needs the dep group (secp data) *and* the code cell. | RFC 0022 Transaction Structure (cell_deps, dep groups, code locating); RFC 0029 multiple matches on identical code; ckb `rpc/README.md` error -301 |
| 6 | Transaction does not reflect the state-transition model (thinking in accounts / contracts) | 8 | There is a contract to "call" with an ABI, an address balance to debit, and the node tracks which of my coins I already spent. | A transaction destroys live cells and creates new ones; scripts only verify; the builder must choose inputs and track pending/dead cells off-chain; an OutPoint, not an address, identifies an output; a rejected tx leaves nothing on chain. | RFC 0002 CKB (cell model); RFC 0022 Transaction Structure; RFC 0019 Data Structures |
| 7 | Witness layout / signing wrong | 7 | Signatures go in `witnesses` one per key; the witness can carry anything; unsigned/garbage witnesses fail loudly with a signature error. | Inputs are grouped by lock script, one `WitnessArgs.lock` signature per group covering tx hash + all witnesses of the group; ACP inputs' witness is excluded; witness over 32K fails (-22); SDK and script versions must agree (-2, -31). | RFC 0022 (witnesses, grouping); RFC 0024 Genesis Script List; `ckb-script-error-codes` secp256k1 pages (-1, -2, -3, -22, -31) |
| 8 | Type ID / type-script args / script identity | 7 | Re-deploying "the same contract" updates it; a script is identified by name; type args can be any length; `flags = 0` xUDT is still xUDT. | Code is addressed by hash; only a Type ID type script makes a code cell upgradable in place; sUDT args are the 32-byte owner lock hash; xUDT with flag 0 degrades to sUDT; two scripts cannot each embed the other's full hash. | RFC 0022 ("Type ID" section); RFC 0025 Simple UDT; RFC 0032/0051 hash types |
| 9 | Script version / `hash_type` / CKB2021 vs CKB2023 | 5 | `hash_type` is just `data` or `type`; `data1`/`data2` are exotic and tools need not model them; the right hash type is cosmetic. | `hash_type` selects both lookup (data hash vs type hash) and VM version: `data`=v0, `type`=latest, `data1`=v1, `data2`=v2 (encoded 0,1,2,4); wrong `hash_type` gives `InvalidCodeHash`/`ScriptNotFound`. | RFC 0032 CKB-VM Version Selection; RFC 0051 CKB2023 (`data2` = 4) |
| 10 | Lock vs type confusion / cells with a type script used as plain CKB | 4 | Any live cell of mine is spendable capacity; a cell could carry several locks; "I received CKB" without checking `type`. | Lock answers *who may spend*, type answers *what the data may become*; a cell has exactly one lock and at most one type; a plain-CKB receive check is `type == null`; DAO/UDT cells must be filtered out of capacity collection. | RFC 0022; RFC 0019; RFC 0023 Nervos DAO; RFC 0025 |
| 11 | `since` misread / maturity | 4 | `since` is a transaction-level timestamp; a withdrawal can be sent as soon as it is built; `since` can be set after signing. | `since` is per input, encodes absolute/relative block, epoch or timestamp, is part of the signed hash, and the pool rejects an immature tx until the condition holds (DAO phase 2, multisig timelocks); header-dep immaturity was removed by RFC 0036. | RFC 0017 Transaction Since Precondition; RFC 0023 DAO; RFC 0036 |
| 12 | Cycles / size limits exceeded | 4 | The consensus block limit is the per-transaction limit; a debug build is deployable. | A node caps a single tx at `max_tx_verify_cycles` (default 70M) and 512,000 bytes for pool admission, below the 3.5 billion cycle / 597,000 byte block limits. | RFC 0014 VM Cycle Limits; ckb `script/src/error.rs` (`ExceededMaximumCycles`) |
| 13 | Testnet vs mainnet address / code hash / per-network script version | 4 | Addresses and outpoints are network-independent; the same script bytes exist at the same version on both networks. | `ckt`/`ckb` prefixes and the predefined config (`TESTNET`/`MAINNET`) must match the RPC; cells and deployed script versions differ per chain. | RFC 0021 CKB Address Format; RFC 0024 Genesis Script List |
| 14 | Anyone-can-pay / Omnilock / multisig args | 3 | ACP cells behave like normal secp cells for owner checks; Omnilock auth flags are fixed; multisig args are 20 bytes. | ACP unlocks with an empty witness, so "owner lock appears in inputs" is not an owner proof; Omnilock defines an extensible flag table (18 = BTC/ETH auth added 2024); multisig args = 20-byte blake160 of the multisig script + optional 8-byte since (28 bytes). | RFC 0026 Anyone-Can-Pay; RFC 0042 Omnilock; RFC 0024 |
| 15 | Nervos DAO rules | 3 | DAO is a normal type script: any lock change is fine on withdraw, header is fetched by tx hash. | DAO withdraw must keep lock size (free capacity drives the reward), phase-2 is gated by `since`, header deps are block hashes (`get_transaction_proof` then `get_header`). | RFC 0023 Deposit and Withdraw in Nervos DAO |
| 16 | Indexer / query semantics | 3 | `get_cells`/`findCells` with a script filter matches exactly and immediately. | The indexer's `filter.script` is prefix match (`script_search_mode`), legacy `index_lock_hash` had to be built from block 0; balance is the sum of matching live cells. | ckb `rpc/README.md` indexer section |
| 17 | Key / args / address confusion | 2 | `lock_arg` is a private key; "parse" an address returns a string. | `lock_arg` is blake160(pubkey), 20 bytes; private key is 32 bytes; address = bech32m(Script). | RFC 0021; RFC 0024 |
| 18 | `outputs_validator` rejection | 0 | — | `send_transaction` defaults to `passthrough`; `well_known_scripts_only` rejects outputs whose lock is not secp256k1/multisig/ACP/omnilock-whitelisted (-1102). | ckb `rpc/README.md` (`PoolRejectedTransactionByOutputsValidator`) |
| 19 | Data vs args placement | 0 direct | — | Public key / configuration conventionally goes in `script.args`, variable state in cell data, signatures in witnesses; the lock may choose otherwise. Related mistakes surfaced inside classes 1 and 8 (sUDT amount in data, owner hash in args). | RFC 0022 ("public key information can be stored in the args field") |

Counting rule: an instance is one thread in which one developer demonstrably held the belief or hit the error; maintainer-filed bugs are included only when the maintainer reproduces a user-facing wrong assumption (e.g. the ccc hex bug). Threads that contain two distinct mistakes are listed under both classes and marked.

## 1. Molecule serialisation / byte-layout errors (12)

1. https://github.com/ckb-js/lumos/issues/539 — phroi put a `byteVecOf` string codec as `args` inside a `struct` and got "Type 'BytesCodec<string, string>' is not assignable to type 'FixedBytesCodec'". Correct: `struct` is fixed-size; dynamic fields need `table`, or a split fixed+bytes codec (homura's answer cites RFC 0008).
2. https://github.com/ckb-js/lumos/issues/548 — ShookLyngs: `acp.prepareSigningEntries` "just unpacks the whole `cell.data`" and failed on sUDT cells carrying extra data. Correct: sUDT amount is the first 16 bytes (`Uint128LE`), extra data is allowed (fixed in PR #549).
3. https://github.com/ckb-devrel/ccc/issues/204 — gpBlockchain: `Uint8Opt.encode(0)`, `BoolOpt.encode(false)`, `StringOpt.encode("")` returned empty arrays. Correct: an `Opt` of a present value encodes the value; only `undefined` is empty.
4. https://github.com/ckb-devrel/ccc/issues/199 — XuJiandong: ccc molecule had no "compatible" mode, Rust has `from_compatible_slice`. Correct: Molecule tables may be decoded in compatible mode that tolerates extra trailing fields; strict by default.
5. https://github.com/ckb-devrel/ccc/issues/569 — phroi: "Molecule table and dynvec decoders accept invalid offsets"; decoding gave `{ a: undefined, b: 0 }` with no error. Correct: offsets must be monotonically increasing and within total size; a decode that returns a value is not proof the bytes are valid (Rust verifier rejects).
6. https://github.com/ckb-devrel/ccc/issues/126 — ashuralyk: `unpackToRawClusterData(ccc.bytesFrom(packed))` threw "Cannot unpack ClusterData, no matching molecule:" while the hex-string form worked. Correct: union codecs must dispatch identically on bytes and hex (fixed in #127).
7. https://github.com/nervosnetwork/ckb-std/issues/85 — phroi tried `.unpack()` on `load_header(...).raw().dao()` → "no method named `unpack` found for struct `Byte32`". Correct: `Byte32` is already raw bytes; use `as_slice()` and `u64::from_le_bytes` on bytes 8..16 for `accumulated_rate`.
8. https://github.com/nervosnetwork/ckb-sdk-rust/issues/105 — xcshuan: `add_output(..., sudt_amount: u64)` "should be a 128-bit unsigned integer". Correct: RFC 0025 amount is a u128 (16 bytes LE).
9. https://talk.nervos.org/t/dao-withdraw-phase-1-error-code/4783 — zhixian got `Script: ValidationFailure(-4)` building DAO withdraw phase 1; root cause in their own words "data 位数不对，没有补0" (data had the wrong length, missing zero padding). Correct: DAO cell data is exactly 8 bytes LE block number; -4 is `ERROR_SYSCALL` in `dao.c`.
10. https://talk.nervos.org/t/ckb-c-stdlib-molecule/5720 — LeePanda: "猜测是对Capacity的管理库" (guessed molecule is a capacity-management library). Correct: Molecule is CKB's canonical serialization system (RFC 0008).
11. https://talk.nervos.org/t/what-information-is-contained-in-the-witness-of-a-cellbase-cell/8316 — keith's team hand-parsed cellbase witness bytes by offset. Correct: it is a Molecule `CellbaseWitness { lock: Script, message: Bytes }` table from `blockchain.mol`.
12. https://github.com/ckb-devrel/ccc/issues/316 — ccc's `numToHex` started emitting padded hex; the node answered "Invalid params: Invalid Uint64 0x00: with redundant leading zeros." Correct: JSON-RPC numbers are minimal big-endian hex (`0x0`), while cell/molecule numbers are little-endian bytes; the two encodings are not interchangeable.

## 2. Capacity miscalculated / occupied capacity vs capacity (11)

1. https://github.com/nervosnetwork/ckb-sdk-js/issues/364 — arch0x: a 6000 CKB cell, transfer of 34.2454 CKB fails with `{"code":-3,"message":"Transaction(InsufficientCellCapacity)"}`; "the balance is sufficient". Keith-CY: a secp256k1 cell needs 61 CKB (8 + 33 + 20 bytes).
2. https://github.com/nervosnetwork/ckb-sdk-js/issues/402 — arch0x again: "the balance is sufficient, but the transfer fails" and proposes `if (inputCapacity >= costCapacity + 61)`. Correct: change must itself be a valid >= 61 CKB cell or be dropped into the fee.
3. https://github.com/nervosnetwork/ckb-sdk-js/issues/390 — cool007zqw: 100 CKB in, 70 out "leaves about 30 CKB for change" and expected "Insufficient Cell Capacity". Keith-CY: the SDK already computes `costCapacity = target + fee + minChange`.
4. https://github.com/nervosnetwork/ckb-sdk-js/issues/588 (also in class 13) — zhb666 with 65 CKB could not send 62: "To send 62 CKB, the wallet needs 62 + 61 + fee CKB, or it must send its full balance".
5. https://talk.nervos.org/t/insufficientcellcapacity/3770 — LanfordCai: input 81 CKB, change 0.996 CKB → `Transaction(InsufficientCellCapacity)`; asked "最小 ... 是 53 CKB?" keith: "用默认的 lock, 一个 Cell 最小的 Capacity 要求为 61CKB".
6. https://talk.nervos.org/t/topic/1602 — zhangali asked the minimum balance; early answers said ~10 CKB for mandatory fields, thewawar corrected to ~40 CKB of fields and ~61 CKB for a secp256k1 cell: "转账转移的是 Capacity，而非可用 Capacity" (transfers move capacity, not free capacity).
7. https://github.com/ckb-devrel/ccc/issues/364 — radiiplus set 256 CKB for 256 bytes of data and got `InsufficientCellCapacity(Outputs[0]): expected occupied capacity (...) <= capacity (...)`; believed non-zero capacity skipped the check. Correct minimum 8 + 33 + 20 + 256 = 317 CKB.
8. https://github.com/ckb-js/lumos/issues/435 — IronLu233 called `sudt.issueToken` three times and got "Not enough capacity in from infos!" (two calls worked). Correct: each sUDT output is its own ~142 CKB cell.
9. https://github.com/ckb-js/lumos/issues/162 — Leon-Africa: what does "Not enough capacity in from infos!" mean; assumed "from" is "the sending account". Correct: capacity is collected from live cells of the `fromInfos` locks and must cover outputs + change + fee.
10. https://github.com/ckb-devrel/ccc/issues/214 — rink1969: transferring 0.5 UDT from a 3-UDT cell fails with "not enough ckb"; "Why got an error related to CKB when transfer UDT?" Correct: the 2.5 UDT change needs a new 142 CKB cell.
11. https://talk.nervos.org/t/how-many-ckb-bytes-needed/5668 — x777 asked how much CKB a project needs; jm9k: "1 byte of data storage requires 1 CKByte", a 17–20k script needs 17–20k CKB, returned on removal.

## 3. Change cell / fee math (11)

1. https://github.com/ckb-js/lumos/issues/705 — qieman computed `(tx_size + 4) * feeRate / 1000` and asked how to send *all* balance. homura: subtract the fee from the receiver output, `payFeeByFeeRate(txSkeleton, [receiverAddr], feeRate)`.
2. https://github.com/ckb-js/lumos/issues/523 — phroi: "what's the best way to choose a mining fee?" homura: `tx_pool_info` min, `get_fee_rate_statistics` mean/median, weight = max(size, cycles*bytes_per_cycle).
3. https://github.com/ckb-js/lumos/issues/340 — zhb666 hard-coded `neededCapacity = amount + 100000` shannons and `outputs[1].capacity = collected - needed`; mainnet rejected. homura: "you set the wrong capacity into `outputs[1]`".
4. https://talk.nervos.org/t/ckb-sdk-js-2/3893 — Yann: balance 200, how to send "199.999 全部发送"; keith: `changeThreshold: BigInt(0)` so no change cell is forced.
5. https://talk.nervos.org/t/how-to-calculate-transaction-fee/4068 — kristieguo: fee for multi-input/output tx; cool007zqw "fee = total input - total output"; jjy: 1000 shannons/KB min, 597-byte 2-in-2-out tx needs 601 shannons, cycles-heavy txs need more; thewawar: DAO withdraw adds reward to the input side.
6. https://github.com/nervosnetwork/ckb/issues/2218 — lishuailibertine called `estimate_fee_rate` and got "have been deprecated"; doitian: size × min fee rate is enough when the pool is empty.
7. https://github.com/nervosnetwork/ckb/issues/1438 — ruanqunfeng: "How much should the fee be set?" doitian: miners select by fee; no fixed fee.
8. https://github.com/ckb-devrel/ccc/issues/557 — phroi: `completeFeeChangeToOutput` reports success with `actual fee=0` because fee was subtracted from a 61 CKB output that signer prep normalized back up. Correct: an output cannot go below occupied capacity, so the fee must come from elsewhere.
9. https://github.com/ckb-devrel/ccc/issues/570 — LusoCryptoLabs reused an input's `cellOutput` object for a larger output; the node answered `PoolRejectedMalformedTransaction: Malformed Overflow transaction` because the input's capacity object had been mutated too. Correct: inputs and outputs are distinct values; outputs > inputs is an overflow, not a fee.
10. https://github.com/ckb-devrel/ccc/issues/269 — gpBlockchain on a fresh devnet: `completeFeeBy` threw "Cannot destructure property 'mean' of 'object null'" because `get_fee_rate_statistics` returns `null` with no history.
11. https://github.com/nervosnetwork/ckb-sdk-rust/issues/42 — TheWaWaR: "fee calculation only consider transaction size, we must also consider transaction cycles cost" (RFC 0014).

## 4. CKB-VM memory / toolchain / syscall semantics (9)

1. https://github.com/nervosnetwork/ckb-std/issues/150 — radiiplus deployed a `ckb-std` 1.1 contract on CKB2023 and got `VM Internal Error: MemWriteOnExecutablePage`; `.rodata` carried a W flag. Correct: VM v2 enforces W^X on loaded segments.
2. https://github.com/nervosnetwork/ckb-std/issues/77 — xcshuan: same `MemWriteOnExecutablePage` only in release builds after upgrading ckb-std 0.14 → 0.15.1; fixed in 0.15.3.
3. https://talk.nervos.org/t/compilation-errors-encountered-when-upgrading-rust-on-chain-script-to-ckb-std-v1-1/10389 — joii2020: `rustc-LLVM ERROR: Cannot select: ... AtomicLoadAdd`; LLVM 22 "no longer supports disabling atomic instructions with `-a`", use `-C passes=lower-atomic`.
4. https://talk.nervos.org/t/invalidpermission/6383 — zzhengzhuo: calling an RSA library several times gave `VM Internal Error: InvalidPermission`; xjd: the function "using up all available stack memory".
5. https://github.com/nervosnetwork/ckb/issues/2102 — timfaner: OpenSSL-based secp256r1 verify script failed with `ParseError`; xxuejie: the VM met an instruction it does not accept, or non-UTF-8 bytes were passed to the debug syscall.
6. https://github.com/nervosnetwork/ckb-std/issues/99 — phroi/XuJiandong: `high_level::load_cell_data` loads the whole cell and can OOM; use the partial-load syscall.
7. https://github.com/nervosnetwork/ckb-std/issues/100 — phroi moved to raw syscalls and contracts "stopped validating completely"; `SysError::LengthNotEnough(actual_len)` is the documented partial-loading protocol (RFC 0009).
8. https://github.com/nervosnetwork/ckb-std/issues/90 — gpBlockchain: `spawn` with bad `inherited_fds` returns `Unknown(6)`; correct mapping is `InvalidFd` (RFC 0050).
9. https://github.com/nervosnetwork/ckb-std/issues/56 — EthanYuan loaded `load_input(index, Source::GroupInput)` and searched the whole tx to recover the absolute index. Correct: group sources are virtual arrays; enumerate `Source::Input` lock hashes and filter by the current script hash.

## 5. Cell deps missing / wrong / dead (8)

1. https://github.com/ckb-devrel/ccc/issues/288 — yixyxiu: transfer to JoyID failed "Client request error TransactionFailedToResolve: Resolve failed" + `Unknown(OutPoint(...))`; the hard-coded JoyID cell dep outpoints were stale.
2. https://github.com/ckb-devrel/ccc/issues/365 — QPClient light client, custom lock: `runtime error: invalid transaction: Error { kind: OutPoint, inner: Unknown(OutPoint(0x...)) }` because the dep's tx had never been fetched into the light client; "there is no warning at the point where `addCellDeps()` is called".
3. https://github.com/ckb-devrel/ccc/issues/531 — LusoCryptoLabs: "A mainnet transaction that needs the JoyID lock's cell deps therefore names cells that no longer exist"; Hanssen0: `Client.getCellDeps` resolves by type ID, so configured outpoints are a starting point only; reporter: "I had verified the value and not the path."
4. https://github.com/nervosnetwork/ckb/issues/4788 — ekko-Huang: 9-of-15 multisig fails with `ValidationFailure: see error code -52`; the genesis multisig had a bug, and switching deps naively gave `ScriptNotFound` / `InvalidDepGroup` until both the old dep group (secp256k1 data) and the new code cell were included.
5. https://talk.nervos.org/t/issues-with-transaction-signing-for-multisig-addresses/8609 (Chinese twin: https://talk.nervos.org/t/topic/8608) — same reporter on Talk: "I have checked and all signatures are correct", could not find -52 in node source. Correct: -52 is the multisig script's own code (`ckb-script-error-codes`), and the fix was cell deps, not signatures.
6. https://github.com/nervosnetwork/ckb-std/issues/47 — jordanmack relays phroi spending hours on `SysError::ItemMissing` "before finding that the header deps had not been added to the transaction correctly".
7. https://talk.nervos.org/t/where-is-the-abi-also-why-is-my-cell-dead/10423 (also in class 6) — xiaomao: `TransactionFailedToResolve: Resolve failed Unknown(OutPoint(...))`, OutPoint `status: unknown`; lesson "The script had not rejected the witness" — resolution happens before any script runs.
8. https://github.com/ckb-js/lumos/issues/515 — phroi knew a dep group "is just a normal cell ... with the data serialized in a specific way" but not how; homura: cell data is a Molecule `OutPointVec`.

## 6. Transaction does not reflect the state-transition model (8)

1. https://talk.nervos.org/t/topic/5042 — hxhx: "我以为有个SDK包，直接调用方法，传值什么的就可以用" (I thought there would be an SDK where you call a method and pass values); stwith: all execution is assembling a transaction whose lock/type scripts the node verifies.
2. https://talk.nervos.org/t/where-is-the-abi-also-why-is-my-cell-dead/10423 (also in class 5) — xiaomao from Ethereum expected "a contract with an ABI to call"; conclusion "A CKB script is not the state. A CKB script is a verifier."
3. https://github.com/nervosnetwork/ckb-sdk-js/issues/475 — sungeunYoon: two quick sends raised a duplicate-transaction error; believed "the same transaction should not be made because the previous cell was used". Keith-CY: `sendTransaction` "is not aware of the status of cells"; "The only way ... is to create a database to track cells you've used."
4. https://github.com/ckb-devrel/ccc/issues/378 — phroi: after a rejection ("Resolve failed Dead(OutPoint(...))", "RBFRejected") the client cache "may then hide inputs that can still be spent and return outputs that do not exist" — treating a sent tx as state.
5. https://github.com/nervosnetwork/ckb/issues/1438 — ruanqunfeng: "How to get output address?" doitian: outputs are referenced by OutPoint (tx hash + index); the address is derived from the lock script.
6. https://talk.nervos.org/t/tx-output-args-code-hash-address/2615 — zhixian: "Tx 的 output 里只有 args 和 code_hash，如何对应到 address？" Correct: address = bech32(Script); there is no account table to look up.
7. https://github.com/ckb-js/lumos/issues/507 — zhangyouxin sent 100 CKB from `aliceAddress` to `aliceAddress` and got an empty skeleton; "if the `fromInfo` contains `aliceAddress`, then `aliceAddress` can't be the receiver" — a self-transfer is not a no-op balance update but a cell rewrite the helper did not model.
8. https://github.com/ckb-devrel/offckb/issues/205 — u2 expected `offckb create --script sudt-script` to produce a working sUDT; RetricSu: "sudt-script is just a name", the script logic must be written.

## 7. Witness layout / signing wrong (7)

1. https://github.com/nervosnetwork/ckb/issues/2306 — Anas Saeed: second tx from the same address failed `CKBInternalError: Script(TransactionScriptError`; "I have calculated signature with same pubkey hash in first transaction". driftluo: -31 = recovered pubkey hash does not match args.
2. https://github.com/nervosnetwork/ckb-sdk-js/issues/443 — liushooter: same raw tx signed by SDK vs CKB Studio gave different witnesses; SDK result → `Script: ValidationFailure(-31)`. Keith-CY: the tx spends an anyone-can-pay cell whose witness must not be included in signing ("fixes the first witness for anyone-can-pay and starts signing at index 1").
3. https://github.com/nervosnetwork/ckb-sdk-js/issues/397 — Wangmmx: "I push each witness from different keys into witnesses, but got an error "InvalidScript(-31)"". ashchan: group inputs by key, sign each group.
4. https://github.com/nervosnetwork/ckb-sdk-js/issues/383 — Wangmmx: example unchanged except keys → `Script(ValidationFailure(-2)`; cause: "The signature has changed in v0.24" (witness format changed with the node).
5. https://github.com/nervosnetwork/ckb/issues/1082 — kellyshang: 400 generated txs, from index 233 on `ValidationFailure(-3)`, `(-2)`, `VMError(OutOfBound)`; doitian: witnesses carried unnecessary data beyond the 32K limit of the sighash script.
6. https://talk.nervos.org/t/topic/1883 — shooter's batch transfer failed `InvalidTx(ScriptFailure(ValidationFailure(-2)))`; the posted JSON has empty `witnesses` and the code never used the result of `tx.sign(...)` (my reading); the working version assigns `sign_tx = tx.sign(...)`.
7. https://talk.nervos.org/t/cellscript-amm-builder-integration-log-from-bootstrap-friction-to-devnet-transactions/10386 — WuodOdhis "had mentally equated 'group index 0' with transaction-global `witnesses[0]`", and wrapped entry-witness bytes in `WitnessArgs.input_type` by default; ArthurZhang corrected both.

## 8. Type ID / type-script args / script identity (7)

1. https://github.com/ckb-js/lumos/issues/638 — phroi: "how to deploy with Lumos a L1 script that will be referenced by **Type**?" Answer: `generateDeployWithTypeIdTx` (PR #639).
2. https://github.com/ckb-js/lumos/issues/728 — SpectreMercury needed "Generate a unique Type ID" and a cell "keeping it immutable over the cell's lifecycle"; answered with the Type ID example (PR #731).
3. https://github.com/ckb-devrel/offckb/issues/150 — rink1969: redeploy of a changed contract "a new contract was deployed instead of the existing one being upgraded" though `enable_type_id` was on; RetricSu: upgrade needs explicit `--type-id`, otherwise a data-hash deploy is a new cell.
4. https://talk.nervos.org/t/mint-sudt-via-contract/4931 — huwenchao: lock args need the type hash and type args need the lock hash, "there will be a cycle dependency"; resolved by comparing `code_hash`/`args`/`hash_type` fields instead of full script hashes.
5. https://github.com/ckb-devrel/offckb/issues/456 — offckb's own `udt issue --kind sudt` "truncated the 32-byte issuer lock script hash to 20 bytes" and on a real node "failed with `error -1`"; RFC 0025 expects the 32-byte owner lock hash in args.
6. https://talk.nervos.org/t/xudt/6998 — 2FEe9Zk8: the only example's "xudt flag为0，本质是sudt" (flag 0 is essentially sUDT); xjd pointed to the xudt_rce unit tests.
7. https://github.com/ckb-devrel/offckb/issues/517 — offckb refused `udt destroy` of the whole balance: "Destroying the entire UDT balance may be rejected by the UDT script"; reporter showed sUDT/xUDT scripts allow burning everything (a zero-amount cell remains valid). A tool-level misreading of RFC 0025's "sum(inputs) >= sum(outputs)" rule.

## 9. Script version / hash_type / CKB2021 vs CKB2023 (5)

1. https://github.com/ckb-js/lumos/issues/551 — homura: "the `data2` should be `0b00000100` instead of `0b00000011`" (data2 = 4, not 3; RFC 0051).
2. https://github.com/ckb-js/lumos/issues/563 — gpBlockchain: config-manager rejected `data2` (`hashType !== "type" && !== "data" && !== "data1"`).
3. https://github.com/ckb-js/lumos/issues/498 — phroi: "`Confing.json` should accept `data1` scripts, but `validateConfig` does not validate `data1`".
4. https://github.com/nervosnetwork/ckb-sdk-js/issues/645 — gpBlockchain: `addressToScript` on a data2 address → "'0x4' is not a valid hash type" (check allowed only values up to 2).
5. https://github.com/nervosnetwork/ckb-sdk-js/issues/443 (also in class 7) — Keith-CY: a test tx signed with Keyper got `Script: InvalidCodeHash` because the lock's `hashType` for code hash `0x86a1c6...` "should be `type`, not `data`".

## 10. Lock vs type confusion / typed cells consumed as plain CKB (4)

1. https://github.com/ckb-js/lumos/issues/279 — jpeersyst: DAO deposit via common-scripts injected inputs whose type was the DAO script; cells that "can not be used to deposit in the DAO". Correct: capacity collection must query `type: "empty"`.
2. https://github.com/ckb-js/lumos/issues/526 — doitian: the secp256k1 `transfer` "burned SUDT cells to supply capacity"; wanted separate UDT change and CKB change cells; homura: use the `secp256k1.Collector` (empty type) and `sudt.transfer`'s `capacity` parameter.
3. https://talk.nervos.org/t/ckb-udt/3805 — LanfordCai: how to verify a received asset is CKB and not a UDT; quake: accept only outputs with `type == null`; checking `cell_deps` is unnecessary because an unverifiable tx cannot be on chain.
4. https://talk.nervos.org/t/would-it-be-possible-to-make-a-cell-contains-more-than-one-type-and-lock-and-use-pre-set-behaviour-to-share-the-data/5898 — LycrusHamster asked for several locks and types per cell; xxuejie: one lock, at most one type; chained locks approximate composition.

## 11. `since` misread / maturity (4)

1. https://github.com/nervosnetwork/ckb-sdk-js/issues/598 — zhb666 built the DAO withdraw right after phase 1 and was rejected; Keith-CY: "the transaction is immature because of the since requirement", wait for the epoch in `since`.
2. https://github.com/ckb-devrel/ccc/issues/589 — phroi: the multisig signer "signs the inputs with `since` 0, so the node rejects the transaction"; "setting `since` after signing doesn't help, because the signature covers it".
3. https://talk.nervos.org/t/since/4740 — zhixian: why is `since` per input rather than per transaction; jjy: `since` describes when a *cell* can be unlocked, different unlock paths need different values (BIP-68 lineage).
4. https://github.com/ckb-js/lumos/issues/63 — TheWaWaR: lumos "can't generate immature transaction" (header deps on immature headers); closed when RFC 0036 removed the header-dep immature rule.

## 12. Cycles / size limits exceeded (4)

1. https://github.com/nervosnetwork/ckb/issues/2037 — timfaner: a 0.8 billion cycle lock, `MAX_BLOCK_CYCLES==3.5 billion`, yet `ExceededMaximumCycles`; jjyr: the per-tx `max_tx_verify_cycles` in `ckb.toml` is separate from the block limit.
2. https://github.com/ckb-js/lumos/issues/579 — Xcodes-chain: deploying a 6,587,624-byte auth contract → `RangeError: Maximum call stack size exceeded`; homura: exceeds `MAX_BLOCK_BYTES` 597,000; release build was 51,144 bytes.
3. https://talk.nervos.org/t/whats-the-max-size-and-max-cycles-of-a-ckb-tx/7167 — doitian: 512,000 bytes and 3.5 billion cycles; "The 512,000 limit is only for txs in pool".
4. https://talk.nervos.org/t/whats-the-max-size-and-max-cycles-of-a-ckb-block/7166 — 597,000 bytes / 3.5 billion cycles per block.

## 13. Testnet vs mainnet address / code hash / per-network script version (4)

1. https://github.com/ckb-js/lumos/issues/727 — qieman: `helpers.parseAddress("ckt1...")` → "Invalid checksum for ckt1qr....."; fix `{ config: config.TESTNET }`.
2. https://github.com/nervosnetwork/ckb-sdk-js/issues/588 (also in class 2) — Keith-CY: the `Unknown(Outpoint...` error means "The cell the reporter used existed on testnet, so it could not be found on mainnet"; the indexer was never pointed at mainnet.
3. https://talk.nervos.org/t/pw-core-2/5466 — taurenshaman: a `ckb...` recipient errored; johnz_lay2: testnet accepts only `ckt`, mainnet only `ckb`.
4. https://talk.nervos.org/t/pw-core-1/5632 — taurenshaman: `ValidationFailure(-1)` on mainnet only; johnz_lay2: the Aggron pw-lock had a new witness format (chain-type flag) that the mainnet pw-lock did not have yet; use the stable pw-core on mainnet.

## 14. Anyone-can-pay / Omnilock / multisig args (3)

1. https://github.com/ckb-js/lumos/issues/717 — qieman: `common.transfer` from an omnilock address → "Unsupported flag: 18, please check if the script.args is expected"; Omnilock auth flag 18 added in PR #718.
2. https://talk.nervos.org/t/acp-lock-check-onwer-mode/6121 — orange-xc: if the owner is an ACP lock, "这种Owner判定将完全失去作用" (the owner check loses all effect) because ACP unlocks with an empty witness; xxuejie: a token issuer must ensure its owner lock does not support ACP.
3. https://github.com/ckb-js/lumos/issues/101 — katat queried the multisig lock (`0x5c5069eb...`) with `argsLen: 20`; classicalliu: "`argsLen` should be `28` here" (20-byte hash + 8-byte since).

## 15. Nervos DAO rules (3)

1. https://github.com/ckb-devrel/ccc/issues/222 — tea2x: "The lock script size of deposit cell at index 0 does not match the withdrawing cell"; believed RFC 0023 had no such rule. Hanssen0: it is enforced by the node; a lock-size change changes free capacity and the reward.
2. https://github.com/ckb-js/lumos/issues/504 — phroi called `rpc.getHeader(txHash)` → `null`; `get_header` takes a block hash; use `get_transaction_proof` to find the block, then read `header.dao`.
3. https://talk.nervos.org/t/safe-pal-portal-wallet-server-error-code-302-validationfailure-code-31/7900 — ckb30: DAO withdraw via SafePal/PortalWallet failed `-302 ... ValidationFailure: see error code -31`; never resolved beyond "keep 62 CKB outside the DAO", network choice, and switching wallets.

## 16. Indexer / query semantics (3)

1. https://talk.nervos.org/t/cell/4078 — chenbingqian: `get_live_cells_by_lock_hash` returned `[]`; thewawar: `index_lock_hash` must be called first and "默认是从 tip 开始索引" (indexes from tip by default), so start from `0x0`.
2. https://github.com/ckb-devrel/ccc/issues/515 — phroi: `completeInputsByUdt` "can add and burn a foreign UDT cell whose type args extend the target args" because the RPC `filter.script` is prefix-only.
3. https://github.com/ckb-devrel/ccc/issues/220 — Alive24: how to get an RGB++/xUDT balance; answer: "find cells with the type and lock script, and sum them".

## 17. Key / args / address confusion (2)

1. https://talk.nervos.org/t/developer-training-course-labs-questions/5919 — x777 used `const privateKey = "0x47d2d74c96ea6aa9205e68cd75597a02ac4b072f"` (their `lock_arg`) and got `TotalSizeNotMatch("Byte32Reader", 32, 36)`; jm9k: "You have put your lock_arg in the private key area."
2. https://github.com/ckb-js/lumos/issues/73 — tspoff kept forgetting which way `generateAddress`/`parseAddress` go ("generating an address takes a Script as input, and parsing an address returns a Script"); aliases `scriptToAddress`/`addressToScript` added.

## 18. `outputs_validator` rejection (0 found)

No developer thread in the scanned repos or Talk searches reported `PoolRejectedTransactionByOutputsValidator (-1102)`. The node's own definition (ckb `rpc/README.md`): `send_transaction(tx, outputs_validator)`, default `"passthrough"`; "If you really want to send transactions with advanced scripts, please set `outputs_validator` to "passthrough"." Keep the class for the curriculum, but it is not a frequent field error today.

## 19. Data vs args placement (0 direct)

No thread asked "should this go in data or args" in those words. The closest real mistakes are already filed elsewhere: sUDT amount read from the wrong byte range (class 1, lumos #548), owner lock hash truncated in args (class 8, offckb #456), DAO data wrong length (class 1, Talk 4783). RFC 0022 states the convention: public key in `args`, signature in `witnesses`, and "the lock script can choose a different convention".

## Node error strings worth teaching against (opened sources)

- RPC: `TransactionFailedToResolve (-301)` "Failed to resolve the referenced cells and headers used in the transaction, as inputs or dependencies"; `TransactionFailedToVerify (-302)`; `PoolRejectedTransactionByOutputsValidator (-1102)`; `PoolRejectedTransactionByMinFeeRate (-1104)`, fee rate `fee / (1000 * tx_serialization_size_in_block_in_bytes)`; `PoolRejectedDuplicatedTransaction (-1107)`; `PoolRejectedMalformedTransaction (-1108)`; `PoolRejectedTransactionBySizeLimit (-1110)`; `PoolRejectedRBF (-1111)`; `PoolRejectedInvalidated (-1112)` — https://github.com/nervosnetwork/ckb/blob/develop/rpc/README.md (read as raw file).
- Script layer (`script/src/error.rs`): `ScriptNotFound: code_hash`, `ExceededMaximumCycles: expect cycles <= N`, `MultipleMatches`, `ValidationFailure: see error code {code} on page https://nervosnetwork.github.io/ckb-script-error-codes/...`, `InvalidScriptHashType`, `Invalid VM Version`, `VM Internal Error: ...` (`MemWriteOnExecutablePage`, `InvalidPermission`, `ParseError`, `OutOfBound`).
- secp256k1 sighash/multisig codes (https://nervosnetwork.github.io/ckb-script-error-codes/): -1 argument length, -2 encoding/oversize, -3 syscall load failed, -21 script > 32K, -22 witness > 32K, -31 pubkey hash mismatch ("An invalid signature can also cause this"), multisig -23/-24 since flag/value, -41..-44 multisig args shape, -51 P2SH mismatch, -52 threshold not met. Note that -52 and -4 (DAO `ERROR_SYSCALL`) are *script* codes and never appear in the node source, which confused two reporters above.
- ckb-std / C stdlib (docs.nervos.org common-script-error-code): `CKB_INDEX_OUT_OF_BOUND`, `CKB_ITEM_MISSING`, `CKB_LENGTH_NOT_ENOUGH`, `CKB_INVALID_DATA` "Error in molecule serialization", `MOL2_ERR_OFFSET`, `MOL2_ERR_TOTAL_SIZE`, spawn errors `CKB_INVALID_FD`, `CKB_MAX_VMS_SPAWNED`.

## Gaps and caveats

- GitHub search across repos was unavailable; coverage is per-repo issue lists plus the two filtered `nervosnetwork/ckb` lists. PR threads and GitHub Discussions were not scanned.
- Talk's Discourse API rate-limited bulk JSON downloads; the 36 threads above were read individually. Chinese threads are quoted in the original with a bracketed translation.
- Counts rank *reported* frequency in public bug trackers and the forum, which over-represents SDK users (lumos, ccc, ckb-sdk-js) and under-represents on-chain script authors, whose mistakes mostly surface in ckb-std and Talk.
- Many ccc and ckb-std records are maintainer-quality bug reports (phroi, LusoCryptoLabs, gpBlockchain) rather than beginner confusion; they are kept because each one documents a concrete wrong assumption about CKB semantics that a learner would also make.
