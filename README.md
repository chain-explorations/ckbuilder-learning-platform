# CKBuilder learning platform

A separate Next.js application beside the existing CKBuilder study material. Six modules contain 60 authored exercises and six checkpoints. The learning loop includes a wallet-owned account, a short diagnostic, deterministic recommendations, browser coding, isolated grading, contextual tutoring, off-chain XP, private study squads, and a counter capstone.

## Local application

Requires Node 24 and Docker for PostgreSQL. No funded wallet is needed for login.

```sh
npm ci
cp .env.example .env
docker compose up -d db
npm run db:migrate
npm run dev
```

In a second terminal in this directory:

```sh
npm run preview
```

Open **http://localhost:3026**. The independent browser preview runs at **http://localhost:3027**. `.env` is read by both Next.js and the Node scripts. Do not commit it. Port 55439 is the local PostgreSQL port; the example password is for this loopback-only development database.

Use JoyID or UTXO Global's CKB signer, then sign the server-issued message. A connection alone does not authenticate. Accounts are keyed by verified signing identity and scheme, not by unverified addresses. Switching identities signs out the previous account. Registration never requests seed phrases or sends a transaction.

The wallet chooser and native CKB cryptographic login are checked locally. Real JoyID passkey and UTXO Global extension signature flows still require a human wallet smoke test before a public pilot.

## What works without external services

- Browse lessons, search concepts, edit multiple files, run TypeScript/CCC previews, and export ZIP projects.
- With PostgreSQL: wallet sessions, quizzes, diagnostics, autosaved work, reflections, XP ledger, mastery states, opt-in leaderboards, squad invitations, progress visibility, owner removal, and reports.
- Authored hints and ordinary practice remain available without AI credentials. Tutor conversation history is persisted.
- Hinted success is retained in learning evidence. Multiple hints trigger independent transfer practice; hinted attempts do not establish mastery.
- A solution reveal marks that exercise assisted permanently. A changed batch task or counter-decrement task lets the learner demonstrate transfer independently. Its award belongs to the original exercise family, so it cannot create extra XP.

TypeScript preview results never award XP. The UI reports an offline grader when no healthy isolated worker is available.

## From course preview to builder project

`/course` is a public overview of the six-module path. Visitors can inspect the first lesson without a wallet; signing a wallet message is needed only to save progress. The guest lesson and current Builder Lab prompt remain readable if PostgreSQL is unavailable.

After an independent pass on the module-six code checkpoint and a committed local-devnet counter increment, a learner can publish a project page at `/p/<id>`. Publishing is explicit. The page snapshots the **exact files from the passed grader job**, the learner's explanation, and the separately committed devnet receipt. It does not use files edited after the pass. The receipt belongs to CKBuilder's reviewed counter contract, not to the learner's submitted script; both the editor and public page say so. Alias display is optional, and the learner can update or withdraw the page. Publishing includes the source snapshot, so the learner must review it for personal information first. No wallet identity or tutor conversation is published.

Community → Builder Labs presents one authored, applied prompt per UTC week. A learner can save a private reflection and optional HTTPS artifact link, revisit a related exercise, and ask a squad for critique. Entries are self-reported and earn no XP or mastery credit. The initial four prompts rotate; add and review further prompts before a longer pilot. This is a continuation loop, not a verified opportunity marketplace or mentoring service.

The lab links to the live CKB GitHub issues and discussions and Nervos Talk for possible next contributions. It does not cache listings or label any specific item open; learners must check current status at the source.

## Authoritative grading on Linux

Run workers on a dedicated Linux host with Docker and **gVisor `runsc` registered as a runtime**. The worker refuses to start without it. Do not mount Docker's socket into the web app or preview service.

```sh
docker build -t ckbuilder-runner:1 -f worker/Dockerfile worker
npm run worker
```

Give the worker its own database credential and restrict network access to the database and container runtime. It needs no wallet or AI credential. The app and worker must run the same curriculum version. Publish the app only after reference validation passes; content and tests are versioned in source.

Each job has a disposable `runsc` container, no network, a read-only image and source mount, a non-root user, no capabilities, one CPU, 768 MiB memory, 128-process limit, bounded temporary storage, and time/output limits. Expected answers and scoring remain in the worker supervisor. Source files cannot supply package manifests or new dependencies. Rust compiles offline with pinned manifests and the image's lockfiles; CKB tasks produce RISC-V binaries and run actual transaction fixtures using `ckb-testtool` and CKB-VM.

Worker heartbeats gate job admission. PostgreSQL claims jobs with `SKIP LOCKED`; stale running jobs become recoverable errors. Attempts and XP commit in the same transaction. Duplicate request IDs and retries cannot duplicate awards. Run jobs do not award XP.

Docker Desktop on this Mac does not expose `runsc`. The application therefore keeps authoritative submissions offline here. `validate:runner` runs only repository-authored reference code in ordinary Docker to check the compiler and VM. **That command does not prove gVisor isolation and is not a learner-code fallback.** A Linux worker deployment and sandbox acceptance run remain release gates.

## Counter capstone on a local development chain

The bootstrap downloads the official CKB 0.208.0 release and checks its GitHub asset SHA-256. Alternatively provide `CKB_BINARY` pointing to an installed official binary. Configuration, chain data, and receipts stay under ignored `artifacts/devnet`; global offckb settings are untouched. RPC and P2P bind to loopback.

```sh
npm run devnet
```

In another terminal:

```sh
docker build -t ckbuilder-runner:1 -f worker/Dockerfile worker
npm run validate:runner
npm run devnet:deploy
```

Set `CKBUILDER_DEVNET=1` in `.env`, then restart the app. In any module-six workspace, create a counter and propose the next value. The capstone contract supports zero-valued creation and exact checked increments with one input/output per script group. Receipts are stored only after chain commitment. A pinned genesis check prevents the public offckb fixture key from being used on another network.

The local chain is an optional runtime dependency during deployment, but devnet execution is required to finish the capstone. It does not require the learner's real wallet funds. The reviewed capstone contract lives in `contracts/counter/main.rs`; the learner's introductory script graders are separate fixture exercises.

After a committed devnet increment, the UI offers an optional testnet completion marker. It prepares a 200 CKB self-owned cell, displays its destination and fee, then requires the learner to click **Sign and broadcast with wallet**. The backend separately verifies commitment and the recent random marker. No testnet step was executed during automated development. A faucet or missing funds must not block local completion. No mainnet path exists.

## Tutor configuration

Settings accepts a learner's CKB AI token and saves it in that browser's `localStorage`, scoped to the signed-in CKBuilder account ID. The input is masked, and the learner can replace or remove the token. This is a local preference only: the current tutor does not read or transmit it, and no token is stored in PostgreSQL. Browser storage is accessible to scripts on the same origin, so learners should avoid saving tokens on shared devices.

Set `TUTOR_API_URL` to an approved OpenAI-compatible chat-completions endpoint, `TUTOR_API_KEY`, and `TUTOR_MODEL`. This sends the current learner background, reviewed lesson, recent diagnostics, current files, and conversation context to that provider. Choose and disclose the provider before a pilot; keep the key server-side. Requests are capped at 30 per learner per hour, with a 30-second timeout and an output-token limit. The prompt requests guided hints and citations; model adherence is not a scoring authority. Missing credentials and failed requests return authored help.

Live model quality, token cost, and provider behavior remain unverified until a provider is configured.

## Verification

See [the observed verification record](VERIFICATION.md) and [implementation ledger](IMPLEMENTATION.md) for current evidence and release gates.

```sh
npm run typecheck
npm run validate:content
TEST_DATABASE_URL=postgres://ckbuilder:ckbuilder_local@127.0.0.1:55439/ckbuilder npm test
# Start the app first. HTTP test expects the grader to be offline and tutor unconfigured.
APP_TEST_URL=http://localhost:3026 TEST_DATABASE_URL=postgres://ckbuilder:ckbuilder_local@127.0.0.1:55439/ckbuilder npm test
npm run validate:runner
npm run build
```

Database tests create an isolated temporary schema and remove only that schema. The HTTP test creates its own wallet identity and removes its own test account. No existing user data is reset. `validate:runner` compiles authored Rust, executes valid/invalid CKB-VM fixtures, validates CCC imports, and exports the capstone binary. `REFERENCE_IDS` can select affected reference exercises during development.

Before the pilot, validate a real Linux `runsc` job end to end, both wallet providers, HTTPS cookies across deployed origins, live AI fallbacks, accessibility with assistive technology, and the optional testnet flow with a human signer. Recruit the planned 15–20-person pilot only after these gates.

## Operations and deployment

`npm run ops:report` prints aggregate learning and service metrics: verified first activity, return after seven days, independent checkpoint passes, delayed repeated success, grading latency, and quota usage. Infrastructure and AI spend must be joined with provider billing; XP and return counts are not learning-outcome measures by themselves.

Deploy the web app, preview service, PostgreSQL, Linux workers, and optional local-chain service as separate processes. Use HTTPS, set `APP_ORIGIN` and build-time `NEXT_PUBLIC_PREVIEW_ORIGIN` to distinct origins, and proxy the preview port without forwarding app cookies. Prefer a separate registrable domain for preview. Keep PostgreSQL private and back it up. Use per-service credentials, proxy request limits, logs with no code/signature payloads, and image digests from the validated build. The sample compose file starts only local PostgreSQL and provisions no paid service.

Private code and tutor chats never appear in squad responses. Public rankings expose aliases and points only and require opt-in; wallet control does not prove one-person uniqueness. Reports are stored for an operator to triage (`reports` table); no automated moderation verdict or external message is sent. Establish moderation coverage and retention policy before inviting learners. Keep reports unresolved until human review; the report metric intentionally counts all stored reports.

Learning concepts and tests are in `src/lib/curriculum.ts`. Each exercise includes its content version and official documentation sources. Source study material remains in the parent workspace, especially weeks one and two. The practice-focused teaching direction follows the approved research on own-word explanations, progressive hints, deliberate practice, and small study groups. This implementation makes no claim to be the first CKB learning platform.

## Learning insights and shared explanations

After a verified failed attempt, the workspace shows a sourced question about the concept. A wrong answer that clearly signals a known misconception can produce a more specific hypothesis; other failures stay labeled uncertain. The tutor receives this trusted attempt context and asks for a prediction or counterexample. Capacity lessons also show the arithmetic for the learner's sample input; the trace is educational and never reveals hidden grading cases. The ordinary practice flow still works without model credentials.

Signed-in learners can write a teach-back explanation below an exercise, ask the tutor to challenge it, and save a private draft. **Submit for review** is an explicit separate action and requires a verified independent pass on that exercise. Drafts and pending cards are visible only to their author. The learner can withdraw a pending or published card at any time. Publication shows the learner's alias only when they opted in. Published cards show the authored CKB source and disappear from the library if the exercise version changes until reviewed again. Cards and AI feedback never award XP.

An operator reviews pending cards locally:

```sh
npm run knowledge:pending
npm run knowledge:review -- <card-uuid> approve
npm run knowledge:review -- <card-uuid> reject "Explain the correction needed"
```

The operator must check the explanation against the linked source and example before approving. The review command is never exposed as a browser endpoint. AI can coach and help learners refine their words; it cannot publish knowledge automatically. Squad members can now run a structured, exercise-linked claim → peer challenge → author synthesis discussion. Posts are visible only to current members, stay separate from private code and tutor chat, and earn no XP. The weekly discussion has a per-member rate limit and a squad size cap. Existing squad reporting and owner removal controls apply.

## Promoting reviewed explanations into lessons

After a card is published, an operator can check it against the linked source and make it a supplemental note on that exercise. Only one promoted note is shown per exercise. The authored lesson, answer key, and grader stay in source control. The note disappears automatically if the author withdraws the card or the exercise version changes. The operator can remove the promotion without changing the published library card.

```sh
npm run knowledge:promote -- <published-card-uuid> promote "Checked against the linked CKB source and example"
npm run knowledge:promote -- <published-card-uuid> remove
```

Promotion is an operator-only command, not a learner API or AI decision. The database must first be migrated with `npm run db:migrate`. A real AI provider is still optional and has not been configured or evaluated in this local environment; authored teaching and the structured peer flow remain functional without one.

## Progressive discovery in the interface

Learning Path and Practice open on the recommended challenge and current module. The module map, remaining exercises, and checkpoints remain available through explicit controls. Profile highlights skills needing attention, with full skill evidence, badges, and account settings expandable. The knowledge library, leaderboard, and squad spaces reveal longer lists only on request. Search and direct exercise navigation still provide access to every authored activity.

The Knowledge page includes a clearly labeled, source-linked illustrative sample when no real cards have been reviewed yet. It shows an initial explanation, a tutor question, a peer challenge, and a revised synthesis without creating a fake learner or a fake review record.
