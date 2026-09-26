# CKBuilder implementation ledger

User-approved scope: 26 September 2026. Branch: `codex/ckb-learning-platform`.

- [x] Separate Next.js application; existing documentation and exercises preserved.
- [x] PostgreSQL schema, single-use signed challenges, secure sessions and account-switch handling.
- [x] Durable job queue, isolated-worker admission, bounded execution, transactional grading and XP.
- [x] Six modules, 60 authored exercises, six checkpoints, transfer variants and source citations.
- [x] Diagnostic placement, prerequisite progression, misconception repair, hint-aware reinforcement and delayed mastery.
- [x] Today, learning path, practice, Monaco workspace, saved playground, ZIP export and transaction inspector.
- [x] Contextual tutor integration, progressive authored hints and provider-outage fallback.
- [x] Off-chain XP ledger, aliases and opt-in leaderboards, private squads, reflections and reporting.
- [x] Rust compilation, CKB-VM transaction fixtures, and committed local-devnet counter creation/increment.
- [x] Optional explicitly signed testnet-marker flow implemented; not broadcast during development.
- [x] Responsive reading/quizzes, keyboard navigation, draft protection and readable failure states.
- [x] Local tests, reference validation, production build, browser checks and operational documentation.
- [ ] Dedicated Linux gVisor deployment and full authoritative-submission acceptance run.
- [ ] Human JoyID and UTXO Global wallet smoke tests and optional testnet signing.
- [ ] Configured live AI provider, quality/cost evaluation and deployed HTTPS validation.
- [ ] Assistive-technology audit, moderation coverage, retention policy and 15–20-developer pilot.

See `VERIFICATION.md` for observed evidence and remaining release gates. No paid infrastructure was provisioned. No mainnet transaction was created. The worker never falls back to executing learner code on the host or ordinary Docker.
