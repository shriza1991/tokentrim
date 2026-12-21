# Database operations — implementation started 2026-12-20

## Current Vercel storage activation — 2026-12-21

Reports, public snapshots/OG PNGs and private consented leads are enabled at
https://tokentrim-iota.vercel.app. The user applied migrations 001–004. We did not
rerun migrations, create/drop a production schema, or use administrator credentials.
Real restricted-role rollback smoke, a rollback-only report/lead function preflight
and Vercel connection/ingress checks passed before reviewing the storage gate.
SHARED_BACKEND_VERIFIED is true for storage; PAID_AI_BACKEND_VERIFIED remains false.

Production environment contains the restricted transaction-pooler DATABASE_URL,
downloaded Supabase CA PEM as DATABASE_CA_CERT, canonical APP_ORIGIN, stable
INTAKE_IP_HASH_SECRET, INTAKE_IP_HEADER=x-vercel-forwarded-for and BACKEND_ENABLED=true.
These were supplied through Vercel CLI stdin without printing values. TLS verifies
the CA and hostname; SSL URL parameters cannot disable that policy. Paid AI and
email flags remain false, and no provider key or Resend setup was added.

A temporary token-protected readiness route verified the actual Vercel connection
and compared normal requests with forged x-forwarded-for/x-vercel-forwarded-for/
x-real-ip headers. All three were valid, rejected the forged sentinel and retained
the normal request's observed-address keyed fingerprint. No raw IP was output.
Unauthenticated readiness requests returned 404. BACKEND_VERIFICATION_TOKEN was
then removed and the final deployment returned 404 even with the former token.
Do not enable this diagnostic without a strong temporary server-only token.

Real production HTTP verification persisted one synthetic report and one consented
synthetic lead (reserved .invalid email, not a customer). Retrying the same lead
submission returned the same ID. The report loaded over HTTPS with $14.00 baseline
and $161.70 annual estimated savings, excluding email/company/lead ID. It was
read-only/noindex with canonical metadata and a real PNG. Cross-origin writes were
rejected; paid AI returned 503 and email status was not-configured. Synthetic report
data expires after 30 days; the synthetic lead follows ordinary retention and was
not silently deleted. The rollback preflight left no rows; sequence values may
advance despite rollback. No destructive integration test touched production.

This is storage readiness evidence, not complete AI budget, settlement/expiry,
multi-worker or disaster-recovery verification. The two destructive integration
cases still require a disposable database; never set TEST_DATABASE_URL to production.
Paid AI stays OFF. Instructions below preserve the pre-activation setup history.

Final redeployment preserved the saved report and exposed backend availability to
the intake UI. All four main routes and the saved report returned 200 over HTTPS;
missing report returned 404, paid AI 503. Thirteen deployed client JS assets and
the fetched public HTML contained no matches for the checked connection/secret
values. No browser visual, console or Lighthouse verification is claimed.
For local smoke runs requiring the downloaded CA, set NODE_EXTRA_CA_CERTS to its
trusted local path before starting Node. On Vercel the adapter reads DATABASE_CA_CERT
directly; no local filesystem path or TLS-verification bypass is deployed.

## Pre-activation production-only workflow — December 21 (historical)

The user reports migrations 001–004 were applied in production SQL Editor and
explicitly waived the separate test project. Do not reapply those non-idempotent
migrations. The earlier disposable-test instructions below are historical guidance;
**never set TEST_DATABASE_URL to production or run its integration tests there**.
Local source signatures match the adapter queries. Live SQL/function definitions
remain unverified until a restricted connection is supplied.

In production SQL Editor, create this application login once (if it already exists,
inspect it instead of recreating it):

```sql
CREATE ROLE tokentrim_runtime LOGIN INHERIT NOSUPERUSER NOCREATEDB
  NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT tokentrim_app TO tokentrim_runtime;
```

Set its password privately with `psql`'s `\password tokentrim_runtime`, or run
`ALTER ROLE tokentrim_runtime PASSWORD '<generated secret>';` privately in SQL
Editor. The placeholder is not a password. Never commit the populated statement,
put the password in a CLI argument or paste credentials into chat. No administrator
connection is accepted by the application smoke script.

Supabase **Connect → Transaction pooler** supplies the correct host/port 6543.
Use username `tokentrim_runtime.<project-ref>` and this role's own password,
percent-encoded in the connection URL. Do not use `postgres.<project-ref>`.
Keep certificate validation enabled; the script uses the same strict TLS policy
as the application's pg adapter. A certificate error is a blocker to investigate,
not a reason to set rejectUnauthorized=false.

Store only these local smoke settings in ignored `.env.production-smoke.local`:

```dotenv
PRODUCTION_SMOKE_DATABASE_URL=<restricted-role transaction-pooler URL>
PRODUCTION_SMOKE_CONFIRM=rollback-only
```

Run from the repository root, with paid AI disabled and preferably no concurrent
backend traffic:

```powershell
node --env-file=.env.production-smoke.local scripts/smoke-production-db.mjs
```

This dedicated script does not run Vitest, migrations, DDL, deletes, settlement,
email or inference. It uses two dedicated TLS connections and explicit transactions
that always ROLLBACK. It checks actual login attributes, inherited elevated roles,
all eight SQL function signatures/EXECUTE/SECURITY DEFINER/fixed-search-path settings,
table RLS/no policies/no direct grants, and an actual denied lead-table SELECT
(LIMIT 0, protected by a savepoint, with no lead values read).

Budget checks use random synthetic actor IDs: three admitted calls then rate denial,
a second connection timing out on the first transaction's shared lock, and budget
denial by the seventeenth maximum reservation. After rollback, three admissions for
the original actor verify rate-state restoration, then roll back again. No pending
or settled production reservation is deleted, changed or forgiven. The budget lock
is briefly held; this can delay other admissions. Per-statement/lock/idle limits
bound probes; connection closure rolls back if interrupted. All normal cleanup
paths explicitly roll back both clients. An already-full budget or concurrent
traffic can make the check unavailable: do not clear production budget records to
force success. Output contains check labels, never URLs, IPs, lead data or raw errors.

Passing is evidence for these probes only: it is not a full concurrent multi-worker
cap proof, settlement/expiry correctness proof, report/lead persistence test or email
idempotency verification. No smoke run flips SHARED_BACKEND_VERIFIED or enables AI.
Keep the gate false pending successful real checks and review of outstanding scope.

Minimal Vercel Production settings (secrets entered only through secure settings):

| Variable | Value before verification |
| --- | --- |
| DATABASE_URL | Restricted transaction-pooler URL, sensitive |
| APP_ORIGIN | https://tokentrim-iota.vercel.app |
| BACKEND_ENABLED | false |
| INTAKE_ENABLED | false |
| EMAIL_ENABLED | false |
| EMAIL_SENDER_VERIFIED | false |
| INTAKE_IP_HASH_SECRET | Stable randomly generated secret, at least 32 characters, sensitive |

Leave INTAKE_IP_HEADER unset until the actual deployment's overwrite behavior has
been tested with forged headers. Backend mutations remain unavailable until this
and database verification succeed. Do not add OPENAI_API_KEY yet. The disposable
test URL and smoke URL are not Vercel application variables. No Resend setup here.

## December 21 access check and minimal setup

Vercel is now authenticated and linked to `tokentrim`. The public application is
https://tokentrim-iota.vercel.app. Production environment listing returned no
variables. No local DATABASE_URL, TEST_DATABASE_URL, Supabase access token or
Supabase configuration is available. The Supabase connector is not installed;
Docker's daemon is unavailable. No migration/database query was executed.
The shared-backend release gate remains false, and paid AI remains OFF.

To unblock real verification:

1. In the Supabase dashboard, create `tokentrim-production` and a **separate,
   disposable** `tokentrim-test` project. Store each generated database password
   privately. Do not expose the `tokentrim` schema through the Data API.
2. For the test project, use **Connect → Direct connection**, or **Session pooler**
   if this machine cannot reach IPv6. Supply its administrator connection securely
   as `TEST_DATABASE_URL` in an ignored `.env.test.local`. Include valid TLS
   configuration; do not disable certificate verification. Never use production
   credentials for this variable. **Do not preapply migrations to the test project**:
   the integration suite requires an empty `tokentrim` namespace, applies SQL and
   drops its own schema. It also creates the NOLOGIN `tokentrim_app` role.
3. From the repository root run:

   ```powershell
   node --env-file=.env.test.local node_modules/vitest/vitest.mjs run tests/backend/postgres.test.ts
   ```

   Both REAL Postgres tests must execute and pass. They exercise 24 concurrent
   reservations, settlement, all four migrations, report reload, private-lead
   access denial, duplicate lead persistence and concurrent email-claim exclusion.
   They send no email or paid AI request. Mock tests are not a substitute.
4. After test verification, open the **production** project's SQL Editor as the
   migration administrator. Execute the exact contents of these files, in order,
   stopping on any error (they are not rerunnable migrations):
   `001_backend.sql`, `002_reports_leads.sql`, `003_email.sql`,
   `004_privilege_hardening.sql`. All are under `migrations/`.
5. Create a separate application login in private administrator tooling:

   ```sql
   CREATE ROLE tokentrim_runtime LOGIN INHERIT NOSUPERUSER NOCREATEDB
     NOCREATEROLE NOREPLICATION NOBYPASSRLS;
   GRANT tokentrim_app TO tokentrim_runtime;
   ```

   Set a strong unique password through private administration (`psql`'s
   `\password tokentrim_runtime` prompts without embedding it in a SQL file).
   If psql is unavailable, set it privately in Supabase SQL Editor with
   `ALTER ROLE tokentrim_runtime PASSWORD '<generated secret>';` and never save
   the populated statement to the repository or paste it into chat.
   Do not grant table access, ownership, administrator membership or BYPASSRLS.
6. In production **Connect → Transaction pooler**, use the displayed host and
   port 6543. The shared-pooler username for this custom login is
   `tokentrim_runtime.<project-ref>`, with its own password, not the postgres
   administrator's password. Percent-encode password characters in the URL.
   Verify real TLS/pooler connectivity and privileges using this exact login.
   Do not reuse the administrator test connection for the application.
7. In Vercel → TokenTrim → Settings → Environment Variables → Production, store
   the restricted connection as sensitive `DATABASE_URL` and set
   `APP_ORIGIN=https://tokentrim-iota.vercel.app`. Generate/store a stable secret
   of at least 32 characters as sensitive `INTAKE_IP_HASH_SECRET`. Leave
   `BACKEND_ENABLED=false`, `INTAKE_ENABLED=false`, `EMAIL_ENABLED=false` and
   `EMAIL_SENDER_VERIFIED=false` during verification. No public-prefix secret,
   Supabase service-role key or production test URL is needed.
8. Before setting `INTAKE_IP_HEADER`, verify ingress behavior on a protected
   preview with normal and forged forwarding headers: the candidate header must
   contain Vercel's observed address, never the forged value. Do not echo/log raw
   IPs; report only comparison booleans. Test the actual domain/proxy path. Vercel
   documents overwrite behavior for `x-forwarded-for`, but it has **not** been
   observed here. Do not treat that documentation as deployed verification.
9. Only after real tests, production restricted-role/pooling checks and ingress
   verification should the checked-in release gate be reviewed and
   `BACKEND_ENABLED=true` deployed. Then verify real report save/reload, public
   snapshot privacy and lead persistence separately. Keep paid AI and email OFF.
   AI additionally needs a dedicated key, reviewed current price ceilings and
   budget cutover evidence; no such verification occurred in this task.

Do not paste passwords, connection URLs or HMAC secrets into chat or commit them.
Connecting authenticated Supabase tooling is an alternative for administering the
projects; secure database connection configuration is still needed for pg tests.

References checked December 21:
[Supabase connection modes/custom-role usernames](https://supabase.com/docs/guides/database/connecting-to-postgres),
[Postgres roles](https://supabase.com/docs/guides/database/postgres/roles),
[Vercel request headers](https://vercel.com/docs/headers/request-headers#x-forwarded-for).

Supabase Postgres is the intended production backend. No database credentials or
test database are configured in the implementation environment; Docker's daemon
is unavailable. SQL migrations and adapters have NOT been run against real Postgres.
`SHARED_BACKEND_VERIFIED=false` in `src/lib/backend/db.ts` is a deliberate checked-in
release gate: production paid AI and public backend features remain disabled even
if environment flags are set. Do not flip it based on mocked tests.

## Provisioning and verification

1. Create separate Supabase production and disposable test databases/projects.
2. Apply numbered `migrations/*.sql` in order using the migration administrator.
   Never use the administrator or a service-role key in the application/browser.
3. Provision a restricted LOGIN role through secure admin tooling, grant membership
   in `tokentrim_app`, and supply its connection as server-only `DATABASE_URL`.
   Do not put passwords in migrations or `NEXT_PUBLIC_` variables. The role has no
   direct table access: only narrowly scoped SECURITY DEFINER functions with a
   fixed search path. Custom schema tables have RLS enabled, no public policies,
   and no grants to public/anonymous clients. Keep this schema out of PostgREST.
4. Use Supabase transaction pooling for serverless Node, TLS with certificate
   validation, max one pooled connection per warm instance, bounded connection/
   query/statement timeouts and unnamed parameterised statements. Direct/admin
   connections are for migrations/backups, not browser clients. Node 22.20+ required.
5. Configure `TEST_DATABASE_URL` only for a freshly isolated disposable database.
   `npm test` includes real integration tests when configured. They refuse an
   existing `tokentrim` schema and create/drop their own schema; never point this
   variable at production. Concurrent tests use independent pg connections.
6. Record successful real transaction, role isolation, pooling and deployed
   connection evidence before reviewing/removing the release gate. Supply canonical
   `APP_ORIGIN`, trusted ingress-overwritten IP header and stable HMAC secret.
   Block direct access to the origin server. Origin/CSRF and byte/time limits
   protect mutation routes. Missing/outage/configuration fails closed.

## Budget migration

Postgres uses a shared transaction-scoped advisory lock around read/admission/
insert, never an in-memory counter. It preserves M5's 295,509 micro-USD maximum
reservation, $5 rolling 24-hour cap, three paid admissions/IP/hour, indefinite
pending reservations and conservative once-only settlement. Provider/token limits
and price expiry remain unchanged. The existing SQLite mode is local/single-host
only; Vercel must never use it. Mode selection is explicit.

Before switching an existing SQLite deployment: disable AI, stop/drain traffic,
account for every outstanding/settled reservation in the rolling window and import
it into Postgres under administrator supervision, or keep AI disabled for at least
24 hours after all known completions AND indefinitely for unresolved calls until
provider usage is reconciled. Do not reset budget by creating an empty database.
There is no automatic migration that silently forgives unknown spending.

## Data boundaries and operations

Reports contain server-recomputed, numeric/enumerated workload snapshots and M2
result snapshots only. Leads are a separate private table. Public report readers
must never query/join leads. Expired/missing reports share the same safe fallback.
Rate limits are shared durable admission events (10 report / 5 lead attempts per
IP/action/hour). No request descriptions, raw exceptions or PII are logged.

Configure backups/PITR and private access according to the Supabase plan; no backup
or restore has been executed here. Never restore older budget state while a key is
usable. Disable calls, reconcile provider spending and account for unresolved
reservations first. Never purge pending reservations. Define lead retention,
deletion/consent handling, report expiry cleanup and secret rotation operationally
before public release. Rotating the IP hash secret must not reset the spending cap.

Official references checked 2026-12-20:
Report/lead persistence functions are in `002_reports_leads.sql`. API inputs are
allowlisted and recomputed with M2 before writing. Public snapshots exclude raw
descriptions, input IDs, AI review metadata and all contact information; stored
counterfactual scenario arrays are omitted to bound size. A measured-prefix flag
or validated router cannot be established through a forged JSON confirmation, so
these flags are never accepted. All remaining numeric/cache inputs are disclosed
user estimates, not measurements. Report payloads are limited to 128 KB, stored
snapshots to 2 MB / 50 workloads, leads to 4 KB. Reports expire after 30 days.
Lead idempotency is keyed by a stable submission UUID and normalised-payload hash;
conflicting reuse is rejected instead of silently changing consent/contact data.

[Supabase connections/pooling](https://supabase.com/docs/guides/database/connecting-to-postgres),
[Postgres advisory locks](https://www.postgresql.org/docs/current/explicit-locking.html#ADVISORY-LOCKS).

## Email, public views and final release blockers

`003_email.sql` atomically locks a lead to claim one acknowledgement, then records
provider acceptance/failure/unknown. It does not delete leads on send errors.
Pending/not-configured are the only eligible initial states; accepted, failed,
unknown and already-sending states never automatically resend. A crash after claim
requires operational reconciliation rather than a blind retry. Resend's stable
`Idempotency-Key: tokentrim-lead/<UUID>` adds provider deduplication for 24 hours;
the permanent database state prevents accidental retries outside that window.
`004_privilege_hardening.sql` also removes possible inherited Supabase anonymous/
authenticated schema/table/function grants and tightens default privileges.

Sending is OFF unless key, verified-domain bare sender address, explicit enabled
and sender-verification flags are configured. The provider must actually verify
the sender domain; no such verification or live send occurred here. The email
contains acknowledgement/estimate caveats and an optional public URL, never raw
workloads, company, input descriptions or private lead metadata. Contact intent is
requested interest, not verified commercial eligibility. Acceptance is not delivery;
delivery webhooks and recurring notification jobs are not implemented.

Public pages/metadata use only the stored report snapshot and source dates, never
the leads table. They are read-only/noindex; missing, expired or disabled results
share the same generic state. OG images use ImageResponse with no-store headers
and a branding-only fallback. Reports are not an authentication boundary: anyone
with the public token can view the deliberately published numeric snapshot.

Outstanding before production: provision Supabase and restricted roles, apply all
four migrations, run both real Postgres tests on an isolated database, verify
production/pooler permissions and TLS, review the release gate, reconcile any old
SQLite spend, configure canonical HTTPS origin/trusted headers and separate preview
key/ledger, verify Resend sender and delivery behavior, and create/verify a Vercel
preview. No infrastructure credentials are available here. Keep affected endpoints
disabled. No production readiness or GDPR/other legal compliance is asserted.

Resend sources checked 2026-12-20:
[Send API](https://resend.com/docs/api-reference/emails/send-email),
[24-hour idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys).
