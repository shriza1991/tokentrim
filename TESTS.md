# Automated verification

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
