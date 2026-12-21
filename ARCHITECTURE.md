# TokenTrim architecture

Verified implementation baseline: backend commit `7114971`, December 21, 2026.
Production: [TokenTrim](https://tokentrim-iota.vercel.app). Meterline is the
**fictional** committed-capacity/gateway company in the assignment, not a verified
commercial supplier. The architecture below distinguishes deployed paths from
implemented but disabled integrations.

## System and trust boundaries

```mermaid
flowchart TD
  Visitor[Visitor: no login] --> Form[React controlled workload form]
  Form <--> Draft[Browser localStorage: versioned drafts]
  Form --> Validate[Typed intake validation and explicit assumptions]
  Validate --> Engine[Pure TypeScript M2 optimiser]
  Catalogue[M1 dated prices and task evidence] --> Engine
  Engine --> Dashboard[M6 results: estimates and incremental savings]
  Dashboard --> Save[Optional report POST: Origin, bounds, HMAC IP limit]
  Save --> Recompute[Allowlist input and recompute with M2]
  Recompute --> Reports[(Supabase reports: public numeric snapshot)]
  Reports --> Public[Read-only report page and dynamic OG PNG]
  Dashboard --> Contact[Optional consented lead POST]
  Contact --> LeadGuards[Origin, bounded Zod input, durable IP limit]
  LeadGuards --> Leads[(Supabase private leads)]
  Leads -.-> Email[Resend acknowledgement: DISABLED]
  Description[Plain-English description] -.-> AIGate[Paid AI gate: DISABLED]
  AIGate -.-> Budget[(Durable reservation before any provider call)]
  Budget -.-> Provider[One bounded structured-output LLM request]
  Provider -.-> Review[Schema, provenance, explicit user review]
  Review -.-> Form
```

Solid paths are enabled. Dotted paths describe implemented optional features that
are OFF in production. Public report reads never query or join leads. Connections
and credentials stay in Node server functions; there is no browser Supabase client.

## Intake to final report

1. The client stores string-valued edits, including incomplete numbers, in versioned
   localStorage. Hydration/restoration does not replace an existing draft with
   defaults. Numeric parsing produces structured errors rather than converting an
   empty field to zero. Errors use stable workload IDs, descriptions and focus.
2. Optional AI extraction would send at most 3,000 description characters through
   the server route. Zod validates a strict structured response; provenance marks
   explicit, inferred and missing values. Unknown model families remain blank.
   Review is required before calculation and is revoked on edits/reload. Raw
   descriptions are not placed in public snapshots. This path is currently disabled.
3. `optimiseWorkloads()` consumes validated workload lines and the checked-in M1
   catalogue. Manual calculation is browser-local and makes no provider request.
   The engine validates token/context/rate bands, prices the original workload,
   compares eligible replacement and justified routing scenarios, then evaluates
   model-specific caching and batch partitions. It selects complete scenario costs.
4. Results show incremental model/routing, cache and batch contributions. The
   optional assignment-only Meterline 20% applies to residual eligible cost and is
   OFF in the UI by default. The engine API has its own documented default; callers
   must supply the UI setting explicitly. Formatting rounds only the displayed
   values, not scenario comparisons.
5. Saving posts only numeric/enumerated inputs and allowed assumptions, never
   client-calculated savings. The server recomputes with the dated M2 snapshot,
   rejects unsupported attestations, enforces payload/rate limits and stores the
   validated result. Unsupported local measured-prefix claims can therefore make
   the saved estimate differ from the local one, as the UI explains.
6. A random 24-byte base64url token identifies the public report. The read-only
   page, metadata and ImageResponse PNG use stored values/source dates. Reports
   expire after 30 days; missing/expired reports return generic states. Noindex is
   a search preference, not access control: anyone with the link can read the report.
7. Contact submission is separate and optional after results. Email, company,
   consent and intent enter the private leads table. A submission UUID plus payload
   fingerprint makes unchanged retries idempotent. The stored email state is
   `not-configured` while delivery is off; collecting price-update interest does
   not operate an alert subscription or book a consultation.

## Stack and implementation decisions

Next.js App Router and React support one deployment containing static landing/
supporting pages, interactive intake/results, server mutation handlers and dynamic
public reports. TypeScript shares contracts across those boundaries without sharing
trust: all public inputs are validated again server-side. Tailwind/CSS tokens,
native controls and Lucide avoid a prebuilt dashboard. System fonts avoid a remote
font dependency. Zod is used at external boundaries, not as an alternative to SQL
constraints. Vitest/Testing Library cover arithmetic and interactions independently.

Supabase PostgreSQL fits durable reports, private leads and shared rate/budget
transactions. The `pg` adapter uses the restricted `tokentrim_runtime` login through
transaction pooling, one connection per warm instance, unnamed queries, strict
CA/hostname validation and bounded connection/query/statement timeouts. This is a
per-instance limit, not a global connection cap. RLS has no public policies; the
login has no direct table access and invokes narrowly granted SECURITY DEFINER
functions with a fixed search path. Four migrations are already applied by the
user; they are not idempotent and must not be reapplied blindly.

SQLite remains a tested **single persistent host** option for AI budgeting, never
a Vercel fallback. No ORM, queue, database browser SDK or email SDK was necessary.
The cost engine remains independent of persistence, network, clocks and LLM calls.

## Pricing and quality methodology

[PRICING_SOURCES.md](PRICING_SOURCES.md) is the December 17 catalogue ledger;
[MODEL_TIERS.md](MODEL_TIERS.md) separates task evidence from engineering judgment.
Twenty entries cover six hosts, with eighteen priced entries and two quote-only
Groq models. Missing tariffs are unavailable, not free. Context bands, DeepSeek
periods, cache reads/writes/retention/minima and batch stacking are provider-specific.
Equal billed token counts across models approximate cost, not equivalent quality.
Uncertain task placements never become recommendations; RAG can legitimately
retain its original model. The manual form does not invent a validated router.

The invariant is `baseline - final = model/routing + caching + batch + Meterline`,
within floating-point tolerance. A negative model-stage contribution can be valid
when later features make the complete scenario cheaper. See the independent
reference calculation and conservation grid in [TESTS.md](TESTS.md).

## Cost, latency and abuse boundaries

Paid AI is OFF through both environment configuration and
`PAID_AI_BACKEND_VERIFIED=false`, independently of the enabled storage gate.
If separately authorised later, one dedicated key must use one durable ledger.
Each attempt reserves 295,509 micro-USD before calling the provider. Pending
reservations plus conservatively settled usage in the rolling 24-hour window may
not exceed 5,000,000 micro-USD. Unknown usage retains its reservation indefinitely;
restarts/deployments do not reset the ledger. Sixteen maximum unresolved
reservations fit, not necessarily only sixteen completed requests per day.

The implementation allows one request, no automatic retries/tools/background work,
at most 8,192 output tokens and a 12-second provider deadline. HTTP bodies are
bounded and have a five-second read deadline; the client waits fifteen seconds,
while the Vercel route allows thirty seconds for bounded server work. These are
different deadlines, not a promised end-to-end response time. An early client
timeout does not release uncertain provider spend. Pricing-ceiling review expires
after December 26 UTC; no live inference-quality or billing test has occurred.

Exact-Origin/CSRF checks, an observed Vercel-overwritten IP header and stable HMAC
secret protect mutation boundaries. Durable per-IP/action limits are ten report
and five lead attempts/hour; paid admission would allow three/hour. Reports accept
128 KB, leads 4 KB, snapshots at most 2 MB/50 lines. Temporary authenticated
readiness diagnostics were disabled by removing their token and redeploying.

## Capacity plan: 10,000 reports/day (not load-tested)

Ten thousand saves/day average 0.116 saves/second. A planning burst factor of 20
means 2.32 saves/second, not measured capacity. A save uses rate admission and
report creation queries; a page's metadata/render and separate OG request can add
three reads. Five queries/report is therefore a minimal example, before leads,
retries and repeated views. Pool limits, instance counts and latency must be tested
together rather than treating one connection per instance as global protection.

Assuming 50 KB/snapshot and 30-day retention gives 15 GB of snapshot payload alone;
the 2 MB maximum would permit 600 GB. Indexes, lead/rate records and backups add
space. These are assumptions, not measured record sizes or invoices. Start with a
real traffic/row-size baseline, database connection monitoring, query latency and
an explicit hosting/database budget. No current account plan or bill was inspected.

At that scale, add measured connection/concurrency limits, storage/retention jobs,
cached immutable public reads with expiry-aware invalidation, and controlled OG
generation. Audit that caching cannot retain expired public content. Define private
lead deletion/consent operations and test backup restoration separately. Never
prune unresolved budget reservations or restore a budget snapshot that forgets
spend. A production email outbox/reconciliation process and delivery webhooks would
be needed before promising reliable delivery; neither is running now. Budget
admission stays globally serialized for correctness; optimise only after measuring
contention and proving the same invariant. See [DATABASE.md](docs/DATABASE.md) for
actual verification evidence and remaining operational work.
