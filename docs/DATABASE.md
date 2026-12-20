# Database operations — implementation started 2026-12-20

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
