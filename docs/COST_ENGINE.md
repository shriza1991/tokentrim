# M2 cost-engine contract

The pure TypeScript entry point is `src/lib/cost-engine/index.ts`.
`optimiseWorkloads(input, options)` validates an unknown runtime payload and returns
`status: 'success'` with lines/totals, or `status: 'error'` with structured line and
field errors. An invalid line fails the whole request; unknown spend is never
silently omitted. Lower-level estimators return success/unavailable unions.

```ts
import { optimiseWorkloads, type WorkloadLine } from '../src/lib/cost-engine';

const workload: WorkloadLine = {
  id: 'support-labels', provider: 'anthropic', modelId: 'claude-sonnet-5-5',
  monthlyRequests: 1000, inputTokens: 2000, outputTokens: 1000,
  task: 'classification-extraction', qualityRequirement: 'cheapest-that-works',
  repeatedPrefixPercent: 50, batchEligiblePercent: 50,
};
const result = optimiseWorkloads([workload], {
  asOf: '2026-12-17',
  caching: {
    'anthropic:claude-haiku-5-5': {
      mechanism: 'explicit', hitRatePercent: 90,
      retentionSeconds: 300, maxReuseGapSeconds: 60,
    },
  },
});
// $14 baseline; $0.466125 before Meterline; $0.3729 after its assumed 20%.
// Check result.status before consuming monetary fields. Values are unrounded USD.
```

## Validation and numerical policy

Request counts and average tokens are nonnegative safe integers. Percentages may
be finite decimals within 0–100. IDs must be unique/nonempty; provider/model/task/
quality must exist. Monthly token products must remain safe integers; monthly
money is bounded by `Number.MAX_SAFE_INTEGER / 12` so annual arithmetic stays
finite. Aggregate bounds are also enforced. There are no rounding, formatting,
clock, API, LLM, random, persistence or environment-variable dependencies.

M1 prices and eligibility are reused. Queries now accept output tokens and enforce
known input/output caps, combined context, and input-only context semantics.
Unspecified semantics use a disclosed conservative combined budget. Special
long-decode output modes are excluded. The snapshot date is the default; callers
should pass `asOf` explicitly. Published future expiry still blocks stale entries.

Token averages approximate homogeneous requests. Split traffic that crosses a
context/rate threshold into separate lines. Equal token counts are held constant
for candidate comparison across provider tokenizers; this does not establish
equal quality or output length. Output must include billed reasoning tokens.

## Scenario selection and attribution

1. Price all original traffic at standard uncached rates, regardless of whether
   the original model has confident task-quality placement.
2. Evaluate the original, each eligible full replacement, and justified routes
   separately, with each destination's prices/context limits.
3. For each model leg, compare ordinary pricing with its eligible cache estimate.
4. Compare that stage with separate synchronous/batch pools using the declared
   batch percentage, each with eligible cache on/off treatment. Respect stacking.
5. Choose the lowest final pre-Meterline scenario; original-first ties avoid
   unnecessary changes. Routing never follows a full replacement.
6. Differences between baseline, model, cache, and batch stages are incremental
   contributions. Apply the assignment's flat 20% discount to the final residual
   cost (enabled by default; `meterlineEnabled: false` is available).

Each stage is a complete counterfactual cost, not an independent savings percent.
Batch may replace earlier cache treatment on eligible requests, so its contribution
is the **net** change after lost cache benefits, not another discount on all traffic.
Cache and batch are never enabled when they raise their current stage's cost.

A model may cost more before features but less after caching/batch. Such a final
improvement must not be discarded. Its initial premium is an explicitly disclosed
negative model-stage contribution, offset by later savings; final independent
savings remain nonnegative. No worse final scenario is selected. If none improves,
the original independent configuration is retained with zero independent savings.
Meterline remains a separate assignment assumption, not a provider/commercial quote.

For every line and aggregate, within floating-point tolerance:

`baseline - final = modelSelectionOrRouting + caching + batch + meterline`

Alternatives contain up to three eligible full-replacement scenarios, ranked by
their own final pre-Meterline cost, with raw replacement cost, tier, sources,
conditions and trade-offs. More expensive alternatives can be reported for review
but are never selected over a cheaper original scenario. `evaluatedScenarios`
exposes the compared traffic and stage costs for audit.

## Caching

There is no default hit rate. `options.caching[model.key]` supplies mechanism,
assumed hit percentage, TTL and maximum reuse gap. Prefix tokens are conservatively
floored; Gemini 4 additionally caps eligible tokens to leave the mandatory 2,050
trailing tokens uncached. The prefix must meet its minimum. Groq additionally
requires `prefixEligibilityConfirmed: true` because its numeric minimum is absent.

Every in-request cache pool pays at least one cold miss. The requested hit rate
is capped accordingly; misses pay the selected write tariff or documented normal
input billing. Reads, writes, ordinary input, output and storage are distinct cost
components. Quoted TTLs must match; reuse gaps cannot exceed retention. Automatic
and implicit retention remains best effort, never a guarantee of hits.

Each line/model/processing pool has independent cache warm-up. Batch splitting
does not silently share a primed prefix. Each route leg receives the same declared
batch share and prefix/hit assumptions. These are explicit homogeneous-traffic
assumptions; actual workload distributions may differ.

The generic estimator supports verified creation-at-input and token-hour storage
policies with supplied `storage.prefixCopies` and `storage.hoursPerCopy`; creation
is charged at standard input prices even for batch reads. No current provider is
assigned this policy without a verified creation tariff. Flash-Lite and DeepSeek
cache savings remain unavailable, and Mistral cache pricing remains unverified.
Missing rates never become zero. See PRICING_SOURCES.md for exact evidence.

## Routing, batch and operational limitations

Routing is opt-in through a justified `validated-fixed-schema` classifier for
classification/extraction only. Both destinations must meet the original task's
quality floor. The named 70% small / 30% original scenario is configurable; it is
not a measured proportion. Classifier overhead, retries and fallback amplification
are excluded; validate the predicate and workload distribution before deployment.

Batch pricing only touches the declared async fraction. It assumes a supported
24-hour processing window/account eligibility; no completion-time guarantee is
made. Groq batch does not stack caching. DeepSeek requires an explicit period
per line (`pricingPeriod`) or options (`deepSeekPeriod`); the caller classifies UTC
windows and Chinese public holidays. No calendar guessing or blended time tariff.

All RAG and good-enough/frontier summary alternatives remain unavailable due to
insufficient evidence. Haiku supports basic bounded summaries only. Current spend
and eligible cache/batch changes are still calculated for uncertain original models.
Global text costs exclude tools, multimodal, premium/regional fees, deployment
overheads and real account entitlement checks. This is an estimator, not a bill.
