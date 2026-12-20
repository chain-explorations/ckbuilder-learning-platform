# Local verification — 26 September 2026

## Observed results

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `APP_TEST_URL=http://localhost:3026 TEST_DATABASE_URL=… npm test` | 24 passed; zero failures or skipped tests |
| `npm run validate:content` | 120 authored TypeScript cases passed |
| `docker build -t ckbuilder-runner:1 worker` | Pinned compiler image built |
| `npm run validate:runner` | 36 authored Rust/CKB/CCC cases passed; devnet contract compiled |
| `npm run build` | Production build passed |
| `npm run worker` on Docker Desktop | Correctly refused to start without `runsc` |
| `npm run ops:report` | Queried live PostgreSQL; zero real learners after fixture-account cleanup |

Tests cover cryptographic login, expiry/replay/identity/domain rejection, diagnostics, misconception repair, delayed independent mastery, hint usage, idempotent awards, transactional worker retries, assisted checkpoint transfer, workspace ownership/revisions, privacy, squad capacity and the live HTTP learning flow. Database tests use isolated schemas; HTTP/devnet tests remove their own fixture accounts only.

Browser checks used the actual running app in Chrome: desktop dashboard/editor, responsive 390×844 reading and quizzes, wallet chooser limited to JoyID and UTXO Global CKB, Monaco editing, a successful TypeScript result, a five-second infinite-loop timeout followed by a successful corrected run returning `61`, draft-preserving navigation cancellation, and a clean reload after fixing CCC's pre-hydration custom-element initialization. A real user's wallet was not signed by the agent. The Mac locked during a final login-cancellation/draft-guard recheck, leaving that last UI interaction unverified.

The reference-container checks execute only reviewed repository reference programs in ordinary Docker. They validate Rust compilation, valid/invalid CKB-VM fixture behavior and CCC imports. They do **not** validate gVisor or authorize untrusted learner execution on this Mac.

## Committed local devnet evidence

CKB 0.208.0, loopback RPC, pinned offckb genesis. The reviewed counter script was deployed and the real API created and incremented a cell. An invalid proposed transition was rejected.

| Receipt | Block | Transaction |
|---|---|---|
| Contract deployment | 200 | `0x7d5e16be52877e5adcbe9b127532b30f591776ad8f3feb42e9f67c2141fff2fd` |
| Create value 0 | 212 | `0x6a98adefe90cc4943310dd04aac040c93f5eb21bba95968ab541799297ca79bc` |
| Increment to 1 | 215 | `0xb090efbdf261696a19f8d1b88131c8d4d91fadf3c20a4b2054844f6de0ba6ab3` |

The local evidence JSON is in ignored `artifacts/verification/devnet.json`. These are local-chain receipts, not public testnet receipts. No faucet, funded learner account or mainnet spending was used.

## Release gates and limitations

- Deploy a dedicated Linux `runsc` worker and verify real submitted-code jobs, resource limits, cancellation/recovery and tenant isolation there. The local app returns a recoverable grader-unavailable error until a worker is healthy.
- Manually verify JoyID passkey and UTXO Global CKB login with real wallets. The native CKB signing scheme is tested cryptographically; that is not a substitute for both provider UIs.
- Configure and disclose a tutor provider, evaluate coaching quality and confirm outage behavior in deployment. Locally, authored fallback and persisted conversations are tested; live AI quality/cost is not.
- Verify deployed HTTPS/session cookies and preview-domain separation. Optional testnet completion requires an explicit human signature and funds; it has not been broadcast.
- Audit accessibility with assistive technology, define data retention and moderation operations, then conduct the planned developer pilot. Analytics code is implemented; retention and learning gains have not been measured with real learners.
- `npm audit --omit=dev` reports 22 low-severity dependency findings (zero moderate/high/critical), propagated from the `elliptic` advisory GHSA-848j-6mx2-7j84 in the wallet dependency tree. The offered breaking downgrade was not applied. Reassess upstream wallet dependencies before release.
- Devnet broadcasts and database receipts span separate systems; a process failure after commitment may require operator reconciliation from chain receipts before retrying. This local capstone service is not a production treasury service.
- CI is committed in `.github/workflows/platform.yml`; its equivalent local checks passed, but no remote CI run or deployment is claimed.

## Active local setup

Web: `http://localhost:3026`; preview: `http://localhost:3027`; PostgreSQL: loopback port 55439; devnet RPC: loopback port 8114. `CKBUILDER_DEVNET=1` is set in the ignored local `.env`; tutor credentials are empty. The app, preview, PostgreSQL and local chain were left running for inspection. Authoritative workers remain stopped.

Use the exact startup, compiler-image, worker and deployment commands in `README.md` to reproduce this setup. No secret or local chain data is committed.

## Local re-check — 8 October 2026

Run against the working tree on this Mac (PostgreSQL in the existing `platform-db-1` container, app on 3026, preview on 3027).

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run validate:content` | 120 authored TypeScript cases passed |
| `APP_TEST_URL=http://localhost:3026 TEST_DATABASE_URL=… npm test` | 38 passed, 0 failed, 0 skipped |
| Curriculum count | 6 modules × 10 exercises + 6 checkpoints = 66 activities, 20 quizzes |

Changes verified in the browser as a guest: quiz options are no longer answer-first (17 of 20 authored quizzes and all 20 transfer variants previously put the key in position A), a wrong guest answer returns practice feedback without XP, and the "Work in shannons" preview starts from `"61"` instead of the capacity object every exercise previously shared.

Not re-verified today: `npm run build` (the dev server was using `.next`), `validate:runner`, and the authoritative worker. Colima currently registers only `runc`, not `runsc`, so `npm run worker` refuses to start until gVisor is registered in the VM again. `CKBUILDER_DEVNET=1` is not set in the local `.env`, and no devnet was running, so the capstone was not exercised.

## 15 October 2026: evidence-backed curriculum and node-verified content

Run in a Linux container (x86_64, Node 22.22, Postgres 16) with the official `ckb_v0.208.0_x86_64-unknown-linux-gnu` release (sha256 `f210e584cf762c73250ae9af3fd725ff4f0856b8a506cf09a44ee5e5542b526c`) started through `npm run devnet`.

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run validate:content` | 62 authored TypeScript cases passed |
| `npm run verify:chain` | 19 of 19 chain fixtures matched the node's verdict; verbatim errors and transaction hashes in `docs/evidence/chain-evidence.json` |
| `npm run check:evidence` | 53 exercises, all with knowledge components and error classes; 27 backed by node-verified fixtures; every fixture cited |
| `TEST_DATABASE_URL=… npm test` | 36 passed, 0 failed, 2 skipped (HTTP flow needs a running app; runner needs Docker with runsc) |

Not run here: `validate:runner` (Rust and CKB-VM cases need the Docker runner image), the production build, and browser checks. The Rust, CKB-VM and devnet counter exercises are unchanged by this pass.

What changed. The curriculum went from 60 to 53 exercises. Twenty-two were removed because they taught no CKB knowledge component (generic array filtering, set deduplication, string comparison, status mapping, Rust trivia, platform wallet policy) or duplicated another exercise on the same component. Nine were added from what the node actually says: reading a fee rejection, the SDK rounding a cell up to its occupied size, decoding `since`, Unknown versus Dead resolution errors, secp256k1 error codes -31 and -3, ScriptNotFound under the wrong `hash_type`, verification order, outputs_validator as policy, and an adversarial counter type script. "Fee-rate rounding" now uses the in-block size (serialized size plus 4 bytes), which the node enforced at 464 shannons where the old formula predicted 460.

Two findings from the node that the old content got wrong or hid: CCC's `Transaction.from` raises any authored output capacity to its occupied size, so an SDK-built transaction can never show a learner the 61 CKB rejection (the fixtures patch the wire form to prove the node rejects one shannon short); and the relative-block `since` value for 1000 blocks is `0x80000000000003e8`, not `0xc0...` (which is a relative timestamp).

Structural changes: `Exercise` gained `kcs`, `classes` and `fixtures`; `src/lib/evidence.ts` holds them by title and throws for any exercise without an entry; quiz transfer scenarios and additional concepts are keyed by title so renumbering cannot rebind them; checkpoints keep index 11 and modules keep at most ten exercises because `validation.ts`, `learning.ts` and `platform.tsx` depend on that shape. `tests/domain.test.ts` now asserts evidence instead of ten exercises per module, and the delayed-recall test uses the current "cells" exercises.
