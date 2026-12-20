# 02 — Knowledge-component map for CKB script and transaction builders

Sourced from the protocol's primary definitions, not from tutorials. Every claim below cites either an RFC (path, line numbers and section anchor inside the `rfcs` clone) or a file path, line range and symbol in the `ckb`, `ckb-std`, `ckb-system-scripts` or `fiber` clones.

## 0. Provenance

| Repo | Clone path (all under `/tmp/claude-0/-home-user/1e06e3d6-cc7b-5b1a-9b83-2454693e4a40/scratchpad/src/`) | Commit read | Commit date |
|---|---|---|---|
| nervosnetwork/rfcs | `rfcs/` | `62a6e08e16a995ab94562581978ceac3726c31e6` | 2026-08-12 |
| nervosnetwork/ckb (sparse: `verification`, `script`, `util/types`, `util/gen-types`, `util/constant`, `util/hash`, `util/occupied-capacity`, `util/dao`, `util/app-config`, `spec`) | `ckb/` | `4f7d3d1a9e7088444892429b2ba462e0fd2b5bd5` | 2026-10-10 |
| nervosnetwork/ckb-std (crate version 1.1.0, `Cargo.toml:3`) | `ckb-std/` | `4657ce2ace29df60d97862800da7c2d998b70d1d` | 2026-10-01 |
| nervosnetwork/ckb-system-scripts (added because RFC 24 only links to it for the signing algorithm; the sighash definition does not exist in the RFC text) | `ckb-system-scripts/` | `72eb92fca090700dcb398cd8cad8fbd8bad40355` | 2025-05-13 |
| nervosnetwork/fiber (only `docs/` and `docs/specs/` used) | `fiber/` | `2ba4b2559aa885458d9c60469a1e190d71473c15` | 2026-10-04 |

Citation conventions: `RFC22 L142-205 #lock-script` means `rfcs/rfcs/0022-transaction-structure/0022-transaction-structure.md` lines 142–205, section anchor `#lock-script`. Code citations are `repo/path:line-line` with the symbol in backticks. Line numbers are for the commits above.

Molecule schema used throughout: `ckb/util/gen-types/schemas/blockchain.mol` (118 lines). RFC 22 links to an older path `util/types/schemas/blockchain.mol`; in the current tree the schema lives under `util/gen-types/schemas/`.

---

## 1. Verified RFC index

Numbers, titles and statuses were read from each RFC's own front matter (`Number:`, `Category:`, `Status:` fields) and first heading, not from the repository README table.

Discrepancies found between the README index (`rfcs/README.md`) and the RFC files themselves:

- README lists RFC 17 as `Proposal`; the file says `Status: Active` (`rfcs/rfcs/0017-tx-valid-since/0017-tx-valid-since.md` front matter).
- README's table stops listing after 27 except 37, 39, 42, 43, 44, 45, 46; it omits 28, 29, 30, 31, 32, 33, 34, 35, 36, 48, 49, 50, 51, 52, all of which exist as directories.
- Numbers 16, 18, 38, 40, 41, 47 have no directory. Note that `ckb/util/types/src/core/hardfork/ckb2021.rs:61-65` carries a hardfork switch `rfc_0038` ("disallow over max dep expansion limit", see `ckb/util/types/src/core/cell.rs:33` `MAX_DEP_EXPANSION_LIMIT = 2048`) with a `TODO ... update the description and the rfc link`; the rule is in consensus code but has no RFC text in the repo.
- RFC 4's `Category` field reads `Information` (typo for Informational); RFC 46's status reads `Draft (for Informational)`.

| No. | Title (first heading) | Category / Status (from file) | What a builder must take from it |
|---|---|---|---|
| 0001 | The Nervos Network Positioning Paper | Informational / Final | Not builder-relevant (positioning). |
| 0002 | Nervos CKB: A Common Knowledge Base for Crypto-Economy | Informational / Final | Background only: the cell model is a state-storage model, state is verified not computed on chain (L11-18). Everything operational is superseded by RFC 22. |
| 0003 | CKB-VM | Informational / Final | ISA is rv64imc (L15), no floats, no MMU, W^X memory (L47-74); cycles are the runtime cost (L102-106). |
| 0004 | CKB Block Synchronization Protocol | Informational (typo "Information") / Final | Not builder-relevant (node sync). |
| 0005 | Privileged architecture support for CKB VM | Informational / Withdrawn | Not builder-relevant. |
| 0006 | Merkle Tree for Static Data | Standards Track / Active | Only needed if you verify `transactions_root` or build light-client proofs; CBMT definition. |
| 0007 | P2P Scoring System And Network Security | Standards Track / Withdrawn | Not builder-relevant. |
| 0008 | Serialization | Standards Track / Active | Molecule: fixed vs dynamic types, header layout, how `table`/`option`/`vector` serialize (L17-211). Required to read witnesses and args by hand. |
| 0009 | VM Syscalls | Standards Track / Active | VM v0 syscall ABI: partial loading (L19-38), sources, fields, error codes; `exit` is the only correct way out (L108-120). |
| 0010 | Eaglesong (Proof-of-Work Function) | Standards Track / Active | Not builder-relevant (mining). |
| 0011 | Transaction Filter Protocol | Standards Track / Withdrawn | Not builder-relevant. |
| 0012 | CKB Node Discovery Protocol | Standards Track / Active | Not builder-relevant. |
| 0013 | get_block_template | Standards Track / Active | Not builder-relevant (mining RPC). |
| 0014 | VM Cycle Limits | Standards Track / Active | Cycle costs per instruction and syscall; there is a block cycle limit but no per-transaction consensus cycle limit (L21-23). |
| 0015 | Crypto-Economics of the Nervos CKB | Informational / Final | Background for DAO compensation and state rent; nothing to implement. |
| 0017 | Transaction Since Precondition | Standards Track / Active (README says Proposal) | The `since` bit layout and the three-step verification (L45-168). Modified by RFC 28 and 30. |
| 0019 | Data Structures of Nervos CKB | Informational / Withdrawn | Not builder-relevant; superseded by RFC 22/27 and `blockchain.mol`. |
| 0020 | CKB Consensus Protocol | Informational / Draft | Two-step confirmation: proposal window `w_close ≤ h_c − h_p ≤ w_far` (L77-113) explains why a transaction cannot be committed in the next block. |
| 0021 | CKB Address Format | Standards Track / Active | Full address = bech32m(`0x00 | code_hash | hash_type | args`) (L30-43); short format deprecated (L45-78); multisig script layout (L54-64). |
| 0022 | CKB Transaction Structure | Informational / Draft | The core model: cells, capacity, code locating, lock vs type, groups, dep groups, `Type` hash type, Type ID, header deps, hashes. Primary source for most KCs below. |
| 0023 | Deposit and Withdraw in Nervos DAO | Standards Track / Active | DAO cell layouts, two-phase withdrawal, witness placement of the deposit-header index, 180-epoch lock, compensation formula. |
| 0024 | CKB Genesis Script List | Informational / Final | Mainnet/testnet `code_hash`, `hash_type`, out points and `dep_type` for secp256k1-blake160, multisig, DAO, Type ID. |
| 0025 | Simple UDT | Standards Track / Proposal | sUDT Rules 1–5: amount in first 16 bytes LE u128, owner lock hash in first 32 bytes of args, sum(in) ≥ sum(out), owner-lock governance. |
| 0026 | Anyone-Can-Pay Lock | Standards Track / Proposal | ACP args layout and the no-signature unlock rules (pairing, no merge/split, non-decreasing amounts, minimums). |
| 0027 | CKB Block Structure | Informational / Draft | Header fields; the `dao` field packs `C_i, AR_i, S_i, U_i` (L301-310); block timestamp must exceed median of previous 37 (L198-212). |
| 0028 | Use input cell committing block timestamp as the start time for the relative timestamp in `since` | Standards Track / Draft | Relative-timestamp `since` base is the commitment block's header timestamp, not the median (L24-43). |
| 0029 | Allow Multiple Cell Dep Matches When There Is No Ambiguity | Standards Track / Proposal | Multiple `type`-hash matches in `cell_deps` are accepted iff all matched cells have identical data (L46-50). |
| 0030 | Ensure That Index Is Less Than Length In the Input Since Field Using Epoch With Fraction | Standards Track / Proposal | Epoch-fraction `since` requires `I < L` or `I = L = 0`, absolute or relative (L35-44). |
| 0031 | Add a variable length field in the block | Standards Track / Proposal | `uncles_hash` became `extra_hash`; blocks may carry a ≤96-byte `extension` (L24-50). Only relevant if you read headers/extension in scripts. |
| 0032 | CKB VM Version Selection | Standards Track / Proposal | `hash_type` selects both code-locating method and VM version; `type` always runs the newest VM (L21-73). |
| 0033 | VM version1 | Informational / Draft | v1 fixes (SP alignment, argv NULL, etc.), adds RISC-V B extension (L64-66) and macro-op fusion. |
| 0034 | VM Syscalls 2 | Standards Track / Proposal | v1 syscalls: `vm_version` (2041), `current_cycles` (2042), `exec` (2043) and their cycle costs (L19-85). |
| 0035 | P2P protocol upgrade | Standards Track / Proposal | Not builder-relevant (relay protocol versions during fork). |
| 0036 | Remove Header Deps Immature Rule | Standards Track / Proposal | Header deps no longer need to be 4 epochs old (L29-33); the trade-off is reorg risk. |
| 0037 | CKB Consensus Change (Edition CKB2021) | Informational / Draft | Bundle definition: VM v1 + `data1`, extension field, RFC 28/29/30/36 patches (L13-61). |
| 0039 | Cheque Lock | Standards Track / Proposal | Transfer-to-someone-without-ACP pattern; 6-epoch sender withdrawal lock (L11-26). |
| 0042 | Omnilock | Standards Track / Proposal | Args = 21-byte auth + flags + optional mode fields; `OmniLockWitnessLock` molecule; auth flags 0x00/0x01/0x04/0x06/0xFC/0xFD/0xFE; admin/ACP/time-lock/supply modes. |
| 0043 | CKB softfork activation | Standards Track / Proposal | Not builder-relevant (versionbits). |
| 0044 | CKB Light Client Protocol | Standards Track / Proposal | Only for wallet/light-client authors. |
| 0045 | CKB Client Side Block Filter Protocol | Standards Track / Proposal | Only for wallet/light-client authors. |
| 0046 | CKB VM Syscalls Summary | Informational / Draft (for Informational) | One-table reference of syscall numbers, return codes, source and field constants (L13-98). Note its "to be added in CKB2023" rows (`ckb_get_memory_limit`, `ckb_set_content`) were not what shipped; RFC 50 is authoritative. |
| 0048 | Remove Block Header Version Reservation Rule | Standards Track / Draft | Not builder-relevant unless parsing header `version`. |
| 0049 | VM version2 | Standards Track / Draft | v2 adds `spawn` and five more MOPs (ADCS, SBBS, ADD3A/B/C) (L24-70). |
| 0050 | VM Syscalls 3 | Standards Track / Draft | v2 syscalls: spawn/pipe/inherited_fd/read/write/close/wait/process_id/load_block_extension; error codes 5–9; deadlock rules; cycle costs (L15-262). |
| 0051 | CKB Consensus Change (Edition CKB2023) | Standards Track / Draft | Bundle: VM v2, `data2 = 4`, `type` now runs v2, header version reservation removed (L13-39). |
| 0052 | Extensible UDT | Standards Track / Proposal | xUDT args flags, `XudtWitness`, `XudtData`, owner-mode variants, extension scripts; deployed with `hash_type: data1` under a zero lock (L328-350). |

---

## 2. Knowledge-component map

Format per KC: **id — name.** Statement. *Source:* primary definition. *Prereqs:* KC ids. *Observable:* what a person with this KC can do.

### A. Cell model and state transition

**KC-A1 — Cell is a transaction output addressed by OutPoint.** A cell is created as an output of a transaction and is referred to by `OutPoint { tx_hash, index }`; inputs embed only the reference, never the cell.
*Source:* RFC22 L45-62 `#value-storage`; `ckb/util/gen-types/schemas/blockchain.mol:36-44` (`struct OutPoint`, `struct CellInput`).
*Prereqs:* none.
*Observable:* Given a transaction JSON from the RPC, writes the `previous_output` for any of its outputs without looking it up.

**KC-A2 — Live/dead resolution happens before any script runs.** A transaction may only consume live cells; the same out point twice in `inputs` is rejected as `Dead`; a cell used only in `cell_deps` is not consumed; an unknown out point is `Unknown`.
*Source:* RFC22 L57, L138; `ckb/util/types/src/core/cell.rs:683-746` (`resolve_transaction`: `seen_inputs`, `current_inputs.insert` → `OutPointError::Dead`, `CellStatus::Unknown` → `OutPointError::Unknown`); `ckb/util/types/src/core/error.rs:12-38` (`OutPointError`).
*Prereqs:* A1.
*Observable:* Reads a `Dead(OutPoint)`/`Unknown(OutPoint)` rejection and identifies which input or dep caused it and whether it is a double-spend, a stale UTXO set, or a wrong network.

**KC-A3 — A transaction is a state transition with parallel `outputs` / `outputs_data`.** Inputs are destroyed, outputs created; `outputs_data[i]` is the data of `outputs[i]` and lengths must match.
*Source:* RFC22 L51, L83-89 `#cell-data`; `blockchain.mol:57-64` (`table RawTransaction`); `ckb/verification/src/transaction_verifier.rs:810-833` (`OutputsDataVerifier` → `OutputsDataLengthMismatch`).
*Prereqs:* A1.
*Observable:* Builds a multi-output transaction by hand and does not trip `OutputsDataLengthMismatch`; places empty `0x` entries for data-less outputs.

**KC-A4 — ckbhash and the three hashes that matter.** `ckbhash` = blake2b-256 with personalization `ckb-default-hash`; transaction hash = ckbhash(molecule(RawTransaction)) (witnesses excluded); script hash = ckbhash(molecule(Script)); data hash = ckbhash(data).
*Source:* RFC22 L383-403 `#appendix-a-compute-various-hash`; `ckb/util/hash/src/lib.rs:32` (`CKB_HASH_PERSONALIZATION`), `:62-64` (`new_blake2b`), `:79` (`blake2b_256`); `ckb/util/gen-types/src/extension/calc_hash.rs:64-68` (`calc_data_hash`), `:87` (`calc_script_hash`).
*Prereqs:* H1.
*Observable:* Recomputes a transaction hash and a lock hash offline and gets byte-identical results to the node's RPC; explains why changing a witness does not change `tx_hash`.

**KC-A5 — Confirmation is two-step and cellbase outputs mature late.** A non-cellbase transaction is proposed in block `h_p` and committed at `h_c` with `w_close ≤ h_c − h_p ≤ w_far`, window `(2, 10)`; cellbase (reward) outputs cannot be spent or used as deps until 4 epochs after their block.
*Source:* RFC20 L77-113 `#two-step-transaction-confirmation` (Definition 4); `ckb/spec/src/consensus.rs:48` (`TX_PROPOSAL_WINDOW = ProposalWindow(2, 10)`), `:52-54` (`CELLBASE_MATURITY`, 4 epochs); `ckb/verification/src/transaction_verifier.rs:412-474` (`MaturityVerifier` → `CellbaseImmaturity`); `ckb/script/src/verify_env.rs:84-92` (`TxVerifyEnv::block_number` adds `1 + proposal_window.closest()` when submitted).
*Prereqs:* A2.
*Observable:* Explains to a user why a just-submitted transaction is "pending" for ≥ 3 blocks, and never spends a mining reward cell younger than 4 epochs.

### B. Capacity

**KC-B1 — Units.** `capacity` is a u64 in shannons; 1 CKByte = 10^8 shannons; one CKByte pays for one byte of on-chain state.
*Source:* `ckb/util/occupied-capacity/core/src/units.rs:75` (`BYTE_SHANNONS = 100_000_000`), `:107-116` (`Capacity::shannons`, `Capacity::bytes`); `blockchain.mol:47` (`capacity: Uint64`).
*Prereqs:* none.
*Observable:* Converts between CKB and shannons in both directions without an off-by-10^8 error.

**KC-B2 — Occupied capacity is computed from the cell's own bytes.** occupied = 8 (capacity) + len(data) + (32 + 1 + len(lock.args)) + (32 + 1 + len(type.args) if type present); the cell is valid iff occupied ≤ capacity (equality allowed). There is no fixed "61 CKB minimum"; 61 is the special case of a 20-byte-args lock, no type, no data.
*Source:* `ckb/util/gen-types/src/extension/capacity.rs:14-16` (`Script::occupied_capacity` = args + 32 + 1), `:29-41` (`CellOutput::occupied_capacity`), `:47-50` (`is_lack_of_capacity` = occupied `>` capacity), `:59-75` (`build_exact_capacity`); `ckb/verification/src/transaction_verifier.rs:544-560` (`InsufficientCellCapacity`); RFC22 L91-99 `#cell-data`.
*Prereqs:* B1, H3.
*Observable:* Computes the exact minimum capacity for a cell with arbitrary lock args, type args and data; predicts an `InsufficientCellCapacity { capacity, occupied_capacity }` error before submitting.

**KC-B3 — Conservation and fee.** Σ inputs.capacity ≥ Σ outputs.capacity; the miner keeps the difference as fee. The check is skipped only for the cellbase and for transactions with a DAO-typed input (the DAO type script enforces the extra).
*Source:* RFC22 L65-77 `#value-storage`, L367-378 `#exceptions`; `ckb/verification/src/transaction_verifier.rs:526-542` (`CapacityVerifier::verify` → `OutputsSumOverflow`), `:565-580` (`valid_dao_withdraw_transaction`, `cell_uses_dao_type_script`); `ckb/util/dao/src/lib.rs:30-36` (`DaoCalculator::transaction_fee` = maximum_withdraw − outputs).
*Prereqs:* B1.
*Observable:* Adds a correctly sized change output; reads `OutputsSumOverflow { inputs_sum, outputs_sum }` and fixes the right side.

**KC-B4 — Fee rate and per-tx cycle caps are node policy, not consensus.** The node's tx-pool rejects below `min_fee_rate` (default 1000 shannons/KB) and above `max_tx_verify_cycles` (default 20 × 3.5M); these are `ckb.toml` settings. Consensus only limits bytes and cycles per block.
*Source:* `ckb/util/app-config/src/legacy/tx_pool.rs:10` (`DEFAULT_MIN_FEE_RATE = FeeRate::from_u64(1000)`), `:14` (`DEFAULT_MAX_TX_VERIFY_CYCLES = TWO_IN_TWO_OUT_CYCLES * 20`); `ckb/util/app-config/src/configs/tx_pool.rs:16,21`; `ckb/spec/src/consensus.rs:70-84` (`TWO_IN_TWO_OUT_CYCLES = 3_500_000`, `MAX_BLOCK_BYTES = 597 × 1000`, `MAX_BLOCK_CYCLES`); RFC14 L21-23 `#consensus-change`.
*Prereqs:* B3, D3.
*Observable:* Distinguishes a tx-pool policy rejection (resubmittable with higher fee or to another node) from a consensus failure (never valid).

### C. Lock and type scripts

**KC-C1 — Script is a reference, not code.** `Script { code_hash: Byte32, hash_type: byte, args: Bytes }` points at code in a dep cell; the code is a RISC-V ELF stored as cell data.
*Source:* `blockchain.mol:30-34` (`table Script`); RFC22 L100-116 `#code-locating`.
*Prereqs:* A1.
*Observable:* Deploys an ELF as a cell and constructs the `Script` that references it, choosing `code_hash` from the data hash or the type hash deliberately (see F2/F3).

**KC-C2 — Lock scripts run only for inputs, grouped by lock hash.** Every cell has a lock; it is executed when the cell is an input. Output locks are never executed and need no dep in the creating transaction.
*Source:* RFC22 L142-145, L167-178 `#lock-script`; `ckb/script/src/types.rs:642-652` (lock groups built from `resolved_inputs` only, keyed by `calc_lock_hash()`).
*Prereqs:* C1, C4.
*Observable:* Creates a cell with a lock whose code cell is not in `cell_deps`, and knows that a mistyped lock on an output becomes visible only when someone tries to spend it (funds can be burned).

**KC-C3 — Type scripts run for inputs and outputs; they are optional and define the state transition.** Cells without a type are ignored; groups are formed from both inputs and outputs that share the type script.
*Source:* RFC22 L206-228 `#type-script`; `ckb/script/src/types.rs:653-666` (type groups collect `input_indices` from inputs and `output_indices` from outputs).
*Prereqs:* C1, C4.
*Observable:* Writes a type script that branches on the shape of its group — no group inputs (mint/create), inputs and outputs (transfer/update), no group outputs (burn) — and tests all three.

**KC-C4 — A script group is executed once, with virtual indices.** Cells with the same script (same hash, including args) form one group; the VM runs once per group; `CKB_SOURCE_GROUP_INPUT`/`GROUP_OUTPUT` (`0x0100000000000001/2`) index into the group's own input/output lists, which map back to transaction indices.
*Source:* RFC22 L167-204 `#lock-script`; `ckb/script/src/types.rs:128-139` (`struct ScriptGroup { script, group_type, input_indices, output_indices }`); `ckb/script/src/syscalls/mod.rs:208-231` (`SOURCE_GROUP_FLAG = 0x0100_0000_0000_0000`); `ckb/script/src/syscalls/load_cell.rs:47-82` (group source → `input_indices.get(index)` → transaction index, else `INDEX_OUT_OF_BOUND`); RFC46 L54-66 `#source`.
*Prereqs:* C1.
*Observable:* Iterates `QueryIter::new(load_cell, Source::GroupInput)` to count exactly the cells of its own group; explains why two inputs with the same lock code but different args are two groups and two signatures.

**KC-C5 — Exit code is an i8; 0 passes; anything else fails the whole transaction and is reported per script.** The VM exits only via the exit syscall (93). A non-zero code becomes `ValidationFailure(<script>, code)` with a link to the error-code page; cycles overrun becomes `ExceededMaximumCycles`.
*Source:* RFC9 L108-120 `#exit`; `ckb/script/src/verify.rs:180-197` (`verify` loops groups, cycles accumulate), `:258-262` (`run`: `exit_code == 0` → Ok); `ckb/script/src/error.rs:12-43` (`ScriptNotFound`, `ExceededMaximumCycles`, `MultipleMatches`, `ValidationFailure`, `InvalidVmVersion`), `:135-151` (`validation_failure`); `ckb-std/src/entry.rs:15-55` (`entry!` returns the `i8` from `main`), `ckb-std/src/error.rs:3-47` (`SysError`).
*Prereqs:* C4.
*Observable:* Given a node rejection string, names the failing script group (lock vs type, which hash) and the exact line in their own source that returned that code.

**KC-C6 — Type ID is a built-in Rust script, not VM code.** `code_hash = 0x…545950455f4944` (`"TYPE_ID"` ASCII), `hash_type = type`, args = 32 bytes. Rules: at most one input and one output in the group; on creation (no input in group) args must equal blake2b(first `CellInput` bytes ‖ first output index as LE u64). Burning is allowed. Costs a fixed 1,000,000 cycles.
*Source:* RFC22 L281-326 `#type-id`; `ckb/spec/src/consensus.rs:118` (`TYPE_ID_CODE_HASH`); `ckb/script/src/verify.rs:213-227` (`verify_script_group` dispatches to `TypeIdSystemScript`); `ckb/script/src/type_id.rs:16` (`TYPE_ID_CYCLES = 1_000_000`), `:36-75` (args len 32, `ERROR_TOO_MANY_CELLS`, hash of `first_cell_input.as_slice()` + `first_output_index.to_le_bytes()`); `ckb-std/src/type_id.rs:68-95` (`validate_type_id`, "burning operation (allowed)"); RFC24 L204-216 `#type-id`.
*Prereqs:* A4, C3.
*Observable:* Computes the Type ID args offline for a planned transaction, deploys an upgradable code cell with it, and later upgrades the code in one transaction without changing the dependents' `Script`.

### D. Transaction structure and verification order

**KC-D1 — The transaction wire structure.** `Transaction { raw: RawTransaction, witnesses: BytesVec }`; `RawTransaction { version, cell_deps, header_deps, inputs, outputs, outputs_data }`; `version` must be 0.
*Source:* `blockchain.mol:57-69`; RFC22 L361-366 `#other-fields`; `ckb/util/types/src/constants.rs:6` (`TX_VERSION = 0`); `ckb/verification/src/transaction_verifier.rs:324-347` (`VersionVerifier` → `MismatchedVersion`).
*Prereqs:* A3.
*Observable:* Serialises a complete transaction to Molecule bytes and gets the same hash the node reports.

**KC-D2 — Verification is staged; errors come in a fixed order.** (1) Non-contextual: version → size → non-empty inputs/outputs → duplicate cell/header deps → outputs_data length → `hash_type` enabled. (2) Resolution: inputs live, deps live and expanded, header deps on chain. (3) Contextual: cellbase maturity → `since` → capacity → scripts (cycles) → fee.
*Source:* `ckb/verification/src/transaction_verifier.rs:94-102` (`NonContextualTransactionVerifier::verify` order), `:54-58` (`TimeRelativeTransactionVerifier`: maturity then since), `:230-241` (`ContextualTransactionVerifier::verify`: time_relative, capacity, script, fee); `ckb/util/types/src/core/cell.rs:683-746`; `ckb/util/types/src/core/error.rs:79-241` (`TransactionError` variants).
*Prereqs:* A2, B2, G2.
*Observable:* Orders a debugging session by stage: fixes structure errors before chasing script failures, and knows a script error message implies capacity and since already passed.

**KC-D3 — Block limits are the only consensus size/cycle limits.** `max_block_bytes = 597 × 1000`, `max_block_cycles = 3.5M × 1000`; a single transaction may not exceed block bytes (`SizeVerifier`), but per-transaction cycle caps are policy (B4).
*Source:* `ckb/spec/src/consensus.rs:70-84`; `ckb/verification/src/transaction_verifier.rs:349-381` (`SizeVerifier` → `ExceededMaximumBlockBytes`); RFC14 L19-23.
*Prereqs:* B4.
*Observable:* Explains why a 4 M-cycle script is consensus-valid yet rejected by default node policy, and what a node operator would change.

**KC-D4 — Deps must be unique and header deps must exist on chain.** Duplicate `cell_deps` or `header_deps` entries are rejected; every `header_deps` hash must be a block already on the chain.
*Source:* `ckb/verification/src/transaction_verifier.rs:476-507` (`DuplicateDepsVerifier`); `ckb/util/types/src/core/cell.rs:736-738` (`header_checker.check_valid`); RFC22 L335.
*Prereqs:* D2.
*Observable:* Dedupes dep lists when merging transaction skeletons from two builders.

### E. Witnesses and signing

**KC-E1 — A witness is `WitnessArgs`, and witness *i* belongs to input *i*.** `WitnessArgs { lock: BytesOpt, input_type: BytesOpt, output_type: BytesOpt }`; `lock` is for the lock script, `input_type`/`output_type` for type scripts of the input/output at that index. Witnesses beyond `inputs.len()` are legal and are covered by signatures.
*Source:* `blockchain.mol:114-118`; RFC22 L164, L200; `ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:124-132` (lock field must be exactly 65 bytes), `:198-216` (extra witnesses with index ≥ inputs are hashed via `CKB_SOURCE_INPUT`); RFC23 L75 (DAO uses `input_type`).
*Prereqs:* H2.
*Observable:* Builds a witness list for a transaction with three inputs under two locks and a DAO input, placing each byte string in the correct `WitnessArgs` field at the correct index.

**KC-E2 — The sighash-all message is a defined hash over tx_hash and witnesses.** message = blake2b( tx_hash ‖ u64 len(w₀) ‖ w₀ with `lock` zero-filled ‖ for each further witness in the group: u64 len ‖ bytes ‖ for each witness at index ≥ inputs.len(): u64 len ‖ bytes ). Only the first witness of the group carries the signature.
*Source:* `ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:112-136` (load witness 0 of `CKB_SOURCE_GROUP_INPUT`), `:139-164` (tx hash, zeroed lock, length-prefixed), `:168-191` (remaining group witnesses), `:198-216` (witnesses beyond inputs), `:219` (`blake2b_final`); RFC42 L222-226 `#omnilock-witness` restates the same three components.
*Prereqs:* A4, C4, E1.
*Observable:* Signs a transaction with their own code (no SDK) and the node accepts it; reproduces a "signature invalid" failure by changing a witness that is not their own.

**KC-E3 — secp256k1-blake160 lock contract.** args = 20-byte blake160(33-byte compressed pubkey); witness lock = 65-byte recoverable signature; the script recovers the pubkey from the signature and compares its blake160 to args.
*Source:* `ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:55-62` (`BLAKE160_SIZE 20`, `PUBKEY_SIZE 33`, `SIGNATURE_SIZE 65`), `:106-107` (args length check), `:235-259` (recover, serialize, blake2b, memcmp); RFC24 L35-37 `#secp256k1blake160`.
*Prereqs:* E2.
*Observable:* Derives a lock args from a private key and matches the address a wallet shows.

**KC-E4 — Multisig lock contract.** `multisig_script = S | R | M | N | blake160(pk₁) ‖ …` (S=0, M-of-N, first R must sign); args = blake160(multisig_script) optionally followed by an 8-byte `since`; witness lock = multisig_script ‖ M × 65-byte signatures; the lock field is zeroed in the same way before hashing.
*Source:* RFC21 L54-64 (script layout); `ckb-system-scripts/c/secp256k1_blake160_multisig_all.c:20-34` (layout comment), `:111-120` (20 or 28-byte args, `check_since`), `:146-199` (`FLAGS_SIZE 4`, `pubkeys_cnt`, `threshold`, `require_first_n`, hash of `multisig_script` vs args); RFC24 L105-107.
*Prereqs:* E2, G3.
*Observable:* Assembles a 2-of-3 multisig lock, collects two signatures from different machines, and gets it accepted.

**KC-E5 — `load_witness` source semantics.** For `CKB_SOURCE_INPUT`/`OUTPUT` the source is only a hint and the witness at `index` is returned; for the GROUP sources the index is translated through the group's indices.
*Source:* RFC9 L494-525 `#load-witness` ("only used a hint helper"); `ckb/script/src/syscalls/load_witness.rs:32-44` (`fetch_witness`: group → `input_indices[index]` → `witnesses[actual]`; transaction input → `witnesses[index]`).
*Prereqs:* C4, E1.
*Observable:* Writes a type script that reads its own `input_type` for group input *k* and never reads a neighbour's witness by mistake.

### F. Cell deps and code location

**KC-F1 — CellDep and dep groups.** `CellDep { out_point, dep_type }`, `dep_type` 0 = code, 1 = dep_group; a dep group's cell data is a Molecule `OutPointVec` which is expanded before code locating; total expanded deps ≤ 2048.
*Source:* `blockchain.mol:52-55`; `ckb/util/types/src/core/blockchain.rs:7-13` (`DepType::Code = 0`, `DepGroup = 1`); `ckb/util/types/src/core/cell.rs:33` (`MAX_DEP_EXPANSION_LIMIT = 2048`), `:645-660` (`parse_dep_group_data` → `OutPointVec`, else `InvalidDepGroup`), `:808-835` (`resolve_transaction_dep` expansion, `OverMaxDepExpansionLimit`); RFC22 L242-262 `#dep-group`.
*Prereqs:* A2.
*Observable:* Creates their own dep-group cell bundling a script and a shared data cell, and references it with `dep_type: dep_group` in later transactions.

**KC-F2 — Code is located by `code_hash` according to `hash_type`.** `data/data1/data2` match the dep cell whose data hash equals `code_hash`; `type` matches the dep cell whose type-script hash equals `code_hash`. Multiple data-hash matches are fine; multiple type-hash matches are fine only if their data is identical (RFC 29), otherwise `MultipleMatches`; no match is `ScriptNotFound`.
*Source:* RFC22 L116-118 `#code-locating`, L271-279 `#upgradable-script`; RFC29 L46-50 `#specification`; `ckb/script/src/types.rs:754-787` (`extract_script_and_dep_index`: `binaries_by_data_hash` / `binaries_by_type_hash`, `Binaries::Multiple → MultipleMatches`, `ScriptNotFound`).
*Prereqs:* A4, C1, F1.
*Observable:* Fixes `ScriptNotFound(code_hash)` by adding the right out point, and resolves `MultipleMatches` by removing a dep group that duplicates a `type`-located cell with different data.

**KC-F3 — `hash_type` also selects the VM version.** 0 `data` → v0; 1 `type` → newest activated VM; 2 `data1` → v1; 4 `data2` → v2. Only {0,1,2,4} are enabled; any other value fails at the non-contextual stage.
*Source:* `ckb/util/gen-types/src/core.rs:18-32` (`enum ScriptHashType`, low bit 1 = type, high bits = data version); `ckb/util/constant/src/consensus.rs:7-12` (`ENABLED_SCRIPT_HASH_TYPE = {0,1,2,4}`); `ckb/script/src/types.rs:826-856` (`select_version`); `ckb/verification/src/transaction_verifier.rs:835-865` (`ScriptHashTypeVerifier`); RFC32 L37-57; RFC51 L21-27.
*Prereqs:* F2, I5.
*Observable:* Chooses `data2` for a script that calls `spawn`, `data1` for one that must stay on v1, and `type` only when the script is meant to follow future VM upgrades.

**KC-F4 — Upgradability is a property of the code cell's lock.** A `type`-located script executes whatever code the current cell with that type script holds; whoever can spend the code cell can change the code. A zero (unspendable) lock makes it immutable; Type ID makes the type unique.
*Source:* RFC22 L275-279 `#upgradable-script`; RFC52 L341-350 `#deployment` ("not upgradeable due to zero lock … upgrading mechanism to be harmful").
*Prereqs:* C6, F2.
*Observable:* Before depending on a third-party `type` script, inspects the live code cell's lock and states who can replace the code.

**KC-F5 — Canonical coordinates of system and production scripts.** Mainnet/testnet `code_hash`, `hash_type`, dep out point and `dep_type` for secp256k1-blake160 and multisig (`type`, `dep_group`), DAO (`type`, `code`), Type ID (built-in), sUDT (`type`, `code`), ACP (`type`, `dep_group`), Omnilock (`type`, `code`), xUDT (`data1`, `code`).
*Source:* RFC24 L35-216; RFC25 L104-131 `#notes`; RFC26 L253-333 `#notes`; RFC42 L590-626 `#notes`; RFC52 L328-383 `#deployment`.
*Prereqs:* F1, F2.
*Observable:* Assembles `cell_deps` for a mainnet transaction that spends a secp256k1 cell, transfers xUDT and unlocks an Omnilock cell, from the RFC tables alone.

**KC-F6 — Header deps.** Scripts may read headers listed in `header_deps`, either by index or through an input/dep cell whose creating block is listed; otherwise `load_header` returns `ITEM_MISSING`. The 4-epoch immature rule was removed by RFC 36; recency is now the builder's reorg-risk decision.
*Source:* RFC22 L328-360 `#header-deps`; `ckb/script/src/syscalls/load_header.rs:57-66` (block hash must be in `header_deps`), `:74-90` (source handling); RFC36 L29-33; `ckb/util/types/src/core/hardfork/ckb2021.rs:173` (`is_remove_header_deps_immature_rule_enabled`).
*Prereqs:* D4.
*Observable:* Writes a script that reads the epoch of the block that created an input, and builds the transaction with the right header dep.

### G. Since

**KC-G1 — Bit layout.** `since = 0` disables. Else bit 63 = relative flag; bits 61–62 = metric (00 block number, 01 epoch-with-fraction, 10 timestamp, 11 invalid); bits 56–60 reserved and must be 0; bits 0–55 = value. Epoch value packs E (bits 0–23), I (24–39), L (40–55).
*Source:* RFC17 L45-90 `#how-to-specify-the-since-precondition`; `ckb/verification/src/transaction_verifier.rs:584-587` (`LOCK_TYPE_FLAG`, `METRIC_TYPE_FLAG_MASK`, `VALUE_MASK`, `REMAIN_FLAGS_BITS`), `:618-638` (`flags_is_valid`, `extract_metric`); `ckb-std/src/since.rs:7-90` (`Since::from_block_number/from_timestamp/from_epoch`, `extract_lock_value`), `:173-231` (`EpochNumberWithFraction` 24/16/16 bits).
*Prereqs:* none.
*Observable:* Encodes "absolute epoch 185" and "relative 10 blocks" by hand and decodes `0x20068d02880000b6` (RFC23 L365) into its E/I/L.

**KC-G2 — Verification semantics.** Absolute: compare against the target block's number / epoch / median-of-37 timestamp. Relative: base from the input's commitment block (number / epoch / header timestamp since RFC 28) plus value. Timestamp values are seconds and are multiplied by 1000 before comparing to millisecond block times. Epoch values must have I < L or I = L = 0 (RFC 30). Block-number targets include the proposal window.
*Source:* RFC17 L104-168 (Steps 1–3); RFC28 L24-43; RFC30 L35-44; `ckb/verification/src/transaction_verifier.rs:634` (`checked_mul(1000)`), `:680-712` (`verify_absolute_lock`), `:714-781` (`verify_relative_lock`, `is_block_ts_as_relative_since_start_enabled`), `:783-808` (`verify` → `InvalidSince` / `Immature`); `ckb/script/src/verify_env.rs:84-92`; `ckb/spec/src/consensus.rs:55` (`MEDIAN_TIME_BLOCK_COUNT = 37`).
*Prereqs:* G1, A5.
*Observable:* Computes the first block height at which a transaction with a given `since` becomes committable, and tells `Immature { index }` (wait) apart from `InvalidSince { index }` (re-encode).

**KC-G3 — Scripts enforce `since` by reading it, with their own flag rules.** A lock can require a minimum `since` by loading `CKB_INPUT_FIELD_SINCE` and comparing flags and value; the multisig lock requires identical flags; the DAO type script requires the absolute-epoch flag byte `0x20`.
*Source:* `ckb-system-scripts/c/common.h:22-29, 91-121` (`check_since`: flag equality, epoch-fraction comparison); `ckb-system-scripts/c/dao.c:259-261` (`input_since >> 56 != 0x20 → ERROR_INCORRECT_SINCE`); `ckb-std/src/high_level.rs:444` (`load_input_since`), `ckb-std/src/since.rs:92-118` (`to_absolute_value`); RFC23 L409 `#gotchas`.
*Prereqs:* G1, I3.
*Observable:* Writes a time-locked lock script and a test that fails with the wrong metric flag and passes with the right one.

### H. Molecule serialisation

**KC-H1 — Type classes and memory layout.** `byte`, `array`, `struct` are fixed-size with no header; `vector`, `table`, `option`, `union` are dynamic. `fixvec` = u32 count + items; `dynvec`/`table` = u32 full size + u32 offsets + items; `option` None = zero bytes; `union` = u32 item-type id + item. All header integers are little-endian u32.
*Source:* RFC8 L17-41 `#molecule` (table and layout), L88-153 `#vectors`, L154-179 `#table`, L180-202 `#option`, L203-211 `#union`.
*Prereqs:* none.
*Observable:* Decodes a hex `WitnessArgs` or `Script` by hand, pointing at each offset, and explains why `Script` is a `table` but `OutPoint` is a `struct`.

**KC-H2 — `blockchain.mol` is the schema of record.** `Bytes` is `vector <byte>` (fixvec); `Script`, `CellOutput`, `RawTransaction`, `Transaction`, `WitnessArgs` are tables; `OutPoint`, `CellInput`, `CellDep`, `RawHeader`, `Header` are structs; `ScriptOpt`/`BytesOpt` are options.
*Source:* `ckb/util/gen-types/schemas/blockchain.mol:5-15, 19, 30-69, 71-87, 114-118`.
*Prereqs:* H1.
*Observable:* Generates bindings from the schema for a new language and round-trips a mainnet transaction byte-for-byte.

**KC-H3 — Serialised size drives capacity and cycles.** `args` bytes count toward occupied capacity (32 + 1 + len); an absent type (`ScriptOpt` None) costs 0 bytes; loading serialized structures into the VM costs 1 cycle per 4 bytes.
*Source:* `ckb/util/gen-types/src/extension/capacity.rs:14-16, 34-40`; RFC8 L180-201; RFC14 L87-91 `#syscall-cycles`.
*Prereqs:* H1, B2.
*Observable:* Predicts the exact serialized size of a `CellOutput` and the cycles charged by `load_transaction` for a given transaction.

### I. CKB-VM execution and cycles

**KC-I1 — Target and toolchain facts.** rv64imc (v0), B extension and macro-op fusion in v1/v2; no floating point, no MMU, W^X pages; Rust scripts are `no_std` with `entry!`/`default_alloc!`; atomic instructions must be lowered (`-C passes=lower-atomic`).
*Source:* RFC3 L11-17 `#overview`, L47-74 `#wx-memory`; RFC33 L64-66 (B extension); RFC49 L24-40 (MOPs); `ckb-std/src/lib.rs:11-46` (`no_std`, modules), `ckb-std/README.md:45-53` ("Upgrading Issues", `lower-atomic`), `ckb-std/Cargo.toml:25-39` (features incl. `type-id`, `native-simulator`).
*Prereqs:* none.
*Observable:* Produces a RISC-V ELF from Rust that loads in the VM; diagnoses an "invalid instruction" as an un-lowered atomic or a float.

**KC-I2 — Syscall ABI and partial loading.** Each load syscall takes `addr, *len, offset`; on return `*len` holds the full remaining size, data written = min(buffer, remaining); calling with `len = 0` probes size. Return codes: 0 success, 1 index out of bound, 2 item missing, 3 length not enough, 4 invalid data; v2 adds 5–9 for spawn.
*Source:* RFC9 L19-38 `#partial-loading`; RFC46 L40-53 `#return-codes`; `ckb/script/src/syscalls/mod.rs:61-74` (`SUCCESS … MAX_FDS_CREATED`), `:76-103` (syscall numbers); `ckb-std/src/ckb_constants.rs:3-31`; `ckb-std/src/syscalls/native.rs:77-402` (`load_*` low-level), `ckb-std/src/high_level.rs:25-500` (`load_*` high-level), `ckb-std/src/high_level.rs:560-575` (`QueryIter::next` stops on `IndexOutOfBound`, panics on other errors), `ckb-std/src/error.rs:3-47`.
*Prereqs:* none.
*Observable:* Reads a 200 KB cell data in chunks with a 32 KB buffer; handles `LengthNotEnough(actual)` by resizing instead of failing.

**KC-I3 — Sources and field selectors.** Sources 1 input, 2 output, 3 cell dep, 4 header dep, plus group variants; cell fields 0 capacity … 6 occupied capacity; header fields epoch number/start/length; input fields out point/since.
*Source:* `ckb-std/src/ckb_constants.rs:34-74` (`Source`, `CellField`, `HeaderField`, `InputField`, `Place`); `ckb/script/src/syscalls/mod.rs:110-205`; RFC9 L226-268 `#load-cell-by-field`; RFC46 L54-98.
*Prereqs:* C4, I2.
*Observable:* Fetches the occupied capacity of group output 2 and the `since` of transaction input 0 with the right (source, field) pair on the first try.

**KC-I4 — The cycle model.** 1 cycle per instruction except branches/jumps 3, 64-bit loads/stores 2, narrower loads/stores 3, multiply 5, divide/remainder 32, `ecall` 500; plus 1 cycle per 4 bytes (rounded up) for ELF loading and for every byte a syscall copies; Type ID costs 1,000,000; spawn adds 100,000 base and 800 per yield.
*Source:* RFC14 L34-91; `ckb/script/src/cost_model.rs:7-13` (`BYTES_PER_CYCLE = 4`, `transferred_byte_cycles`); `ckb/script/src/type_id.rs:16`; `ckb/script/src/syscalls/mod.rs:106-107` (`SPAWN_EXTRA_CYCLES_BASE`, `SPAWN_YIELD_CYCLES_BASE`); RFC50 L238-261 `#cycles`.
*Prereqs:* I2.
*Observable:* Estimates a script's cycles within 2× before running it, and cuts cycles by replacing `load_transaction` with `load_cell_by_field` calls.

**KC-I5 — VM versions and syscall bundles.** v0: RFC 9 syscalls. v1 (CKB2021): + `vm_version` 2041, `current_cycles` 2042, `exec` 2043. v2 (CKB2023): + `spawn` 2601, `wait` 2602, `process_id` 2603, `pipe` 2604, `write` 2605, `read` 2606, `inherited_fds` 2607, `close` 2608, `load_block_extension` 2104; limits 16 VMs, 4 instantiated, 64 fds; pipes are unbuffered and scheduling is deterministic.
*Source:* RFC34 L19-85; RFC50 L15-36, L38-81 `#spawn`, L206-236; `ckb/script/src/syscalls/mod.rs:76-101`; `ckb/script/src/scheduler.rs:32-38` (`MAX_VMS_COUNT = 16`, `MAX_INSTANTIATED_VMS = 4`, `MAX_FDS = 64`); `ckb-std/src/high_level.rs:666-735` (`exec_cell`, `spawn_cell`, `inherited_fds`).
*Prereqs:* F3, I2.
*Observable:* Picks between dynamic loading, `exec` and `spawn` for script composition, declares `data2` when using spawn, and avoids the RFC 50 deadlock patterns.

**KC-I6 — Debug channel.** `ckb_debug` (2177) prints a NUL-terminated string in the node/debugger log; `ckb-std` wraps it in `debug!`; the error-code page URL is embedded in `ValidationFailure`.
*Source:* RFC9 L527-539 `#debug`; `ckb-std/src/debug.rs`, `ckb-std/src/syscalls/native.rs:421` (`debug`); `ckb/script/src/error.rs:29-31`.
*Prereqs:* C5.
*Observable:* Instruments a failing script with `debug!` and reads the output in a local debugger run.

### J. Standard scripts

**KC-J1 — sUDT contract.** Cell data starts with a u128 LE amount; type args start with the 32-byte owner lock hash; each distinct type script is a distinct token; transfer requires Σ in ≥ Σ out (burn allowed); governance (mint) requires an input whose lock hash equals the owner lock hash.
*Source:* RFC25 L15-37 (Rules 1–3), L47-77 (Rule 4), L79-102 (Rule 5, mint).
*Prereqs:* C3, F5.
*Observable:* Issues a token, transfers it with change, and burns some, predicting which transactions the type script rejects.

**KC-J2 — Anyone-can-pay lock.** args = 20-byte pubkey hash [+ 1-byte CKB minimum 10^x] [+ 1-byte UDT minimum]; with a signature it behaves as secp256k1-blake160; without, inputs/outputs of the same lock are paired by type script (one per type), no merge/split, CKB and UDT amounts may not decrease and must rise by at least the minimum.
*Source:* RFC26 L17-32 `#script-structure`, L38-66 `#unlock-rules`.
*Prereqs:* J1, E3.
*Observable:* Deposits into someone's ACP cell without their key, and explains why sending 1 shannon can be rejected.

**KC-J3 — Omnilock.** args = `<21-byte auth: flag ‖ 20 bytes> <1-byte flags> [32-byte AdminList type id] [2-byte ACP minimums] [8-byte since] [32-byte supply type hash]`; witness lock = Molecule `OmniLockWitnessLock { signature: BytesOpt, omni_identity: IdentityOpt, preimage: BytesOpt }`; auth flag 0x00 secp256k1-blake160, 0x01 Ethereum, 0x04 Bitcoin, 0x06 multisig, 0xFC delegate to another input's lock hash, 0xFD `exec`, 0xFE dynamic linking; admin mode overrides ACP/time-lock/supply but cannot mint.
*Source:* RFC42 L26-62 `#lock-script` `#omnilock-args`, L64-143 `#authentication`, L145-218 (modes), L220-301 `#omnilock-witness`.
*Prereqs:* E2, E4, G3, I5.
*Observable:* Builds and unlocks an Omnilock cell with an Ethereum-style signature and, separately, one that delegates to a multisig input.

**KC-J4 — xUDT.** args = owner lock hash ‖ 4-byte flags ‖ extension; `flags & 0x1FFFFFFF` 0 = plain sUDT, 1 = inline `ScriptVec` of extension scripts, 2 = blake160 of that `ScriptVec` with the real list supplied in `XudtWitness.extension_scripts`; owner mode can be granted by input lock (default), output type (`0x40000000`), input type (`0x80000000`) or by running `owner_script` from the witness; cell data may carry `XudtData { lock, data }` after the amount. Deployed with `hash_type: data1` under a zero lock.
*Source:* RFC52 L18-60, L39-109 `#xudt-args`, L110-131 `#xudt-witness`, L132-156 `#owner-mode-update`, L157-184 `#xudt-data`, L283-327, L328-350 `#deployment`.
*Prereqs:* J1, H2.
*Observable:* Mints xUDT without consuming the owner cell by supplying `owner_script`/`owner_signature` in `output_type`, and reads a flags value to say which owner-mode rule applies.

**KC-J5 — Nervos DAO.** Deposit cell: DAO type + 8 zero bytes. Phase 1: withdrawing cell at the same output index, same capacity, data = deposit block number (u64 LE), deposit block in `header_deps`. Phase 2: both headers in `header_deps`; witness `input_type` at the input's index = u64 LE index of the deposit header in `header_deps`; `since` must be an absolute epoch; withdrawal allowed only at deposit epoch + k·180; max withdraw = (c_t − c_o)·AR_n/AR_m + c_o; the withdrawing cell's lock must be the same size as the deposit cell's lock; ≤ 64 outputs.
*Source:* RFC23 L33-40 `#deposit`, L49-63 `#withdraw-phase-1`, L65-88 `#withdraw-phase-2`, L90-133 `#calculation`, L390-391, L409-412 `#gotchas`; RFC27 L301-310 `#dao-byte32`; `ckb-system-scripts/c/dao.c:46` (`LOCK_PERIOD_EPOCHS 180`), `:232-235` (lock cycles), `:259-261` (absolute-epoch flag), `:284-316` (AR-based capacity), `:337-352` (`validate_withdrawing_cell`); `ckb/util/dao/src/lib.rs:127-162` (`calculate_maximum_withdraw`); `ckb/verification/src/transaction_verifier.rs:867-961` (`DaoScriptSizeVerifier` → `DaoLockSizeMismatch`, `DaoOutputDataMismatch`), `ckb/spec/src/consensus.rs:105` (`STARTING_BLOCK_LIMITING_DAO_WITHDRAWING_LOCK`).
*Prereqs:* F6, G2, E1, B3.
*Observable:* Builds the two withdrawal transactions by hand, computes the exact compensation from two headers' `dao` fields, and picks the earliest valid `since`.

**KC-J6 — Address format.** Full address = bech32m over `0x00 ‖ code_hash ‖ hash_type ‖ args`, HRP `ckb` (mainnet) / `ckt` (testnet); the 1-byte-index short format and the `0x02/0x04` full formats are deprecated and bech32 (not m).
*Source:* RFC21 L17-43 `#full-payload-format`, L45-91 (deprecated), L93-110 `#wrap-to-address`.
*Prereqs:* C1.
*Observable:* Converts any `Script` to an address and back, and recognises a deprecated short address.

**KC-J7 — Cheque lock (pattern).** Sender locks an asset in a cheque cell naming the receiver's lock hash; receiver claims by paying the destination cell's capacity; the sender may withdraw after 6 epochs.
*Source:* RFC39 L11-26 `#summary`, L55-88 `#unlock-rules`.
*Prereqs:* J1, J2.
*Observable:* Chooses between direct transfer, ACP and cheque for sending a UDT to a new user and justifies the choice by who pays capacity.

### K. CKB2021 / CKB2023 differences

**KC-K1 — CKB2021 bundle.** VM v1 reachable via `data1` (and `type`), `extension` field in blocks, and consensus patches RFC 28 (relative-timestamp base), 29 (multiple type matches), 30 (I < L), 36 (no header-dep immaturity), plus the unnumbered dep-expansion limit. Mainnet activation epoch for RFC 28/32/33/34 is 5414; the other patches are enabled from epoch 0 in current node code.
*Source:* RFC37 L13-61; `ckb/util/types/src/core/hardfork/ckb2021.rs:13-19, 88-97, 133-181`; `ckb/util/constant/src/hardfork/mainnet.rs:4-8`, `testnet.rs:18-22`.
*Prereqs:* F3, G2, F6.
*Observable:* Reading an old tutorial, flags each statement that pre-dates CKB2021 (median-time base, 4-epoch header deps, "hash_type is data or type").

**KC-K2 — CKB2023 bundle.** VM v2 via `data2 = 4`; `type` now runs v2; spawn syscall family; header `version` reservation removed. Mainnet activation epoch 12,293; testnet 9,690.
*Source:* RFC51 L13-39; `ckb/util/constant/src/hardfork/mainnet.rs:14`, `testnet.rs:28`; `ckb/util/types/src/core/hardfork/ckb2023.rs:13-14, 70-78`.
*Prereqs:* I5.
*Observable:* Deploys a spawn-based script with `data2` and explains why it was invalid before epoch 12,293.

**KC-K3 — `type` scripts silently change VM across forks; `dataN` pins.** A `type`-located script ran on v0, then v1, now v2; a `data`/`data1`/`data2` script always runs on the version named.
*Source:* RFC32 L58-61, L90-92 `#backward-compatibility`; `ckb/script/src/types.rs:846-854`.
*Prereqs:* F3, K1, K2.
*Observable:* Runs the test suite of a `type`-located script under both current and next VM version before a fork date.

### L. Fiber Network basics (from `fiber/docs` only)

**KC-L1 — Channel model on cells.** A channel is funded by locking cells (CKB or UDT) on chain; off-chain state is a sequence of signed commitment transactions; the latest is enforceable on chain; a watchtower broadcasts the latest state if a counterparty publishes an old one.
*Source:* `fiber/docs/light-paper.md:60-121` (Architecture Design); `fiber/docs/glossary.md:14-18, 44-45` (Payment Channel, Commitment Transaction, Watchtower).
*Prereqs:* A1, G1.
*Observable:* Explains what on-chain transaction a dishonest close produces and what the watchtower's response transaction must contain.

**KC-L2 — P2P protocol is BOLT-02 adapted to CKB and encoded in Molecule.** Channel establishment: `OpenChannel` → `AcceptChannel` → tx collaboration → `commitment_signed` ×2 → `tx_signatures` ×2 → `channel_ready`; payments: `AddTlc { channel_id, tlc_id, amount, payment_hash, expiry }` → `commitment_signed`/`revoke_and_ack` round trips → `RemoveTlc`; `RevokeAndAck` carries `per_commitment_secret` and `next_per_commitment_point`.
*Source:* `fiber/docs/specs/p2p-message.md:1-60` (overview and channel establishment diagram), `:291-356` (Payment Operation, `AddTlc`, `RevokeAndAck`).
*Prereqs:* H1, L1.
*Observable:* Traces a single payment through the message sequence and names which message commits the TLC and which revokes the old state.

**KC-L3 — Invoice format.** bech32m with HRP `fibb` (mainnet), `fibt` (testnet), `fibd` (dev) plus optional amount in shannons; data part is Molecule, losslessly compressed, with fields `timestamp`, `payment_hash`, `expiry`, `description`, `final htlc timeout`, `fallback`, `feature`, `payee_public_key`, `udt_script`, `hash_algorithm` (0 = ckb hash, 1 = sha256); optional 65-byte secp256k1 signature over SHA-256 of HRP + data. Not compatible with Lightning invoices.
*Source:* `fiber/docs/specs/payment-invoice.md:1-100`.
*Prereqs:* A4.
*Observable:* Decodes an invoice to its payment hash and UDT script, and knows that the hash algorithm must match the HTLC on the paying path.

**KC-L4 — Cross-chain payment through a hub.** Alice (chain A) → Ingrid (hub with channels on both chains) → Bob (chain B), chained HTLCs with the same preimage; requires a fixed asset ratio and the same hash algorithm on both chains.
*Source:* `fiber/docs/specs/cross-chain-htlc.md:1-46`; `fiber/docs/light-paper.md:99-111`.
*Prereqs:* L2, L3.
*Observable:* States which party is at risk if the timelocks on the two chains are mis-ordered.

---

## 3. Tutorial claims the primary sources contradict or qualify

| # | Claim commonly made | What the primary source says | Source |
|---|---|---|---|
| 1 | "A cell needs at least 61 CKB." | 61 CKB is only the occupied capacity of an 8-byte capacity + a 53-byte secp256k1 lock, no type, no data. The rule is occupied ≤ capacity, computed per cell from its own bytes; equality is allowed. | `ckb/util/gen-types/src/extension/capacity.rs:14-50`; RFC22 L95-99 |
| 2 | "Lock scripts run on every cell in the transaction." | Lock groups are built from inputs only; output locks are never executed and need no cell dep. | `ckb/script/src/types.rs:642-652`; RFC22 L145 |
| 3 | "Type scripts only run when a cell is created / on outputs." | Type groups include inputs and outputs; the type script runs on burn/consume as well. | `ckb/script/src/types.rs:653-666`; RFC22 L211-218 |
| 4 | "`hash_type` is either `data` or `type`." | Four enabled values: 0 data, 1 type, 2 data1, 4 data2; others are rejected at the non-contextual stage; the value also selects the VM version. | `ckb/util/constant/src/consensus.rs:7-12`; `ckb/util/gen-types/src/core.rs:18-32`; `ckb/verification/src/transaction_verifier.rs:844-860`; RFC51 L21-27 |
| 5 | "`hash_type: type` means the script is upgradeable." | `type` only changes how code is located; whether anyone can swap the code depends on the lock of the code cell (a zero lock makes a `type`-located script immutable in practice). | RFC22 L275-279; RFC52 L341-350 |
| 6 | "Two dep groups containing the same `type`-located cell cause `MultipleMatches`." | Since RFC 29, multiple type-hash matches are accepted when all matched cells have the same data; `MultipleMatches` arises only when the data differ. | RFC29 L46-50; `ckb/script/src/types.rs:770-776` |
| 7 | "Relative-timestamp `since` is measured from the median of the 37 blocks before the input's block." | That was CKB2019; since RFC 28 the base is the commitment block header's own timestamp. The target side still uses the median of 37. | RFC28 L24-43; `ckb/verification/src/transaction_verifier.rs:755-773` |
| 8 | "The `since` timestamp value is in milliseconds." | The 56-bit value is in seconds; the verifier multiplies by 1000 to compare with millisecond block timestamps. | `ckb/verification/src/transaction_verifier.rs:634`; `ckb-std/src/since.rs:84` |
| 9 | "Header deps must be at least 4 epochs old." | Removed by RFC 36 (CKB2021); any on-chain header is allowed; waiting is now a reorg-safety choice by the builder. | RFC36 L29-33; `ckb/util/types/src/core/hardfork/ckb2021.rs:173` |
| 10 | "Type ID is a system script deployed in the genesis block that runs in CKB-VM." | Type ID is implemented in Rust inside the node, dispatched by code hash `0x…545950455f4944` before any VM is created; it charges a flat 1,000,000 cycles. | `ckb/script/src/verify.rs:213-227`; `ckb/script/src/type_id.rs:16`; RFC24 L206 |
| 11 | "Type ID cells cannot be destroyed." | The built-in verifier only requires ≤ 1 input and ≤ 1 output per group; a group with one input and no output is valid. ckb-std documents burning as allowed. | `ckb/script/src/type_id.rs:40-44`; `ckb-std/src/type_id.rs:9, 69-72` |
| 12 | "There is a per-transaction cycle limit in consensus." | RFC 14 says only the block limit is consensus; the per-transaction limit (`max_tx_verify_cycles`, default 70 M) and the minimum fee rate (1000 shannons/KB) are node tx-pool configuration. | RFC14 L21-23; `ckb/util/app-config/src/legacy/tx_pool.rs:10,14` |
| 13 | "The witness is the signature." | The witness is a Molecule `WitnessArgs` table; the signature goes in its `lock` field (65 bytes for secp256k1-blake160); `input_type`/`output_type` are for type scripts (e.g. DAO's header index). | `blockchain.mol:114-118`; `ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:124-132`; RFC23 L75 |
| 14 | "The signed message is the transaction hash." | The message is blake2b over tx_hash plus every witness of the group (first with `lock` zeroed) plus every witness at an index ≥ inputs count, each length-prefixed. Changing any of those invalidates the signature even though `tx_hash` is unchanged. | `ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:139-219`; RFC22 L59 |
| 15 | "Each input carries its own signature." | One signature per lock *group*, placed in the first witness of that group; inputs sharing a lock share one signature. | `ckb-system-scripts/c/secp256k1_blake160_sighash_all.c:113` (index 0 of `CKB_SOURCE_GROUP_INPUT`); RFC22 L167-178 |
| 16 | "DAO withdrawal is possible any time after 180 epochs." | Withdrawal is allowed only at deposit epoch + k·180 (the lock period repeats), `since` must be an absolute epoch, and the withdrawing cell must keep the same lock size as the deposit cell. | RFC23 L80, L409; `ckb-system-scripts/c/dao.c:232-235, 259-261`; `ckb/verification/src/transaction_verifier.rs:867-961` |
| 17 | "`CKB_SOURCE_INPUT` and `CKB_SOURCE_GROUP_INPUT` give the same witness order." | For transaction sources the source is only a hint and `index` is the absolute witness index; for group sources the index is mapped through the group's input indices. | RFC9 L515-520; `ckb/script/src/syscalls/load_witness.rs:32-44` |
| 18 | "A transaction is included in the next block once accepted." | Two-step confirmation: proposal then commitment with window (2, 10); earliest commit is 2 blocks after proposal; `since` block targets already add `1 + w_close`. | RFC20 L77-113; `ckb/spec/src/consensus.rs:48`; `ckb/script/src/verify_env.rs:84-92` |
| 19 | "Mining rewards are spendable like any other cell." | Cellbase outputs (as inputs or deps) are rejected with `CellbaseImmaturity` until 4 epochs after their block. | `ckb/spec/src/consensus.rs:52-54`; `ckb/verification/src/transaction_verifier.rs:431-474` |
| 20 | "Dep groups are just a convenience bundle." | They are consensus objects: data must parse as `OutPointVec` or the transaction fails with `InvalidDepGroup`, and the expanded dep count is capped at 2048. | `ckb/util/types/src/core/cell.rs:33, 645-660, 815-830` |
| 21 | "CKB-VM is plain RV64IMC." | v0 is rv64imc; v1 added the B extension and macro-op fusion; v2 adds more MOPs and spawn. Atomic instructions emitted by recent Rust must be lowered. | RFC3 L15; RFC33 L64-66; RFC49 L24-40; `ckb-std/README.md:45-53` |
| 22 | "xUDT is deployed with `hash_type: type` like sUDT." | xUDT's listed deployment uses `data1` under a zero lock (immutable); sUDT and ACP use `type`. | RFC52 L331-337; RFC25 L108-111; RFC26 L257-262 |
| 23 | "RFC 46 is the complete syscall reference." | Its CKB2023 rows (`ckb_get_memory_limit`, `ckb_set_content`) describe a design that did not ship; the actual v2 syscalls are spawn/pipe/read/write/wait/process_id/inherited_fds/close/load_block_extension per RFC 50 and the node. | RFC46 L31-34; RFC50 L28-36; `ckb/script/src/syscalls/mod.rs:92-100` |
| 24 | "Fiber invoices are Lightning (BOLT-11) invoices." | Fiber invoices are Molecule-encoded, compressed, bech32m with `fibb/fibt/fibd` HRPs and explicitly not compatible; cross-chain compatibility is handled by the hub. | `fiber/docs/specs/payment-invoice.md:5-9` |
