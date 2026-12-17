# TokenTrim

M1 provides an offline, typed model/pricing catalogue and task-quality candidate
filter for a future cost engine. No UI, Next.js runtime, API clients or LLM calls
are included. The repository was empty before this milestone.

```sh
npm ci
npm run typecheck
npm run lint
npm test
```

See [pricing sources](PRICING_SOURCES.md), [quality policy](MODEL_TIERS.md),
[project state](docs/PROJECT_STATE.md), and [requirements](docs/REQUIREMENTS.md).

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
