# Build log

This file records genuine activity only. Add one entry for each actual assignment day using the exact prescribed format. Do not infer the release date or backdate entries.

## Day 1 — 2026-12-17
**Hours worked:** To be confirmed by the candidate.
**Shipped today:** Initial GitHub repository planning files, including project guidance, requirements map and roadmap. Next.js app not yet implemented.
**Learned:** The brief requires six complete MVP features, extensive business documentation and a dated multi-day Git history.
**Stuck on:** Assignment release date and preferred local development environment not yet confirmed.
**Tomorrow:** Scaffold the app and CI; begin verified model catalogue and cost-engine work.

> If December 17 is not the actual first assignment day, correct the heading and date to match the real schedule. Fill hours with actual time spent, not estimates.

## 2026-12-17 — M1 catalogue implementation

- Inspected the empty repository and confirmed there were no project instructions,
  source files, scaffold or prior commits. Added minimal TypeScript/ESLint/Vitest setup.
- Read live official pricing/model/cache/batch documentation for six providers.
  Recorded 20 API entries, with unpriced enterprise models and unverified optional
  features explicitly unavailable. Added the pricing source ledger.
- Implemented typed provider-specific rate bands, deterministic queries, feature
  support checks, catalogue validation and a six-task quality evidence matrix.
- Added 27 offline tests. Final `npm run typecheck`, `npm run lint`, and `npm test`
  all passed (27/27 tests). An executed audit found three vulnerabilities in the
  initial development toolchain; upgraded to Vitest 5.1.2 and current ESLint tooling.
  The upgrade install audited 128 packages and reported zero vulnerabilities.
- Marked M1 complete and documented M2's consumer contract and unresolved source/
  task-evidence gaps. M1 does not claim universal feature or task coverage.
- No UI, provider calls, cost engine, secrets, or fabricated benchmark scores added.

## 2026-12-17 — Remote history integration

- Fetched the six existing GitHub planning commits and read AGENTS.md and
  the assignment requirements, roadmap and project state.
- Merged the independent planning and M1 histories, preserving both.
  Resolved documentation conflicts by retaining the assignment scope and
  full roadmap while recording actual M1 implementation and checks.
- Clarified that the initial empty repository observation applied to the
  local checkout; the remote already held planning files. M0 remains incomplete.
- Re-ran `npm run typecheck`, `npm run lint`, and `npm test` after reconciliation;
  all passed, including 27 offline tests. Application/library code was unchanged.

## 2026-12-17 — M2 deterministic cost engine

- Read project guidance, requirements/state, quality evidence and existing pricing
  code. Reused the M1 catalogue/query interfaces; no new dependencies were added.
- Implemented runtime workload validation, multi-line base cost, conditional cache
  read/write/storage arithmetic, eligible batch partitions, justified routing,
  complete scenario comparison and separate assumed Meterline discount.
- Added combined-context and known output-limit checks. Revisited official cache
  documentation and summarisation/RAG evidence: added basic-only Haiku summaries,
  preserved RAG uncertainty, and removed an unverified Flash-Lite creation-billing
  assumption. No base prices or fabricated benchmark scores were introduced.
- Added 44 cost-engine tests, including exact-dollar expectations, independent
  request-by-request arithmetic, final-cost ranking and a 64-case savings/traffic
  grid. Re-ran `npm run typecheck`, `npm run lint`, and `npm test`: all passed;
  71 tests total across two files. No network requests are required by tests.
- Documented actual estimator assumptions and unsupported cases in TESTS.md,
  docs/COST_ENGINE.md and project state; marked M2 complete for review. No UI,
  database, API integrations, LLM recommendations or deployment work was performed.
