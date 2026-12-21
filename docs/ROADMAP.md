# Implementation roadmap

Order is provisional. Customer conversations, documentation, and Git hygiene run in parallel throughout.

- [x] M0 — Scaffold Next.js TypeScript app, lint/typecheck/test scripts, and GitHub Actions CI.
  Completed during M3. Local build/start and tooling verified; backend baseline
  7114971 has a verified green GitHub-hosted CI run.
- [x] M1 — Model pricing schema, verified official source catalogue, quality evidence and task-specific tiers.
  Completed 2026-12-17. See PROJECT_STATE.md for explicit unavailable prices/features
  and uncertain quality placements; type-check, lint and 27 offline tests passed.
- [x] M2 — Pure deterministic cost engine, interactions and non-double-counting tests.
  Completed 2026-12-17: multi-line scenarios, quality/context-filtered alternatives,
  conditional cache/batch/routing and separate Meterline assumption. All 71 tests,
  type-check and lint pass; see TESTS.md and docs/COST_ENGINE.md for limits.
- [ ] M3 — Responsive design system and landing page.
  Initial implementation passed build/80 tests. December 21 documentation added
  genuine desktop screenshots and one production calculation. Full mobile/320px,
  keyboard and Lighthouse checks remain pending; no broad browser sign-off.
- [ ] M4 — Editable, persistent multi-workload intake.
  Implementation polished 2026-12-19: inline validation/focus, versioned drafts,
  explicit optional cache assumptions, real M2 estimates and updated copy. Lint,
  type-check, 111 tests and production build passed then. Production desktop
  example/calculation observed December 21; reload/keyboard/320px acceptance checks
  remain unverified, so this milestone is not fully signed off.
- [x] M5 — LLM natural-language intake with server-side validation, inference indicators, timeout/manual fallback, rate and spend caps.
  Implemented 2026-12-19 for one persistent Node host with a shared local SQLite
  ledger. Six-process atomic reservation tests, 144 total tests, lint, type-check
  and production build passed. AI is OFF until configured; multi-host/serverless
  requires a different shared backend. No live paid call or deployment claimed.
- [x] M6 — Results dashboard, per-line comparisons and lever chart.
  Implemented 2026-12-20: M2-backed summaries, zero-to-three alternatives/evidence,
  signed incremental chart, opt-in engine-recalculated Meterline, accessible
  navigation and honest edge states. Lint/type-check, 163 tests and build passed.
  Comprehensive browser/Lighthouse QA remains open; M7/M8 now add real persistence.
- [x] M7 — Persistence and lead capture.
  Enabled 2026-12-21 after real restricted-role/TLS/pooler, rollback flow and forged
  ingress-header checks. Actual Vercel report and private synthetic lead persisted;
  duplicate lead retry returned the same ID. Shared durable rate actions and
  cross-origin denial verified. Full paid-AI budget policy remains separately gated;
  no destructive integration test was run against production.
- [x] M8 — Public share links and dynamic Open Graph image with PII separation.
  Actual saved report returned 200/read-only/noindex, correct M2 values/canonical
  metadata and PNG, excluding synthetic email/company/lead ID. Missing reports
  still use safe fallback. Browser visual/Lighthouse QA remains separate/open.
- [ ] M9 — Transactional email delivery and abuse controls.
  Resend acknowledgement/durable claim/idempotency and failure states implemented
  with mocks. No key, verified sender or live delivery test; no recurring alerts.
  Storage is deployed, but email remains explicitly OFF. No Resend setup performed.
- [ ] M10 — End-to-end tests, CI green, mobile Lighthouse audits, performance/accessibility polish.
- [ ] M11 — All assignment documentation and **three real customer interviews** completed.
  December 21: original eight-page PDF consulted; architecture, business plans,
  retrospective draft, full test manifest and submission audit prepared. Required
  interviews remain 0/3 evidenced; personal ratings/prompt history/hours need input.
- [ ] M12 — Screenshots, demo video, deployed URL and final submission audit.
  Production URL, three genuine desktop screenshots and audit now exist. Demo video,
  mobile/browser completion and Lighthouse evidence remain absent; no Lighthouse
  audit or video was initiated by this task. See SUBMISSION_AUDIT.md.

## Priorities

1. Full six-feature MVP + all mandatory file requirements.
2. Correctness and defensible pricing/savings calculations.
3. Excellent user trust and responsive results page.
4. Bonus features only if scope and time permit.
