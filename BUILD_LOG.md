# Build log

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
