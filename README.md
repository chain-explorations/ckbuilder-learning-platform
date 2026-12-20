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

- Browse lessons, search concepts, edit multiple files, run TypeScript/CCC previews, and export ZIP projects. Guest code drafts and answer selections are saved in this browser; sign-in imports a draft when the account has no saved workspace, and an existing account workspace offers an explicit browser-draft import.
- Guests get immediate right/wrong feedback on concept questions through a stateless practice check. It stores nothing, awards no XP, and is refused for signed-in sessions, which must use the recorded answer route. Option order is a stable per-question shuffle, so the answer's position carries no signal.
- Each code exercise's preview starts from that task's own sample input shape (the first authored case's input). Expected outputs and the remaining cases stay server-side.
- With PostgreSQL: wallet sessions, quizzes, diagnostics, autosaved work, reflections, XP ledger, mastery states, opt-in leaderboards, squad invitations, progress visibility, owner removal, and reports.
- Authored hints and ordinary practice remain available without AI credentials. Tutor conversation history is persisted.
- Hinted success is retained in learning evidence. Multiple hints trigger independent transfer practice; hinted attempts do not establish mastery.
- A solution reveal marks that exercise assisted permanently. A changed batch task or counter-decrement task lets the learner demonstrate transfer independently. Its award belongs to the original exercise family, so it cannot create extra XP.

TypeScript preview results never award XP. The UI reports an offline grader when no healthy isolated worker is available.

## Authoritative grading on Linux

Run workers on a dedicated Linux host with Docker and **gVisor `runsc` registered as a runtime**. The worker refuses to start without it. Do not mount Docker's socket into the web app or preview service.

For local macOS development, a Colima Linux VM with gVisor can run the worker. Set `DOCKER_HOST` to its Docker socket and `RUNNER_WORKDIR` to a directory that Colima mounts at the same path as the Mac, such as a workspace-local ignored directory. This local setup verifies the grading path; use a dedicated Linux host and separate credentials for a deployed pilot.

```sh
docker build -t ckbuilder-runner:1 -f worker/Dockerfile worker
npm run worker
```

Give the worker its own database credential and restrict network access to the database and container runtime. It needs no wallet or AI credential. The app and worker must run the same curriculum version. Publish the app only after reference validation passes; content and tests are versioned in source.

Each job has a disposable `runsc` container, no network, a read-only image and source mount, a non-root user, no capabilities, one CPU, 768 MiB memory, 128-process limit, bounded temporary storage, and time/output limits. Expected answers and scoring remain in the worker supervisor. Source files cannot supply package manifests or new dependencies. Rust compiles offline with pinned manifests and the image's lockfiles; CKB tasks produce RISC-V binaries and run actual transaction fixtures using `ckb-testtool` and CKB-VM.

Worker heartbeats gate job admission. PostgreSQL claims jobs with `SKIP LOCKED`; stale running jobs become recoverable errors. Attempts and XP commit in the same transaction. Duplicate request IDs and retries cannot duplicate awards. Run jobs do not award XP.

Docker Desktop on this Mac does not expose `runsc`, but the local Colima VM now does. A submitted reference exercise completed through the Colima `runsc` worker with both checks passing. To resume this local setup after a reboot, start Colima without changing the active Docker Desktop context, then run the worker from this directory with the ignored `.env` file:

```sh
colima start --activate=false
npm run worker
```

The ignored `.env.local` points tutoring at the local Ollama OpenAI-compatible endpoint with `qwen2.5-coder:3b`; start Ollama if it is not already running. `validate:runner` runs repository-authored reference code in ordinary Docker and is separate from the verified `runsc` submission. A dedicated Linux worker and sandbox review remain release gates for a deployed pilot.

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

Set `TUTOR_API_URL` to an approved OpenAI-compatible chat-completions endpoint and `TUTOR_MODEL`. A server-wide `TUTOR_API_KEY` is optional when learners supply a personal token in Settings. Personal tokens stay in browser storage and are sent through the authenticated tutor route only when a question is asked; the server forwards the token to the configured endpoint without storing it in tutor messages. The request includes the current learner background, reviewed lesson, recent diagnostics, current files, latest run feedback, and conversation context. Choose and disclose the provider before a pilot. Requests are capped at 30 per learner per hour, with a 30-second timeout and an output-token limit. The prompt requests guided hints and citations; model adherence is not a scoring authority. Missing configuration and failed requests return authored help.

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

## Content evidence and the node as grader

Every exercise carries its evidence: the knowledge components it serves, the real-world error classes it targets, and the chain fixtures that verify its protocol claim against a pinned CKB node. See `docs/evidence/README.md`.

```
npm run devnet          # pinned CKB 0.208.0 on 127.0.0.1:8114
npm run verify:chain    # submit every chain fixture; record the node's verdicts
npm run check:evidence  # fail on any exercise without evidence or any unverified fixture
npm run ci:content      # typecheck + authored cases + chain fixtures + evidence check
```

`.github/workflows/content-ci.yml` runs the same sequence on every change to the curriculum, the fixtures or the evidence.
