# TokenTrim

TokenTrim is a planned free LLM cost-optimisation web app for engineers and founders. It will estimate current API spend, evaluate defensible model and pricing alternatives, and generate shareable reports. Built for the Credex Round 1 assignment (fictional company: Meterline).

M1 provides an offline, typed model/pricing catalogue and task-quality candidate
filter. M2 adds a pure multi-workload cost engine with scenario-based model,
cache, batch and justified routing comparisons plus the separate assumed Meterline
discount. No UI, Next.js runtime, API clients or LLM calls
are included. M1 began in an empty local checkout; the existing remote planning
history has since been merged. Next.js scaffolding, CI, deployment,
screenshots and demo remain outstanding.

```sh
npm ci
npm run typecheck
npm run lint
npm test
```

See [pricing sources](PRICING_SOURCES.md), [quality policy](MODEL_TIERS.md),
[project state](docs/PROJECT_STATE.md), and [requirements](docs/REQUIREMENTS.md).
For engine usage, assumptions and limitations see [COST_ENGINE.md](docs/COST_ENGINE.md);
executed verification is recorded in [TESTS.md](TESTS.md).

```ts
import { getEligibleModels, getVerifiedPricing } from './src/lib/pricing/queries';

const pricing = getVerifiedPricing('anthropic', 'claude-haiku-5-5', {
  inputTokens: 100001, // Total prompt length, including cache reads/writes.
  mode: 'standard',
  asOf: '2026-12-17',
});
if (pricing.status === 'verified') {
  // Per-million-token rates. Optional null rates must never default to zero.
  console.log(pricing.rates.input);
}
const candidates = getEligibleModels('code-generation', 'must-stay-frontier');
// Stable catalogue order; no cost calculation or ranking.
```

For DeepSeek supply `period: 'peak'` or `'off-peak'` using the official UTC/holiday
rules. For feature pricing check `supportsPricingOperation` and the feature policy;
eligibility conditions apply even when a rate exists. `detectIncompletePricing`
reports gaps; `validateCatalogue` checks integrity. Queries default to the fixed
snapshot date, not today's date. Pass `asOf` explicitly for later estimates.

Node 22.20+ is the implementation environment. Dependency versions are locked.

## Assignment and deployment status

The full condensed assignment checklist is in docs/REQUIREMENTS.md.
This contains M1 data and the M2 engine; the six-feature product is not complete.
Trade-offs will be recorded as actual decisions are made. Not deployed yet.
