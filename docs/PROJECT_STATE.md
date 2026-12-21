# Project state

Last implementation update: 2026-12-21, Asia/Calcutta.

## Repository baseline

The local checkout initially contained only `.git`, with no commits or project files.
M1 was implemented there as a standalone root commit. On 2026-12-17, the six
existing GitHub planning commits were fetched and merged without rewriting either
history. Remote AGENTS.md and the full condensed assignment requirements and roadmap
are preserved. The original assignment PDF is not in the repository.

M1 adds minimal data-library prerequisites. No existing application behavior was
replaced. At M1 completion, no application UI existed and Next.js scaffolding, CI
and deployment were outstanding. M3's current status is recorded below.

## M1 implementation

- 20 model entries across six API hosts: OpenAI 4, Anthropic 4, Google 3,
  Mistral 3, DeepSeek 2, Groq 4. Groq creators are OpenAI and Meta.
- 18 entries have verified standard base token rates; two Groq Llama enterprise
  entries explicitly require sales quotes and are excluded from calculations.
- Pricing supports cache read/write TTLs, batch interactions, prompt-length bands,
  peak/off-peak periods, feature policies, source dates and known expiration.
- Queries fail closed on invalid data, missing model, unavailable status, missing
  period/band, invalid input counts, out-of-context input and expired pricing.
- All six task types have explicit placements. Uncertain placements never qualify;
  frontier requires comparative benchmark evidence. No cost ranking or LLM calls.
- Official source ledger: [PRICING_SOURCES.md](../PRICING_SOURCES.md).
  Evidence/policy: [MODEL_TIERS.md](../MODEL_TIERS.md).

## Known limitations and M2 contract

- OpenAI requests above 272K input tokens are blocked until conflicting published
  long-context output rates are resolved.
- Mistral caching remains unverified/disabled. Ordinary and batch rates are usable.
- DeepSeek has only two direct choices; period selection requires UTC and Chinese
  public-holiday awareness in the caller. No batch rate was verified.
- Groq enterprise prices require a quote. GPT-OSS batch never stacks cache discounts.
- Gemini 4 entries expire January 12, 2027. Flash-Lite storage describes explicit
  caching; implicit caching has no storage charge. M2 must distinguish mechanisms.
- M1 originally had no eligible summarisation/RAG models. M2 adds basic-only Haiku
  quick summaries; RAG and stronger summary tiers remain uncertain. Chat coverage
  remains limited. Further evidence/application evaluations are still needed.
- Estimates cover global text tokens only; tool, multimodal, regional, special
  inference-tier and ancillary fees are excluded. Provider tokenizers differ.
- No live account entitlement checks; published availability can differ by account.
- Snapshot dates do not guarantee unchanged future pricing. Refresh source data
  before using it for later decisions; no automation was requested or added.

## Verification

M1 completed 2026-12-17. Final executed checks passed:

- `npm run typecheck` — strict TypeScript, exit 0.
- `npm run lint` — ESLint 10, exit 0.
- `npm test` — Vitest 5.1.2, 27 tests in one file passed, exit 0.
- The dependency upgrade install audited 128 packages and reported zero vulnerabilities.

Initial Vitest 3 dependencies were upgraded after an executed audit reported three
development-tool vulnerabilities. The final lockfile pins the verified toolchain.
M1's data/query interfaces are consumed by M2 below, within their explicit limits.

## Assignment inputs still needed

- Assignment release date confirmed by the user: December 15, 2026. Exact
  submission deadline still needs confirmation.
- Three genuine customer interviews, as required by the original checklist.
- Final submission artifacts and deployment remain future roadmap work.

## M2 implementation — complete 2026-12-17

- Added `src/lib/cost-engine/` with a typed workload boundary, structured errors,
  independently testable cost/cache/batch/routing estimators and scenario selection.
  Multiple workload lines return individual and aggregate monetary totals, savings
  percentages, incremental contributions, sources, assumptions and unavailable reasons.
- Compares the original configuration, every priced/context-feasible M1 quality
  alternative, and justified fixed-schema classification/extraction routes. Top
  three full alternatives are ranked by final comparable cost, not category.
- Prices model-specific traffic, cache reads/writes and eligible async fractions;
  respects non-stacking, independent warm-up, minima, retention, mandatory uncached
  tokens and explicit hit assumptions. Loss-making cache/batch choices are skipped.
- Selects the lowest final scenario, preserving original-first ties and zero
  independent savings when no improvement exists. An initially more expensive model
  may win after features; the premium is honestly negative in the model-stage
  contribution. All contributions telescope to actual total savings.
- Meterline's flat 20% applies separately to residual cost, explicitly labeled an
  assignment assumption, not a commercial quote. Optional disabling is supported.
- Added known model input/output caps and combined-context checks without changing
  M1 base prices. Existing uncertain models retain spend calculations.
- M2 research supports basic-only Haiku quick summaries. RAG and stronger summary
  placements stay uncertain. Flash-Lite creation/write pricing is explicitly
  unverified: the previous ledger assumption about creation input billing was removed.
- Runtime remains pure TypeScript without calls, secrets, UI or new dependencies.

Final executed checks: `npm run typecheck` and `npm run lint` passed, exit 0;
`npm test` passed **71 tests** (27 pricing, 44 cost-engine). Tests include exact
dollars, an independent 1,000-request calculation and a 64-case conservation/savings
grid. No LLM intake, CI, deployment or real account/commercial validation was added.

Contract and examples: [COST_ENGINE.md](COST_ENGINE.md).
Detailed verification: [TESTS.md](../TESTS.md).

### M2 limitations

- Hit rates, cache locality/reuse, eligible batch shares and easy-request splits
  are supplied estimates, not measured guarantees. Routing requires both priced
  destinations to meet the original quality floor and a caller-validated predicate.
- Equal billed token counts across models approximate costs only; they do not
  establish equal quality. Split requests crossing rate/context thresholds into
  separate homogeneous lines. Special long-decode modes are excluded.
- Mistral, DeepSeek and Flash-Lite cache savings remain unavailable where full
  policy inputs or tariffs are unverified. A synthetic policy fixture tests storage
  arithmetic without assigning an invented live tariff to a provider.
- Original M1 rate/expiry, quote, text-only and quality-evidence limits still apply.
  Ancillary fees, classifier/retry overhead and real entitlement checks are excluded.
- M2 was ready for review within this estimator contract. Its application
  prerequisites were subsequently implemented in M3; the full product is not complete.

## M3 application and landing — 2026-12-17

**Implemented and builds; browser QA pending, not fully signed off.**

- Completed missing M0 setup: Next.js 16.5.3 App Router, React 19.3.1, Tailwind
  4.3.5, Lucide, strict TypeScript and existing ESLint/Vitest. M1/M2 source and
  all 71 pre-existing tests are unchanged.
- Added reusable layout/link/surface primitives and warm light styling with slate
  text, emerald savings/actions, responsive CSS, visible focus and a skip link.
  Native semantic controls avoid unnecessary shadcn/Radix dependencies.
- `/` includes the requested hero, provider coverage, interactive engine sample,
  workflow, four opportunities, trust explanation, six FAQs and Meterline footer.
  Noninteractive content renders on the server. Sample assumptions are labelled;
  optional Meterline pricing is off by default and no testimonial/count is invented.
- `/analyze` honestly describes unfinished intake; `/sources` and `/methodology`
  link to evidence. `/report/[id]` returns a real HTTP 404 until reports exist.
  Loading is scoped to analyze to preserve that status. Error/404 handling, SEO
  title/description, Open Graph text metadata and a local SVG icon are included.
- CI is configured on pushes/PRs to main: locked install, lint, type-check, tests
  and build. Actions use verified v6 commit SHAs. No hosted green run is claimed.

### Executed M3 checks and limits

`npm ci` completed with zero reported vulnerabilities. Lint and strict type-check
passed. Vitest passed **80 tests** (71 preserved + nine new). Production build
passed and `npm start -- --hostname 127.0.0.1 --port 3040` started successfully.
HTTP checks returned 200 for `/`, `/analyze`, `/sources`, `/methodology` and 404
for `/report/sample`. Landing HTML includes SEO/Open Graph metadata and the
engine-generated default $46.61 figure.

Browser access to the local origin was declined. The user chose to finish with
browser checks unverified. No desktop/mobile visual inspection, 320px overflow,
actual interactive/keyboard browser test, Lighthouse audit, screenshot capture
or deployment is claimed. M3 remains open for manual browser sign-off. The owned
preview server is stopped after checks.

Personal intake, report dashboards, database/storage, lead capture, email and
public sharing remain future work. No provider keys, LLM calls or inference
requests were added. Pricing remains a dated snapshot and the Meterline discount
an assignment assumption. See [LANDING_COPY.md](../LANDING_COPY.md) for actual
copy and [TESTS.md](../TESTS.md) for verification details.

## M4 first increment — 2026-12-18

**Partial implementation; M4 is not complete.**

- Replaced `/analyze` with a controlled multi-workload form: add/remove rows,
  provider/model catalogue choices, requests, input/output tokens, task, quality,
  repeated-prefix percentage and batch-eligible percentage. Up to 50 rows.
- Versioned localStorage drafts restore after hydration without overwriting them
  with initial defaults. Blank/invalid numeric edits remain text until calculation;
  corrupt storage and unavailable storage are handled with visible notices.
- Calculate calls existing M2 `optimiseWorkloads()` with Meterline explicitly OFF.
  Shows aggregate baseline/optimised monthly spend, annual savings, per-line
  rationale, assumptions and structured validation errors. Edits invalidate results.
- Restricted/unpriced models cannot be newly selected; stale saved IDs remain
  visible and fail calculation gracefully. DeepSeek requires a declared period.
- No M1/M2 changes, dependencies, LLM calls, database or API integration. CSS uses
  existing tokens and responsive grids; inputs have labels, legends and error states.
- Added draft round-trip, invalid storage, real multi-line engine, pricing/error
  and server-rendered form tests. Updated the former analyze-placeholder assertion.

Executed checks: `npm run typecheck`, `npm run lint` and `npm test` passed;
85 tests in four files, including five new intake tests. No production build or
browser interaction/reload verification was run for this urgent increment.
Remaining M4 work includes browser/keyboard and
reload testing, full form polish, per-field error focus, advanced cache assumptions,
and updating older prototype copy. Repeated share alone does not enable cache
savings, and routing remains off. No public reports or backend storage are added.

## M4 intake polish — 2026-12-19

**Implementation verified locally; browser sign-off blocked, so M4 remains open.**

- Preserved controlled rows and direct M2 calculations. Added field-level errors
  keyed by workload ID/field, linked descriptions, invalid states, error summary
  and first-invalid-control focus (including opening advanced assumptions).
- Numeric text remains intact on failure. Provider changes clear incompatible
  model selections; unknown/restricted/unpriced models and context limits have
  actionable messages. Add/remove preserves other rows and manages focus; the
  50-row limit has a disabled action and explanation.
- Version-two drafts under the existing storage key accept version-one drafts,
  preserve incomplete edits/cache inputs, and avoid initial default overwrites.
  Corrupt, blocked and quota-limited storage has visible recovery guidance.
  Example replacement and draft clearing require confirmation when applicable.
- Added model-wide optional cache assumptions for supported, fully priced models:
  hit estimates, supported mechanism/retention, maximum reuse gap and measured
  prefix eligibility where required. No universal numeric defaults or inferred
  hits. Explicit confirmation enables estimates; edits revoke confirmation and
  clear results. Missing assumptions leave caching off with M2 explanations.
- Routing remains disabled: this form does not establish validated classifier
  evidence. Meterline remains OFF. Aggregate/per-line estimates come from M2;
  unchanged efficient workloads retain zero independent savings.
- Reused design tokens with two-column desktop/single-column mobile styling,
  labelled help and native disclosures. Updated landing/README copy: manual intake
  is available; AI-powered plain-English intake is upcoming M5.
- Added React Testing Library, user-event and jsdom as development-only test
  dependencies. All original 85 cases retained (obsolete copy expectation updated),
  plus 26 intake cases: **111 tests in six files** passed. Lint, strict type-check
  and production build passed. Production server started successfully on port 3040.
- Real browser navigation was rejected by a saved origin permission policy despite
  the user's chat approval. Browser reload persistence, desktop/320px appearance
  and keyboard traversal remain unverified. jsdom remount/focus tests passed;
  they do not substitute for browser checks or a full accessibility audit.

Pricing remains the 2026-12-17 snapshot. Provider entitlement, actual cache hit
rates and output quality are not measured. Report storage/sharing/email, M5
intake and the M6 dashboard are not implemented. M4 cannot be marked complete
until the blocked browser acceptance checks are performed.

## M5 AI workload extraction — 2026-12-19

**Implementation complete for the documented single-host deployment; AI defaults OFF.**

Implementation uses the existing M4 form/state and unchanged M1/M2 financial code.
Deployment is deliberately restricted to one persistent Node host; multi-host and
serverless deployments need a different shared transactional budget backend.

- Added optional description/example/extract controls, loading/error/timeout copy,
  staged suggestions, explicit existing-draft replacement confirmation and a manual
  entry focus action. Description and manual values survive extraction failures.
- Added `POST /api/intake/extract`: exactly one bounded OpenAI `gpt-6-luna` Responses
  call, strict JSON Schema generated from Zod, independent validation, no tools,
  retries, background execution or LLM prices/recommendations. No live call made.
- All fields carry explicit/inferred/missing provenance. Unsupported explicit quotes
  become inferred. Model families, unknown/unmentioned names and model guesses stay
  blank; unknown provider/task/quality/numbers also stay blank, not manual defaults.
- Suggestions load into the same editable rows. All AI-read values require review;
  calculation is gated in the shared intake adapter. Edits, cache changes, row
  add/remove and reload revoke approval. V3 drafts preserve provenance and accept
  v1/v2 data, but never restore authoritative review approval. Incomplete restored
  drafts are protected from silent replacement.
- Added a persistent SQLite ledger, exclusively provisioned before enablement.
  `BEGIN IMMEDIATE`, integer micro-USD and FULL synchronous transactions coordinate
  every worker on the same file. Six real OS processes tested concurrent admission:
  24 attempts, 16 maximum reservations admitted, no overshoot above $5.
- Enforces three admitted attempts/IP/hour and $5 over a rolling 24 hours, stricter
  than calendar-day resets. Unresolved maximum reservations never expire. Completed
  bounded usage reconciles once at conservative ceilings; unknown/partial usage
  or failed settlement retains the full reservation. Missing/busy/broken storage
  fails closed before the provider. No request content is logged or stored there.
- Each call reserves $0.295509: full published context plus bounded output, including
  long-context/30-minute write rates and regional headroom. No approximate tokenizer
  is needed for the cap. Sources checked December 19; AI disables after December 26
  UTC pending source/code review. This covers the dedicated ordinary global key,
  not unrelated spending or arbitrary special commercial charges.
- Added complete prompts/schema, `.env.example`, source/operations/setup docs and
  updated landing copy. Zod is the only new package. No report storage, auth,
  lead capture, email, AI cost engine or full results dashboard was added.

Executed verification: lint and strict type-check passed; **144 tests in ten files**
passed, retaining all 111 earlier cases (updated outdated landing copy assertion).
Includes actual persistent cross-process budget tests, route-to-ledger integration,
mocked API failures/timeouts and real manual/AI review calculations in jsdom.
Final `npm run build` passed, including the dynamic extraction API route. No live
paid calls, production configuration or public deployment were exercised.

Operational enablement still requires a dedicated server key, trusted ingress/IP
configuration, stable hash secret and one shared persistent local ledger. AI is OFF
by default. Node 22 SQLite is experimental. No live extraction-quality evaluation,
public deployment or browser verification is claimed; M4 browser sign-off remains
open. See [AI_INTAKE.md](AI_INTAKE.md) and [PROMPTS.md](../PROMPTS.md).

## M6 optimisation results dashboard — 2026-12-20

**Implementation complete; desktop/320px browser QA remains unverified.**

- Successful M4/M5 calculations now display reusable summary, workload,
  alternatives, source-reference and signed lever-chart components. All financial
  scenario calculations still use unchanged M2 code. No new dependency was added.
- Summary includes baseline/current monthly spend, optimised spend before
  Meterline, monthly/annual savings and percentages. Independent optimisation and
  hypothetical Meterline savings are separate. The discount is OFF initially;
  its opt-in reruns `calculateDrafts()`/`optimiseWorkloads()` with the existing
  assumptions, never multiplying rendered totals. Nothing is saved as a report.
- Per workload: original host/model, task, quality floor, volumes, selected model(s)
  and request percentages, strategy, costs/savings, feature status, detailed reasons,
  processing pools, assumptions and source dates. Alternatives come directly from
  M2 (zero to three), with task tiers, costs, baseline comparisons and evidence.
  Missing alternatives remain explicit rather than being fabricated.
- The diverging chart uses M2's model/routing, cache, batch and optional Meterline
  increments. Higher initial model cost stays negative; subtotal savings are not
  plotted again. A real Groq-to-Haiku cache scenario tests a negative $0.07 model
  contribution and $0.793 final pre-Meterline cost. Unrounded contributions telescope
  to baseline minus final cost, within floating-point tolerance.
- Adaptive currency formatting preserves positive sub-cent amounts. Zero-baseline,
  zero-independent-savings, missing-assumption and evidence-limited states explain
  their meaning. Above $1,000/month, the Meterline CTA explores the local assumption,
  not a guaranteed commercial offer. Under $50/month, notifications are explicitly
  planned/unavailable; no signup or interest is falsely saved.
- Successful calculation focuses/scrolls to the results heading. Meterline changes
  keep control focus. Edit/recalculate controls reuse the current form; all prior
  stale-result clearing, validation focus, browser drafts and AI review remain.
- Uses native headings, definition lists, details, labelled controls and existing
  tokens, with a single-column mobile layout and text equivalents for chart bars.
  No M7/M8/M9 storage, email, sharing, authentication or AI recommendations added.

Executed checks: lint, strict type-check, **163 tests in eleven files** and production
build passed. All previous 144 test cases retained; the old zero-savings assertion
now targets its labelled annual metric because the dashboard adds monthly figures.
Nineteen new tests cover engine-backed dollars/percentages, multiple lines, top
three/no alternatives, negative chart values, conservation, the engine-driven
Meterline toggle, exact/high/low thresholds, zero/sub-cent amounts, sources, focus,
editing, recalculation and AI-reviewed intake. Tests use no paid provider calls.

No current browser navigation or Lighthouse audit was performed. The user chose
to leave browser checks unverified after the earlier saved preview-origin denial.
Actual desktop/320px visuals remain unverified; M3/M4 browser sign-off stays open. Pricing is still
the December 17 snapshot with its existing evidence/availability limits. CI status
for the pushed M6 commit is checked separately after push, without rewriting history.

## M7–M9 backend increments — started 2026-12-20

Partial, not production-ready. No Supabase/test Postgres, Resend or Vercel credentials
are configured; Docker's daemon is unavailable. The SQL migrations have not been
applied. Production backend features and Postgres paid AI are locked behind a
checked-in false verification gate, not a user-toggleable bypass.

Increment 1 adds constrained/RLS-separated reports, leads, budget and rate-event
tables, narrowly granted budget/rate SQL functions, a bounded pg pool and asynchronous
ledger adapter. SQLite local mode remains, with unchanged cap/rate/usage policy;
serverless SQLite is still prohibited. AI mutation requests now require an exact
configured Origin. No provider secrets enter the client.

Executed checks: lint, type-check, 168 passing tests, one real-Postgres integration
test skipped without TEST_DATABASE_URL, and production build passed. Mocked adapter
tests are not concurrency verification. M7–M9 remain open. See DATABASE.md.

Increment 2 adds allowlisted report inputs, M2 server recomputation, reduced stored
snapshots, separate consent-validated leads and durable submission-id conflict
handling, parameterised SQL functions, gated APIs and optional dashboard controls.
No client costs, AI text/review flags, router attestations or lead PII enter public
snapshots. Saved reports omit unneeded evaluated scenarios. Unknown measured-prefix
claims are not accepted; any accepted cache parameters remain estimates. Server
snapshots can differ where a local measured-prefix claim cannot be verified.
Database-unavailable controls are disabled and never claim persistence. Lint,
type-check, 183 tests and build passed; one real database test remains skipped.
Persistence/UI tests use mocked database/HTTP responses, not live Supabase evidence.

Increment 3 adds a dynamic read-only `/report/[id]`, canonical noindex OG/Twitter
metadata and an `ImageResponse` PNG route. Only stored validated snapshots supply
numbers. Report reads never join leads; missing/expired/disabled reports share the
same safe fallback. Snapshot dates/source references stay historical, not replaced
by current catalogue metadata. Public presentation hides edit/share/contact forms.
Lint/type-check/build and 187 full-suite cases passed (one real PG skip); a focused
five-case public-report suite also passed after adding a populated PNG test. Both
missing and populated PNG responses were actually encoded, not visually inspected.
Public data access stays disabled until real backend verification. No live saved
report, deployment or social-crawler/browser verification is claimed.

Increment 4 adds Resend acknowledgement integration and migration-defined durable
email claims/status. Claims are committed before sending; stable provider idempotency
keys complement once-only database state. Timeouts/network ambiguity stay unknown
without automatic retries. Accepted means provider acceptance, not inbox delivery.
Missing key/verified sender disables sending and records not-configured; a saved
lead is never deleted for email failure. Raw company/workload data is omitted from
email; linked reports use only the canonical public URL. Additional migration
explicitly revokes Supabase anon/authenticated access and hardens default grants.

Final local checks: lint, strict type-check, **199 passing tests / 2 real Postgres
tests skipped (201 total)**, production build and HTTP smoke checks passed. Existing
163 cases remain, with obsolete availability assertions updated for this scope.
Both real Postgres tests are skipped: atomic budget concurrency, and report/lead/
role-isolation/duplicate email-claim verification. Mock tests do not verify these
database properties. All four SQL migrations remain unapplied. No live paid AI,
Supabase write, email or browser/Lighthouse verification occurred.

Production-server smoke: `/`, `/analyze`, `/sources`, `/methodology` returned 200;
missing report returned 404/no-store; OG fallback returned 200 PNG/no-store. With
AI/backend/email explicitly disabled, POST intake/reports/leads returned 503/no-store.
The owned preview server was stopped afterward. `vercel whoami` failed because its
stored token is invalid, and no linked Vercel project exists. No deployment performed.

M7–M9 remain incomplete for production: configure Supabase/admin and restricted app
roles, apply migrations, run both real tests and review pooling/privileges/budget
cutover before changing SHARED_BACKEND_VERIFIED; provide canonical HTTPS/trusted IP
configuration, a Resend key/verified sender and valid Vercel authentication/project.
Manual intake and the complete deterministic dashboard work without these services.

## Task 1 — production deployment preparation, 2026-12-21

Started from clean `main` at `30a4a16`. Added an explicit Next.js framework setting
in `vercel.json`, pinned Node `22.x` in the package/lock metadata and ignored local
`.vercel/` linkage. No UI, M2 calculations or backend safety gates were changed.

Executed `npm ci` successfully (zero reported vulnerabilities), lint, type-check,
199 passing tests / two skipped real PostgreSQL cases, and a successful production
build. The automated manual-form test calculates through the existing M2 engine:
$14.00 baseline, $0.52 displayed optimised monthly spend and $161.70 annual savings,
with Meterline OFF. This is jsdom verification, not a deployed browser calculation.

Started the production server locally with AI/backend/email explicitly OFF.
`/`, `/analyze`, `/sources` and `/methodology` returned HTTP 200. POST extraction,
reports and leads returned HTTP 503 with friendly JSON messages and no exposed
exceptions. The owned server was stopped after checking. Scanned 107 tracked files
for common API-key/private-key/credentialed-Postgres-URL patterns: no matches.
Only `.env.example` is tracked among private-env/key filename patterns; private
environment files and future Vercel linkage are ignored. This limited scan is not
a guarantee against every possible secret format.

Deployment is blocked: Vercel CLI 50.1.3 now reports **No existing credentials
found. Please run `vercel login` or pass `--token`**. No `VERCEL_TOKEN`, organisation
or project IDs are available, and no project is linked. No production deployment
or public HTTPS URL was created. The required user action is `vercel login` using
an account authorised for TokenTrim; link/create the project and run `vercel --prod`
after authentication. Public HTTPS, deployed calculations, browser console,
desktop/mobile overflow and navigation remain unverified. No Supabase/Resend work
was started. `SHARED_BACKEND_VERIFIED=false` remains intentional and unchanged.

## Task 2 — Supabase access boundary, 2026-12-21

The user subsequently deployed https://tokentrim-iota.vercel.app. Vercel CLI is
now authenticated and linked to TokenTrim. Production environment listing returned
no variables. No local database/test URL, Supabase token/configuration, connected
Supabase tooling or running Docker daemon is available. No PostgreSQL migration,
query, provisioning or role changes were attempted. The user's existing local
`.gitignore` edit from Vercel tooling was preserved and excluded from this commit.

Inspected migrations 001–004, pg pool, ledger adapter, IP/origin validation and
real integration cases. Focused database suite: three offline tests passed, two
real PostgreSQL cases skipped. Full lint, type-check, 199 tests (two PostgreSQL
skips) and production build passed. No actual transaction/concurrency, pooler,
production privilege, email-claim or persistence verification is claimed.

Actual HTTPS checks: `/`, `/analyze`, `/sources`, `/methodology` returned 200;
missing `/report/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa` returned 404. Reports, leads
and AI POST routes returned friendly 503 JSON. No real report or lead was saved;
the release gate remains false. No paid AI, email setup or redeployment occurred.
Vercel forwarding-header behavior is documented by the provider but was not
observed in a deployed function; no trusted-header setting was assumed.

Stopped at the requested safe configuration boundary. The exact project creation,
disposable-test setup, migration order, restricted login, secure Vercel variables
and verification sequence are in DATABASE.md. Supply secure test/admin access and
a restricted production connection before resuming. Paid AI requires its additional
key/pricing/budget/ingress verification and remains OFF. No secrets were printed.

## Production-only verification tooling — 2026-12-21

The user reports production migrations 001–004 were applied via Supabase SQL Editor
and explicitly chose to skip a separate test project. This is user-reported, not
observed SQL evidence. No migration was reapplied. Production must never be supplied
as TEST_DATABASE_URL; the existing schema-dropping suite remains disposable-only.

Added a separate native-Node production smoke CLI and strict TypeScript checker.
It accepts only a dedicated restricted-login URL/explicit rollback-only confirmation,
uses strict TLS, checks actual login privileges and eight SQL functions/RLS/table
grants, verifies a denied lead read via savepoint, then probes budget cap/rate
admission and independent-connection lock contention inside transactions that always
roll back. It makes no report/lead write, migration, deletion, settlement, email or
paid AI call, and never flips the gate. Dedicated clients close on every exit.
The check temporarily holds the budget lock; use with AI disabled. It is bounded
smoke evidence, not a complete production policy proof or persistence test.

No restricted connection URL is available. The CLI was executed without credentials
and failed closed with a configuration message. Seven new offline orchestration
tests cover success/rollback, wrong login, SQL failure, budget unavailability,
missing contention, unexpected direct access and cleanup failure. These are mocks,
not real PostgreSQL verification. Exact restricted-role SQL, pooler username,
private smoke configuration, command and Vercel variables are in DATABASE.md.
SHARED_BACKEND_VERIFIED stays false; paid AI and unverified ingress remain disabled.

### Subsequent real production smoke verification — 2026-12-21

The user supplied a restricted pooler connection through an ignored local file.
Initial TLS validation failed with SELF_SIGNED_CERT_IN_CHAIN before authentication.
The user downloaded the Supabase CA certificate; it parsed as a currently valid CA.
Retried the dedicated smoke CLI with NODE_EXTRA_CA_CERTS pointing to that file at
process startup, keeping rejectUnauthorized=true. The real smoke run exited 0:
restricted identity on two connections; all eight function signatures/definer/grant
checks; table RLS/no direct grants and actual denied lead read; independent connection
blocked on the shared budget lock; rate/cap probes rolled back and same-actor
admission restored. No persistent probe reservation was committed. No destructive
integration tests, paid calls, report/lead writes, email or gate change occurred.

This verifies the bounded smoke assertions, not all settlement/expiry/concurrency
or persistence semantics. Production Vercel CA trust/configuration, actual ingress
overwrite behavior and live report/lead flows remain unverified. The shared gate
and paid AI remain OFF pending review; no activation or redeployment occurred.

## Verified Vercel report/lead activation — 2026-12-21

Following explicit user authorisation, configured production through authenticated
Vercel CLI stdin with the restricted application pooler URL, trusted Supabase CA PEM,
canonical origin and stable HMAC secret. No values were printed, put in CLI arguments
or committed. Added explicit server-only CA support while retaining strict TLS/hostname
verification, bounded pg pool/timeouts and unnamed queries. Added .vercelignore to
exclude local environment/verification files from deployment uploads.

Before storage activation, executed a real rollback-only report/lead preflight using
the actual restricted pooler: M2-recomputed $14 baseline/$161.70 annual estimate,
report reload, synthetic consented lead and duplicate ID, public snapshot exclusion
of private contact fields, email-disabled claim and confirmed report absence after
rollback. No row was committed by this test; identity sequences may advance.

A deployed token-protected readiness route proved Vercel CA/pooler connectivity and
restricted privileges with storage still OFF. Normal and forged forwarding headers
were compared via keyed fingerprints: all three candidate headers rejected spoofed
values and preserved the observed address. Selected x-vercel-forwarded-for. No raw
IP, lead data or secret was returned. Unauthenticated probe access was 404.

Reviewed SHARED_BACKEND_VERIFIED=true for storage only after those checks and the
prior actual budget-lock/cap/rate rollback smoke. Added a separate checked-in
PAID_AI_BACKEND_VERIFIED=false; Postgres AI remains blocked even with storage enabled.
Vercel BACKEND_ENABLED=true, INTAKE_ENABLED=false and email flags false. No provider
key or Resend setup was added. Existing local single-host safeguards are preserved.

Actual production HTTP calls then committed one synthetic report and one synthetic
lead (.invalid address/company explicitly marked verification). Duplicate submit
returned the same lead ID. Public report was 200/read-only/noindex/canonical, with
the expected engine values and no synthetic email/company/lead ID; its real OG PNG
returned 200. Cross-origin report write was 403; paid AI was 503 and lead email
status not-configured. No email or paid provider request occurred. The synthetic
records remain under normal report expiry/lead retention; no delete was attempted.

Removed the temporary probe token and redeployed. The probe returned 404 even with
the old token. Main routes and existing report were 200 HTTPS; missing report 404,
AI 503, and intake exposed backendAvailable=true. Local static artifact scan (18)
and deployed JS scan (13 plus public HTML) found no checked secret-value matches.
No browser interaction, desktop/mobile visuals, console or Lighthouse audit occurred.

Final lint/type-check/full tests/local production build passed: 212 tests passed,
three default skips (two destructive disposable-only cases plus the explicit-opt-in
production preflight, separately executed/passed). Vercel production builds passed.
M7 storage and M8 sharing are now enabled with this bounded evidence; M9 email and
full paid-AI policy/settlement/expiry/multi-worker/disaster-recovery review remain
open. No destructive integration suite ran against production. Local Vercel tooling
and the user's uncommitted .gitignore edit remain outside the implementation commit.

## Final assignment documentation — 2026-12-21

Read the original eight-page Credex assignment PDF found outside the repository,
confirming root filenames, exact daily fields, word limits and that Meterline is
fictional. Created ARCHITECTURE, RETRO, GTM, UNIT_ECONOMICS, CUSTOMER_CONVERSATIONS and
METRICS; rewrote README to remove superseded deployment claims. Commercial plans,
growth/funnel costs and 10k-report capacity calculations are labelled assumptions,
not measured traction, invoices or commercial quotes. No runtime/application,
tests, dependency, migration or CI configuration was changed.

The interview document is deliberately incomplete: zero evidenced interviews,
three templates requiring real metadata, 150–300-word notes, at least three direct
quotes, surprise and actual product impact. RETRO has five 150–400-word drafts;
candidate ratings/personal review and a genuine historical prompt failure are not
invented. Added retrospective exact-field daily rollups from recorded work, while
leaving all hours and missing earliest-day activity unknown. Five local author/
committer calendar dates (Dec 17–21) match the PDF's command; the daily-index
convention and four-date UTC interpretation are explicitly disclosed. No Git dates
or history were changed.

Production browser access succeeded for documentation captures. Navigated home to
analysis, loaded the built-in example, calculated real M2 results ($14.00 baseline,
$0.52 displayed optimised, $161.70 annual; Meterline OFF) and captured three original
1265 × 712 JPEGs. This supersedes earlier statements of no browser activity only
for that limited desktop path. Mobile/reload/keyboard/console/Lighthouse remain
unverified; M3/M4 overall sign-off stays open. No demo/video/Lighthouse work started.

Reran lint/type-check/tests/build: passed, 212 tests with three default skips. Added
documentation-only native Node helpers for mechanical required-file/link/anchor/
word-count/Git-date checks and a generated manifest listing all 215 reported cases
across 20 files. HTTP checks of main production routes/existing report returned
200 HTTPS. Pricing data/source dates were not refreshed. Paid AI and transactional
email remain OFF; no live email, interview, customer result or submission receipt
is claimed. See SUBMISSION_AUDIT.md for remaining mandatory evidence.
