# Automated verification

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

No UI, deployment, real provider entitlement or commercial Meterline pricing has
been tested. No LLM intake exists, so the assignment's future LLM-validation tests
are still outstanding. Numeric results are estimates from average provider tokens,
not guarantees of realised bills or equivalent output quality.
