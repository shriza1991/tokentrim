# Automated verification

## Final documentation checkpoint — 2026-12-21

Executed lint and strict type-check successfully; `npm test -- --reporter=json
--outputFile=.vercel/submission-tests.json` passed 212 cases with three default
skips (215 cases, 20 files). Production build passed. No application, test, migration,
dependency or CI configuration changed in this documentation task. The real rollback
production preflight was verified at the backend baseline, not rerun as a new live
integration test here. Paid AI/email remain OFF.

Every reported assertion, including parameterised cases and skips, is listed in
[TEST_CASES.md](docs/TEST_CASES.md), grouped by source file with its exact run command.
Regenerate using the commands in that file. This satisfies the per-case inventory;
the coverage explanations and independent cost calculations below remain applicable.

`node scripts/check-documentation.mjs` verifies required file presence, local links
and Markdown anchors, external URL syntax, real JPEG asset references, prose ranges,
landing headline limits and recorded Git dates. It explicitly reports missing human
evidence rather than calling incomplete interviews/ratings complete. Both standalone
documentation scripts passed Node syntax checks. HTTP link checks returned 200 over
HTTPS for the four main production routes and the existing synthetic saved report.
External pricing/benchmark links were not mass-reverified and source dates were
not refreshed by this task.

Actual production browser evidence added during this task: navigation from home
to analysis, Load example workload, Calculate savings and displayed $14.00/$0.52/
$161.70 values with Meterline OFF. Three unmodified JPEG captures are in
docs/screenshots at 1265 × 712. This is a limited desktop happy-path check, not
mobile, browser reload persistence, keyboard traversal, console inspection, a full
accessibility audit or Lighthouse. No video/Lighthouse work was started.

## Vercel storage activation — 2026-12-21

- Full suite: 212 passed, three default skips (215 total, 20 files). The skips are
  two destructive disposable-only tests and one explicit-opt-in production flow.
  The production rollback-only flow was separately executed and passed against the
  real restricted pooler login: report recomputation/reload, synthetic lead retry,
  public snapshot PII exclusion, email-disabled claim, rollback and missing report.
- Lint, type-check and local production build passed. Six added offline tests cover
  CA/TLS/pool settings and authenticated readiness privacy/failure behavior. Updated
  existing gate tests to require explicit storage flags and retain a separate paid
  AI gate, including fake configured credentials that still cannot call a provider.
- Real Vercel connection/ingress checks used normal and forged forwarding headers.
  All three candidate headers rejected the sentinel, remained single-IP and matched
  the normal observed-address fingerprint. No raw IP/secret was printed. Unauthorized
  readiness returned 404; the temporary token was removed for the final deployment.
- Actual HTTP flow persisted one synthetic report and private lead; retry matched
  the same lead ID. Public HTML showed expected M2 values and no synthetic contact
  fields/lead ID, read-only/noindex/canonical metadata, and actual OG PNG. Cross-origin
  report creation returned 403; AI 503; email not-configured. Main routes returned
  200 over HTTPS. No browser or Lighthouse verification is claimed.
- Local client artifact scan: 18 files, zero matches for the actual database URL,
  password, HMAC secret or temporary verification token. This limited scan is not a
  general proof. Final production scan checked 13 deployed client JS assets plus
  public HTML with zero matches. The final intake RSC exposed backendAvailable=true;
  the saved report survived redeployment and the former probe token returned 404.

## Production smoke tooling — 2026-12-21

- Lint, strict type-check and production build passed. Full Vitest: **206 passed, two skipped**
  (208 total, 17 files); seven added cases use mocked connections to verify smoke
  orchestration, failure handling, no commits/destructive statements and rollback.
- `node --check scripts/smoke-production-db.mjs` passed. Executing it without
  credentials/confirmation returned a safe configuration failure, with no connection.
- `scripts/smoke-production-db.mjs` is separate from the destructive disposable
  integration suite. Do not set TEST_DATABASE_URL to production. Live execution
  requires an ignored `.env.production-smoke.local` with a restricted connection.
- No real database smoke test was executed. User-reported production migrations
  do not establish function/privilege/transaction correctness. The release gate is
  unchanged. See DATABASE.md for the safe command and limits of its evidence.

## Final backend checkpoint — 2026-12-20

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` passed.
- **199 tests passed, 2 skipped (201 total), 16 files**. All previous 163 cases
  retained; obsolete availability copy assertions reflect gated backend controls.
- Real Postgres tests are explicitly skipped without TEST_DATABASE_URL: shared
  concurrent budget admission, and persistence/role separation/duplicate email
  claiming. SQL migrations have not been applied. No database correctness or
  production readiness is established by mocks, type-checking or a Next build.
- Email mocks test claim-before-send, stable idempotency, not-configured, accepted/
  failed/unknown/already-sending duplicate suppression, provider errors, timeout,
  status-write failure and truthful non-subscription copy. No real email sent.
- Actual fallback and populated OG PNG streams were encoded; public data was a
  validated M2 fixture with mocked storage. No visual/social-crawler QA claimed.
- Production HTTP smoke verified 200 on landing/analyze/sources/methodology,
  missing-report 404 and branding-only OG PNG 200 with no-store. POST intake,
  reports and leads returned 503/no-store under explicitly disabled settings.
- Vercel CLI is installed, but `vercel whoami` rejected its stored token. No
  preview/deployed URL or live Supabase/Resend verification exists. Browser checks
  remain unverified at the user's prior direction. Owned server stopped after checks.

Backend increment 3 passed lint/type-check/build and 187 full-suite cases, with
one real PG skip. A subsequent focused five-case public-report suite also passed,
including an added populated PNG case. Both actual PNG responses were encoded with
Next ImageResponse; no pixel/browser/social-crawler inspection is claimed. Metadata,
read-only M6 rendering, stored sources/date and disabled-backend fallback are covered.

## Backend increments — 2026-12-20 (partial / external services unavailable)

Increment 1 passed lint/type-check/build and 168 tests; one real Postgres integration
case skipped because TEST_DATABASE_URL is absent. Increment 2 passed the same checks
with **183 tests** and the same skip. This does not establish SQL correctness or
live persistence. Existing 163 cases retained; the M6 low-savings assertion now
checks that the optional contact form is disabled when infrastructure is unavailable.

New offline cases cover async Postgres adapter contracts, unknown usage, serverless
release gating and Origin protection; report recomputation, tampered totals/metadata,
public/private projection, share identifier uniqueness/expiry, denied admission and
database failures; lead consent/length/idempotency; unavailable UI, validated save
responses, preserved input on errors and consent focus. Database/HTTP interactions
are mocked except the inherited real SQLite tests. Production Postgres remains
disabled; no paid inference, real emails or deployment performed.

## M6 dashboard verification — 2026-12-20

`npm run lint`, `npm run typecheck`, `npm test` and `npm run build` all passed,
exit 0. **163 tests in eleven files**: previous 144 cases plus 19 dashboard cases.
One existing zero-savings assertion now selects the annual metric by label because
the dashboard also displays monthly zero savings. It still asserts the exact $0.00.
M1/M2 source, M5 provider integration and its atomic-budget tests are unchanged.

`tests/results/dashboard.test.tsx` uses actual M2 results and jsdom/user events:

- Independent $14 current / $0.525 optimised / $13.475 monthly / $161.70 annual
  fixture; presentation rounds only at rendering, with 96.3% shown.
- Multi-workload contexts, recommendations/request proportions, precisely three
  returned alternatives, and no-alternative RAG with processing-only savings.
- A real catalogue scenario starts with Groq GPT OSS 20B, 1,000 requests, 2,000
  input and 1,500 output tokens, full repeated prefix, no batch. Explicit Haiku
  cache assumptions (90% hits, 300-second TTL, 60-second gap) yield $0.88 baseline,
  $0.95 raw model cost and $0.793 final cost. The chart shows **-$0.07** as a cost
  increase on the negative side, using the engine's exact signed contribution.
- Raw chart contributions sum to baseline minus final cost for multiple lines,
  with Meterline both OFF and ON. The independent subtotal is never another bar.
- The actual form's Meterline toggle recomputes M2 totals/residual cost, preserves
  control focus and restores independent values when disabled.
- High CTA above $1,000, no high CTA at exactly $1,000, honest under-$50 and zero
  spend states, positive sub-cent/scientific currency, evidence/source links and
  exclusions. No fabricated notifications, contacts or stored report actions.
- Result-heading focus, edit navigation, stale clearing, recalculation without
  inference, repeated unchanged form submissions, reviewed AI-imported rows, and
  a finite all-zero chart. Explicit calculations focus results; Meterline toggles
  retain checkbox focus.

Production build includes `/analyze` and the preserved API/supporting routes.
No browser/Lighthouse run is claimed: the user chose to leave browser checks
unverified after the earlier preview-origin block. CSS targets 320px; actual desktop/mobile appearance
and browser interaction remain unverified. No paid LLM requests were made.

## M5 verification — 2026-12-19

- Lint and strict type-check passed, exit 0.
- Vitest: **144 tests in ten files**, all passed. Original 111 cases retained;
  one obsolete landing-copy expectation now describes configured optional AI.
- Final `npm run build` passed, including the dynamic `/api/intake/extract` route.
- Zod installation audited 246 packages with zero reported vulnerabilities.
- No paid tokens, provider API keys or external model requests used by tests.

New tests (33 cases):

- `extract-service.test.ts`: 14 single/multi-line/schema/provenance/missing/ambiguous
  model/review cases, invalid JSON, empty/refused/incomplete output, deadline,
  API errors, provider/IP limits, budget exhaustion and unavailable storage.
- `budget.test.ts`: seven actual SQLite tests, not just an in-memory mock. Exact
  independent worst-case reservation, durable hourly limits, pending reservations
  after restart/rollover, usage reconciliation/idempotence, invalid usage, missing/
  corrupt store and exclusive initialisation. Six child processes issue 24
  simultaneous reservations against one file; exactly 16 are admitted, with total
  **4,728,144 micro-USD**, and the rest rejected before paid calls.
- `extract-route.test.ts`: six tests for disabled/missing credentials, serverless
  topology, trusted-IP checks, unavailable file, body-byte limits, pricing expiry
  and an actual route/ledger integration with a mocked provider. The mock checks
  that the maximum reservation is already durable before returning usage; the
  completed usage is reconciled to a conservative 770 micro-USD ceiling.
- `ai-intake.test.tsx`: six DOM cases for staged imports, provenance, review/focus,
  editing/reload invalidation, cancelled replacement (including incomplete restored
  drafts), example/error states, preserved descriptions and manual engine fallback
  with AI disabled. No browser automation or live quality evaluation is claimed.

A new provenance test exposed missing numeric-field badges; they were connected to
the same field metadata. The corrupt-store test exposed a connection left open on
constructor validation failure; it now closes before rethrowing. These are observed
implementation failures, not invented prompt iterations. Supported deployment and
cap assumptions are documented in [AI_INTAKE.md](docs/AI_INTAKE.md). Experimental
`node:sqlite` warnings on Node 22 are expected and remain documented.

## Latest M4 verification — 2026-12-19

- `npm run lint` — passed, exit 0.
- `npm run typecheck` — passed, exit 0.
- `npm test` — passed, **111 tests in six files** (85 preserved + 26 new).
- `npm run build` — passed, all application routes built.
- `npm start -- --hostname 127.0.0.1 --port 3040` — production server ready.

`tests/intake/validation.test.ts` adds 12 adapter/state cases: empty, negative,
nonfinite/fractional counts; stable error mapping; unknown/restricted/context and
DeepSeek cases; multi-row editing/provider reset/limits; v1 migration and incomplete
v2 drafts; no inferred hits; exact $0.525 unconfirmed versus $0.466125 confirmed
cache calculation; invalid assumptions; Groq eligibility; shared-model conflicts.

`tests/intake/workload-form.test.tsx` adds 14 React Testing Library/jsdom cases:
actual engine totals, error associations and focus, preserved numeric edits,
row identity/removal, incomplete draft remount, corrupt/blocked/quota-limited
storage, stale-result invalidation, provider consistency, reset/example
confirmation, maximum rows, advanced error disclosure/cache opt-in, unsupported
cache/routing explanations and already-efficient zero savings. UI tests have a
15-second bound for real user-event sequences on shared workers; two tests hit the
original five-second limit while build/tests ran concurrently. The final full
test run passed without a concurrent production build. No assertions were removed.

Browser status: opening the production preview was rejected by a saved permission
policy, despite chat approval. No browser reload persistence, 320px visual/overflow,
keyboard traversal or full accessibility audit is claimed. Persistence and focus
are verified in jsdom only. M4 remains awaiting browser sign-off. No network or
provider keys are required by automated tests; M1/M2 source is unchanged.

M2 implementation date: 2026-12-17 (Asia/Calcutta). No live APIs, keys or network
requests are used by the tests. No extra dependencies were added for M2.

```sh
npm ci
npm run typecheck
npm run lint
npm test
```

Final executed checks on 2026-12-17:

- `npm run typecheck` — passed, exit 0.
- `npm run lint` — passed, exit 0.
- `npm test` — passed, **71 tests in two files**: 27 pricing and 44 cost-engine.

## Pricing and quality tests

`tests/pricing/catalog.test.ts` retains 27 cases covering six-provider coverage,
stable identifiers, source dates/URLs, finite nonnegative rates, explicit unpriced
models, task quality, rate bands and provider cache/batch metadata. The one changed
expectation reflects newly sourced **basic-only** Haiku summarisation; good-enough
summarisation and all RAG placements remain uncertain. Base prices did not change.

## Cost-engine tests

`tests/cost-engine/engine.test.ts` covers:

- Independent input/output dollar calculation, multiple workload totals, weighted
  savings percentages, and empty/zero workloads.
- Cheapest eligible replacement and cost-sorted top-three alternatives; frontier
  quality restrictions, absent recommendations, retained current spend, and an
  already-efficient original configuration.
- Required cache assumptions, prefix-only minimums, cold starts, selected TTL,
  mechanism restrictions, reuse gaps, read/write/storage components, loss-making
  writes, mandatory Gemini uncached tails, and pricing expiry.
- Verified OpenAI/Anthropic writes, Groq automatic cache eligibility, unavailable
  DeepSeek/Flash-Lite cache tariffs, and a clearly marked synthetic policy fixture
  exercising separate creation and storage charges. That fixture does not claim
  a real provider write tariff.
- Declared batch fractions, synchronous remainder, Anthropic stacking, Groq
  non-stacking, independent pool warm-up, and cache-only winning over batching.
- An opt-in, justified and configurable 70/30 routing scenario evaluated against
  full replacement, with both destinations meeting the quality floor.
- Sequential savings, residual-cost Meterline discount, traffic conservation,
  deterministic frozen inputs, and final-cost ranking even when a replacement's
  initial premium is outweighed by verified downstream savings.
- Unknown/unpriced models, malformed shapes/enums, duplicate IDs, invalid counts,
  unsafe token products, percentages, options and dates. Invalid lines cannot
  disappear into an otherwise successful aggregate.
- Explicit DeepSeek peak/off-peak periods, combined versus input-only contexts,
  output caps, Haiku prompt bands, OpenAI unverified long-context bands, and
  infeasible replacement exclusion.

The independent reference test sums each of 1,000 requests directly, separately
from engine functions: 500 synchronous and 500 batch Haiku requests, each pool
with 50 writes and 450 reads of a 1,000-token prefix. Expected optimised monthly
cost is **$0.466125**, final assignment-discount cost **$0.3729**, from a **$14**
Sonnet baseline. The test verifies every incremental contribution and annual total.

A 64-case deterministic grid varies batch share, repeated-prefix share and hit
assumption, checking conserved requests, finite amounts, nonnegative savings on
these downgrade cases, and the telescoping identity. A separate regression checks
that an initial model cost increase is honestly negative in its stage while the
selected final scenario still saves overall. Cache and batch stages never increase
cost; total independent and Meterline savings never become negative.

## Not covered by this milestone

At M2 completion, no UI, deployment, real provider entitlement or commercial
Meterline pricing had been tested. No LLM intake exists, so the future LLM-validation tests
are still outstanding. Numeric results are estimates from average provider tokens,
not guarantees of realised bills or equivalent output quality.

## M3 application and landing tests

`tests/landing/landing.test.tsx` adds nine focused cases using React's server
renderer and the public M2 interface, without a simulated DOM dependency:

- Exact hero, single H1, main landmark and navigable section IDs.
- Valid primary CTA and internal link/anchor destinations.
- Visible illustrative, free-prototype and unfinished-intake qualifications.
- Default display figures generated by M2 and checked against the independent
  scaled fixture: $1,400 baseline, $46.6125 optimised, $16,240.65 annual savings
  before Meterline under the explicitly stated sample assumptions.
- Cache/batch control scenarios and the separate optional assignment discount.
- Honest zero independent savings for the uncertain grounded-Q&A sample.
- Named navigation, native labelled controls, live result summary and six FAQ disclosures.
- Analyze placeholder without a misleading form or persistence claim.
- Official provider links, source date and conservative quality methodology.

M1/M2 source and all 71 pre-existing tests are unchanged. New testing uses Node,
React DOM server rendering and Vitest; no API keys or network requests are needed.
Executed M3 checks: clean `npm ci` completed (zero reported vulnerabilities),
lint and type-check passed, **80 tests in three files** passed, and production
build passed. The production server started locally. HTTP smoke checks returned
200 for `/`, `/analyze`, `/sources`, `/methodology` and 404 for `/report/sample`.
Landing HTML contains the expected SEO/Open Graph metadata and sample amount.

Browser approval for the local origin was declined; the user chose to finish
without browser verification. Desktop/mobile visual inspection, 320px overflow,
actual interactive/keyboard browser behavior and full accessibility audit remain
unverified. Native controls and SSR tests do not replace those checks. The preview
server is stopped after checks. M3 is not fully signed off.

The CI workflow runs `npm ci`, lint, type-check, tests and production build on
pushes/PRs to main. It is configured in the repository; no green GitHub-hosted
workflow run has been observed for M3. No Lighthouse score or deployment is claimed.
