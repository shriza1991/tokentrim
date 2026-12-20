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
M5 adds optional server-side AI extraction, schema validation and mandatory review
in that same manual form. Credentials and the durable spending ledger stay server-side.
M6 adds a results dashboard immediately after calculation: monthly/annual savings,
per-workload recommendations, up to three evidence-linked model alternatives and
a signed incremental lever chart. It works with AI disabled.

Enter workloads at `/analyze` without a provider key. Drafts, including incomplete
edits, stay in this browser's localStorage until cleared. Calculations use M2 with
Meterline OFF by default. Its optional dashboard toggle reruns M2 and keeps the
hypothetical discount separate from independent savings. AI extraction requires
operator configuration below; manual entry
works without it. Report storage, sharing, email and lead capture remain upcoming.
`/report/[id]` returns 404.

## Run locally

Use Node.js 22.20+ and npm. Manual entry/sample calculations require no environment
variables, provider keys or external inference calls. AI defaults to disabled.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. To run the production server:

```sh
npm run build
npm start
```

## Understanding results

The dashboard consumes M2 result types directly; it does not implement another
optimiser. Negative lever contributions indicate cost increases that enable later
savings. The chart uses incremental dollar contributions, never independently
stacked percentage estimates. Sub-cent values use extra decimal precision (or
scientific notation for extremely small amounts). Financial figures are estimates
at the dated pricing snapshot, not invoices or quality guarantees.

Successful calculations focus the results heading. Edit workloads returns focus
to the form; any workload/cache edit clears stale results. Meterline defaults OFF
on page load and is not persisted with drafts. Its 20% is an assignment assumption,
not a commercial quote. High estimates offer a local discount exploration action;
low/zero estimates explain the limits honestly. Future price-drop notifications
are informational only: no interest or email is saved.

No results are gated behind email. Backend reports, sharing and delivery are not
implemented. Manual/AI-reviewed workloads share the same results flow. Lint,
type-check, **163 tests** and production build passed on December 20, 2026.
Desktop/320px browser QA and Lighthouse remain unverified; the user chose to
finish without browser checks after the earlier preview-origin permission block.
See [TESTS.md](TESTS.md).

## Optional AI intake setup

Backend increment (December 20): [DATABASE.md](docs/DATABASE.md) describes the
Supabase SQL migration and asynchronous shared-budget adapter. No credentials or
real Postgres verification are available here; the checked-in release gate keeps
production shared-backend features disabled. Existing single-host AI also now
requires canonical `APP_ORIGIN` and a matching browser Origin header.

Copy variable names from `.env.example` into server-only configuration. AI uses
one OpenAI GPT-6 Luna structured-output call, never AI prices or savings. Read
[AI_INTAKE.md](docs/AI_INTAKE.md) first: supported deployment is one persistent Node
host with **one shared SQLite ledger for all workers**, a trusted IP-header ingress
and a dedicated ordinary global Standard API key. Serverless/multi-host deployments
need a different shared transactional backend.

Provision a private persistent directory, set absolute `INTAKE_BUDGET_PATH`, and
run `node scripts/init-intake-budget.mjs` once (existing files are never reset).
Set `OPENAI_API_KEY`, `INTAKE_ENABLED=true`, `INTAKE_DEPLOYMENT_MODE=single-host`,
`INTAKE_IP_HEADER` (overwritten by ingress), and a stable `INTAKE_IP_HASH_SECRET`
of at least 32 characters. Never use `NEXT_PUBLIC_` keys. SQLite is experimental
in Node 22; this implementation uses durable rollback journaling.

Atomic reservations enforce at most $5 in a rolling 24 hours, including concurrent
workers and unresolved calls. Three admitted attempts/IP/hour, 3,000 description
characters, eight rows, bounded output and a 12-second provider deadline apply.
The conservative reservation is $0.295509/attempt; completed usage reconciles
downward at conservative rate ceilings. Unknown failures retain reservations.
No configuration/key/store means no paid call. AI disables after December 26, 2026
UTC pending source/code review. Configure provider hard budget controls where
available too. Full prompts/schema: [PROMPTS.md](PROMPTS.md). No live provider call
or public deployment is claimed.

Routes: `/` (landing and interactive sample), `/analyze` (manual and optional AI intake),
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
This contains M1 data, M2 engine, M3 application/landing, M4 manual intake and
optional M5 extraction/review with a restricted single-host budget backend, and
the M6 engine-backed results dashboard;
the six-feature product is not complete. Public deployment, final screenshots,
demo video and Lighthouse audits remain outstanding. No customer testimonials or
usage counts have been invented.
