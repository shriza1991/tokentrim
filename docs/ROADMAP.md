# Implementation roadmap

Order is provisional. Customer conversations, documentation, and Git hygiene run in parallel throughout.

- [ ] M0 — Scaffold Next.js TypeScript app, lint/typecheck/test scripts, and GitHub Actions CI.
  M1 prerequisites are present: strict TypeScript, ESLint and Vitest scripts.
  Next.js application scaffolding and CI remain outstanding.
- [x] M1 — Model pricing schema, verified official source catalogue, quality evidence and task-specific tiers.
  Completed 2026-12-17. See PROJECT_STATE.md for explicit unavailable prices/features
  and uncertain quality placements; type-check, lint and 27 offline tests passed.
- [x] M2 — Pure deterministic cost engine, interactions and non-double-counting tests.
  Completed 2026-12-17: multi-line scenarios, quality/context-filtered alternatives,
  conditional cache/batch/routing and separate Meterline assumption. All 71 tests,
  type-check and lint pass; see TESTS.md and docs/COST_ENGINE.md for limits.
- [ ] M3 — Responsive design system and landing page.
- [ ] M4 — Editable, persistent multi-workload intake.
- [ ] M5 — LLM natural-language intake with server-side validation, inference indicators, timeout/manual fallback, rate and spend caps.
- [ ] M6 — Results dashboard, per-line comparisons and lever chart.
- [ ] M7 — Persistence and lead capture.
- [ ] M8 — Public share links and dynamic Open Graph image with PII separation.
- [ ] M9 — Transactional email delivery and abuse controls.
- [ ] M10 — End-to-end tests, CI green, mobile Lighthouse audits, performance/accessibility polish.
- [ ] M11 — All assignment documentation and **three real customer interviews** completed.
- [ ] M12 — Screenshots, demo video, deployed URL and final submission audit.

## Priorities

1. Full six-feature MVP + all mandatory file requirements.
2. Correctness and defensible pricing/savings calculations.
3. Excellent user trust and responsive results page.
4. Bonus features only if scope and time permit.
