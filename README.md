# TokenTrim

TokenTrim is a free LLM cost-optimisation prototype for engineers and founders,
powered by Meterline for the Credex Round 1 assignment. Compare a transparent
sample estimate at `/`, with published pricing, task-specific evidence and a pure
TypeScript engine. No login or provider API key is needed.

M1 provides an offline, typed model/pricing catalogue and task-quality candidate
filter. M2 adds a pure multi-workload cost engine with scenario-based model,
cache, batch and justified routing comparisons plus the separate assumed Meterline
discount. M3 adds Next.js App Router, React, Tailwind, Lucide icons, CI and an
accessible landing page. M4 adds accessible multi-workload intake with browser-local
drafts, inline validation and explicitly confirmed optional cache assumptions.
Sample controls and intake run on the client; educational content renders on the server.

Enter workloads at `/analyze` without a provider key. Drafts, including incomplete
edits, stay in this browser's localStorage until cleared. Calculations use M2 with
Meterline OFF. Database/report storage, sharing, email, lead capture and M5
AI-powered plain-English intake remain upcoming. `/report/[id]` returns 404.

## Run locally

Use Node.js 22.20+ and npm. No environment variables, secrets, provider API keys
or external inference calls are required.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. To run the production server:

```sh
npm run build
npm start
```

Routes: `/` (landing and interactive sample), `/analyze` (manual workload intake),
`/sources` (official references), `/methodology` (quality policy), and the reserved
`/report/[id]` route. Production hosting should use a compatible Node runtime and
the build/start commands above. No deployment has been performed.

## Verification and CI

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

See [pricing sources](PRICING_SOURCES.md), [quality policy](MODEL_TIERS.md),
[project state](docs/PROJECT_STATE.md), and [requirements](docs/REQUIREMENTS.md).
For engine usage, assumptions and limitations see [COST_ENGINE.md](docs/COST_ENGINE.md);
executed verification is recorded in [TESTS.md](TESTS.md).

GitHub Actions is configured for pushes and pull requests to `main`, with locked
installation, lint, strict type-check, Vitest and production build. Configuration
and local checks do not establish a green GitHub-hosted run; see project state for
the actual verification status and current test counts. M3's original browser
checks were declined; subsequent M4 intake verification is recorded separately
in project state and TESTS.md. No public deployment is claimed.

## Design and implementation choices

1. Warm off-white surfaces, restrained borders, slate typography and emerald savings/
   actions provide a light-first design without decorative or fabricated charts.
2. Native links, buttons, checkboxes and `details` provide keyboard-operable
   primitives without an additional component framework. shadcn/Radix is not needed
   for these controls; reusable layout and button components remain small.
3. System fonts and local assets avoid font-service requests and build-time font
   downloads. Lucide icons are bundled; no remote icon or provider-logo assets.
4. The sample bundles the existing deterministic engine for immediate local
   recomputation. This adds client code but avoids a demo API or duplicated savings
   formulas. The rest of the page uses server components.
5. Manual intake preserves edits locally and calls the existing engine directly.
   Routing remains disabled without validated classifier evidence. Report storage
   is deferred; the zero-savings RAG sample keeps evidence limits clear.

The sample's assumptions and actual copy are recorded in [LANDING_COPY.md](LANDING_COPY.md).
Meterline's optional 20% discount is off by default and is an assignment assumption,
not a verified commercial quote. Current prices are a dated snapshot, not a live
feed. Equal estimated token counts do not guarantee equivalent output quality.

## Library interfaces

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
This contains M1 data, the M2 engine, M3 application/landing and M4 manual intake;
the six-feature product is not complete. Public deployment, final screenshots,
demo video and Lighthouse audits remain outstanding. No customer testimonials or
usage counts have been invented.
