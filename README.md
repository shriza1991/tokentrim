# TokenTrim

TokenTrim helps engineers and technical founders compare LLM workload costs using
dated provider pricing, task-specific evidence and a deterministic TypeScript
optimiser. It provides multi-workload intake, a savings dashboard and optional
public reports/private lead capture for the assignment's **fictional Meterline**
company; it does not execute model migrations or guarantee equivalent quality.

**Production:** [tokentrim-iota.vercel.app](https://tokentrim-iota.vercel.app) ·
**Source:** [shriza1991/tokentrim](https://github.com/shriza1991/tokentrim) ·
**Verified example:** [synthetic saved report](https://tokentrim-iota.vercel.app/report/W30YaFY2dHg8Uv3qffNmXKmmgjKeg_tf)

## Current status — December 21, 2026

| Capability | Actual state |
| --- | --- |
| Manual intake, browser-local drafts, M2 optimisation, M6 dashboard | Enabled; no provider key/login required |
| Supabase report saving, public report/OG PNG, private consented leads | Enabled; real restricted-role/TLS/ingress/persistence checks passed |
| Plain-English intake | Implemented/tested with mocks; paid production AI OFF |
| Transactional acknowledgement | Implemented/tested with mocks; email OFF, no live delivery verified |
| Recurring pricing alerts or automatic model routing | Not operating |
| Browser QA | One desktop example calculation and three actual screenshots captured; comprehensive mobile/keyboard/console QA unverified |
| Lighthouse | Not run; no scores claimed |

The assignment is **not fully complete**. Missing evidence and disabled mandatory
features are itemised in [the submission audit](docs/SUBMISSION_AUDIT.md).

## Screenshots and demo

These are unmodified production browser captures from December 21, at 1265 × 712,
using illustrative workloads. They are not customer outcomes or mobile audits.

![TokenTrim production landing page](docs/screenshots/01-home.jpg)

![Manual workload fields populated with the built-in example](docs/screenshots/02-workload.jpg)

![Actual M2 calculation with Meterline off](docs/screenshots/03-results.jpg)

**Demo video: NOT PROVIDED — required manual submission item.** No placeholder URL,
recording or video-generation claim is substituted. Video work is outside this task.

## Quick start

Use Node.js 22.20+ and npm. Package metadata pins Node `22.x`.

```sh
git clone https://github.com/shriza1991/tokentrim.git
cd tokentrim
npm ci
npm run dev
```

Open `http://localhost:3000`. Manual intake/calculation require no environment
variables. Drafts remain in that browser's localStorage until cleared; avoid
sensitive data on shared devices. A production local server uses:

```sh
npm run build
npm start
```

For the illustrated result: open `/analyze`, select **Load example workload**, then
**Calculate savings**. The example shows $14.00 current monthly spend, $0.52
displayed optimised spend and $161.70 estimated annual savings. Optional caching is
off, 50% of traffic is batch-eligible and Meterline is off. All figures come from
M2; display values round independently. They are estimates, not invoices.

## Deploy and configure

The repository selects Next.js in `vercel.json`. With authorised Vercel access:

```sh
vercel login
vercel link
vercel --prod
```

Production already exists; do not create another database/project or reapply its
four non-idempotent migrations. For a new installation, follow
[DATABASE.md](docs/DATABASE.md) for administrator-run migrations, the separate
restricted application login and Supabase transaction pooling. Never use the
administrator connection as application `DATABASE_URL`, and never point the
schema-dropping disposable integration suite at production.

`.env.example` lists names only. Local secret files and Vercel linkage are ignored;
`.vercelignore` also excludes them from deployment uploads. Enter production values
through secure Vercel settings/CLI stdin, never Git, client props or command arguments.

| Production variable | Purpose/current setting |
| --- | --- |
| `DATABASE_URL` | Sensitive restricted-role transaction-pooler URL |
| `DATABASE_CA_CERT` | Trusted Supabase CA PEM; certificate/hostname verification stays enabled |
| `APP_ORIGIN` | `https://tokentrim-iota.vercel.app` |
| `BACKEND_ENABLED` | `true`, following real storage verification |
| `INTAKE_IP_HEADER` | `x-vercel-forwarded-for`, tested with forged headers on this deployment |
| `INTAKE_IP_HASH_SECRET` | Sensitive stable random secret, at least 32 characters |
| `INTAKE_ENABLED` | `false` |
| `EMAIL_ENABLED`, `EMAIL_SENDER_VERIFIED` | Both `false` |

`SHARED_BACKEND_VERIFIED=true` authorises the reviewed storage path. The separate
`PAID_AI_BACKEND_VERIFIED=false` still blocks paid Postgres inference even if its
environment flag is changed. No OpenAI key or Resend setup was added during storage
activation. Do not enable those integrations merely to satisfy a checklist.
The temporary `BACKEND_VERIFICATION_TOKEN` has been removed; its probe returns 404.

Optional single-host AI configuration, dedicated-key rules, token ceilings, price
expiry and shared-ledger requirements are in [AI_INTAKE.md](docs/AI_INTAKE.md).
Vercel must never use the local SQLite mode. Email requires verified sender/domain
configuration and separate delivery verification, neither performed here.

## Decisions

1. **Dated catalogue over live/LLM prices.** Versioned sources make calculations
   reproducible and reviewable. The cost is manual refresh and potential staleness;
   the snapshot is December 17, not a claim that every price is current today.
2. **Conservative task evidence over maximal recommendations.** Uncertain RAG and
   other placements can yield no alternative. This loses coverage but avoids
   equating a cheap/small model with demonstrated task quality.
3. **One pure engine in browser and server over client savings as truth.** The
   browser responds immediately; saving independently recomputes through the same
   M2 code. Extra execution buys tamper resistance without duplicating formulas.
4. **Restricted PostgreSQL functions over broad table/ORM access.** Public reports
   cannot read private leads, and budget/rate coordination is durable. SQL grants,
   migrations, pooling and recovery become real operational responsibilities.
5. **Explicit safety gates over pretending the whole MVP is live.** Storage was
   enabled only after actual verification; paid AI and email remain off. This
   preserves cost/privacy boundaries but leaves mandatory assignment features
   operationally incomplete. No delivery, customer validation or audit is invented.

## Methodology, privacy and limits

Twenty catalogue entries span OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek
and Groq. Eighteen have usable base rates; two Groq enterprise entries need quotes.
Creator and API host are separate. Read [PRICING_SOURCES.md](PRICING_SOURCES.md),
[MODEL_TIERS.md](MODEL_TIERS.md) and the [M2 contract](docs/COST_ENGINE.md).

Costs compare full replacement/routing scenarios, then model-specific caching and
batch partitions. Incremental contributions telescope to actual savings; they are
not independent percentages to add. Cache hits require explicit estimates, batch
touches only eligible traffic, DeepSeek needs an explicit period, and uncertain
quality never becomes a confident substitute. The form has no validated router.
Equal token counts do not guarantee equal quality. Regional/tool/multimodal fees
and real provider entitlement checks are outside the text-token estimate.

Meterline's optional 20% applies to residual eligible cost, is OFF in the UI by
default and is solely an assignment assumption. It is not a commercial quote.
Results are visible before email is requested. Saving publishes numeric workloads
for anyone with the link; noindex does not make a link private. Public snapshots
exclude contact fields, raw AI descriptions and IPs. Leads store email, optional
company, consent and intent separately; optional role/spend-band fields are absent.
Report expiry is 30 days; automated cleanup/lead deletion workflows are not running.
Price-update interest is not an operating alert subscription or a booked call.

## Verification and documentation

```sh
npm run lint
npm run typecheck
npm test
npm run build
node scripts/check-documentation.mjs
```

Backend baseline `7114971`: 212 tests passed, three default skips; the real
production rollback preflight passed separately. Two destructive integration cases
remain disposable-database-only. [Backend CI passed](https://github.com/shriza1991/tokentrim/actions/runs/50807598665).
The documentation commit's checks are recorded in [TESTS.md](TESTS.md).

Production verification covered HTTPS routes, trusted-CA/restricted-role connection,
forged-header rejection, report/lead persistence and retry, public PII exclusion,
read-only/noindex metadata, real OG PNG and cross-origin denial. AI returned 503;
email was not configured. This is bounded evidence, not full paid-AI policy or
disaster-recovery verification. This documentation task added only a desktop
example/browser screenshot check, not a complete browser audit.

- [Architecture and scaling](ARCHITECTURE.md)
- [Retrospective draft and missing personal evidence](RETRO.md)
- [Go-to-market assumptions](GTM.md), [unit economics](UNIT_ECONOMICS.md), [metrics plan](METRICS.md)
- [Three required real interviews — incomplete](CUSTOMER_CONVERSATIONS.md)
- [Build log and Git dates](BUILD_LOG.md), [all automated tests](TESTS.md)
- [Full intake prompts/schema](PROMPTS.md), [landing copy](LANDING_COPY.md)
- [Assignment requirements](docs/REQUIREMENTS.md), [submission audit](docs/SUBMISSION_AUDIT.md)
- [Current project state](docs/PROJECT_STATE.md), [roadmap](docs/ROADMAP.md)
