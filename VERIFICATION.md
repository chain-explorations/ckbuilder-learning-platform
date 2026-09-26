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
