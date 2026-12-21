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
works without it. M7–M9 report/lead/sharing/email modules are implemented as safe
offline portions, **not enabled or production-verified**. No Supabase/test database,
Resend or deployment credentials are available here. Report URLs return a generic
404 until the database gate is verified and enabled; OG fallbacks contain no figures.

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
low/zero estimates explain the limits honestly. Recurring price-drop notifications
are not operating; optional interest is recorded only after a successful backend submission.

No results are gated behind email. Optional save/contact controls sit after the
complete dashboard and are disabled when the backend is unconfigured/unverified.
Manual/AI-reviewed workloads share the same results flow. M6 lint,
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

## Supabase reports, private leads and Resend (blocked pending live setup)

Apply all four numbered SQL files in `migrations/` using a migration administrator.
Use a separate restricted application login and Supabase transaction-pooler
`DATABASE_URL`, with TLS validation and one connection per warm instance. Never
use service-role/admin secrets or `NEXT_PUBLIC_` database keys in the browser.
`TEST_DATABASE_URL` must point at a fresh **disposable** test database. The real
integration tests create/drop their own schema and refuse an existing one.
See [DATABASE.md](docs/DATABASE.md) before running or deploying anything.

The checked-in `SHARED_BACKEND_VERIFIED=false` keeps paid Postgres AI and affected
public/persistence routes closed even if environment flags are set. No migrations
have been applied here. Run and review real concurrency, role-isolation, duplicate
claim and deployed pooling tests before changing this code gate. Then configure
`BACKEND_ENABLED=true`, canonical HTTPS `APP_ORIGIN`, trusted ingress-overwritten
`INTAKE_IP_HEADER` and a stable `INTAKE_IP_HASH_SECRET`. Explicit AI Postgres mode
is `INTAKE_DEPLOYMENT_MODE=postgres`; it retains the $5 rolling-day reservation
policy. Never give one provider key independent budget ledgers or reset old spend.

When enabled, `/api/reports` accepts bounded workloads/assumptions and recomputes
with M2; client-supplied dollars, AI-review metadata and router attestations are
rejected. Reports expire after 30 days and contain no lead PII. `/api/leads` stores
explicitly consented private contact data, independently of public snapshots.
Rate limits are shared (10 report / 5 lead attempts per IP/hour). Public URLs and
contact success are displayed only after persistence returns a validated success.

Email requires `RESEND_API_KEY`, bare verified-domain `EMAIL_FROM`,
`EMAIL_ENABLED=true` and `EMAIL_SENDER_VERIFIED=true`, after actual sender verification
in Resend. Durable send-state claims and provider idempotency prevent duplicate
retries. `accepted` means provider acceptance, not proven inbox delivery. Email
failure never deletes the lead; missing configuration records `not-configured`.
Unknown sends remain unresolved; no automatic retry after the provider's 24-hour
idempotency window. Price-update interest is not an operating recurring subscription.

Without credentials the full manual dashboard works; production shared AI, report
saving, lead capture and real acknowledgements do not. No Vercel preview/deployed
URL or live email is claimed. Vercel setup still needs a project, Node 22.20+,
verified migrations/least-privilege pooled connection, environment values, a
canonical preview origin, trusted-IP configuration, dedicated preview inference
key/ledger and verified sender domain. Do not reuse a key against separate ledgers.
`vercel whoami` was executed here and rejected the stored token as invalid; no
preview project is linked and no deployment was performed.

## Local / single-host AI setup

Copy variable names from `.env.example` into server-only configuration. AI uses
one OpenAI GPT-6 Luna structured-output call, never AI prices or savings. Read
[AI_INTAKE.md](docs/AI_INTAKE.md) first: the existing verified local mode uses one persistent Node
host with **one shared SQLite ledger for all workers**, a trusted IP-header ingress
and a dedicated ordinary global Standard API key. Serverless/multi-host deployments
need a different shared transactional backend.

Provision a private persistent directory, set absolute `INTAKE_BUDGET_PATH`, and
run `node scripts/init-intake-budget.mjs` once (existing files are never reset).
Set `OPENAI_API_KEY`, `INTAKE_ENABLED=true`, `INTAKE_DEPLOYMENT_MODE=single-host`,
canonical `APP_ORIGIN`, `INTAKE_IP_HEADER` (overwritten by ingress), and a stable `INTAKE_IP_HASH_SECRET`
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
`/sources` (official references), `/methodology` (quality policy), and gated
`/report/[id]` / `/report/[id]/opengraph-image` routes. Production hosting should use a compatible Node runtime and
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

### December 21 production deployment attempt

Subsequent user deployment is now verified at
[tokentrim-iota.vercel.app](https://tokentrim-iota.vercel.app): the four main routes
respond over HTTPS. Vercel access/project linkage now works. The backend is still
disabled: no Supabase credentials/test database or production environment variables
are available. Follow the [December 21 database setup steps](docs/DATABASE.md#december-21-access-check-and-minimal-setup)
before requesting activation. The earlier attempt below records the state at that time.

No public production URL was created. Vercel CLI 50.1.3 reports:
`No existing credentials found. Please run vercel login or pass --token`.
No local project is linked, and no Vercel token or project IDs are available.

December 21 checks passed: `npm ci` (zero reported vulnerabilities), lint,
type-check, 199 tests (two live PostgreSQL tests skipped) and production build.
Local production HTTP checks returned 200 for `/`, `/analyze`, `/sources` and
`/methodology`; unconfigured intake/report/lead POST endpoints returned friendly
503 JSON without exception details. Automated jsdom tests exercised the manual
calculation through M2. These are not deployed HTTPS or desktop/mobile browser checks.

The repository pins Node `22.x` and explicitly selects the Next.js framework in
`vercel.json`. Manual intake, deterministic optimisation and the M6 dashboard
require no backend credentials. Keep AI, backend and email disabled for this
deployment; `SHARED_BACKEND_VERIFIED=false` remains unchanged.

To unblock deployment, run `vercel login` in this checkout and authenticate with
an account authorised to create or access TokenTrim. Then link/create the project
in that account with `vercel link` and deploy with `vercel --prod`. Do not add
secrets to Git or enable the unverified shared backend. The resulting HTTPS URL,
routes and browser calculation still require verification after deployment.

The full condensed assignment checklist is in docs/REQUIREMENTS.md.
This contains M1 data, M2 engine, M3 application/landing, M4 manual intake and
optional M5 extraction/review with a restricted single-host budget backend, and
the M6 engine-backed results dashboard;
the six-feature product is not complete. Public deployment, final screenshots,
demo video and Lighthouse audits remain outstanding. No customer testimonials or
usage counts have been invented.
