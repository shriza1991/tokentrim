# AI intake operations

## Current Vercel state — 2026-12-21

Report/lead storage is enabled following real restricted-role, TLS/pooler, rollback
flow and ingress checks. This does not authorise paid AI: the separate checked-in
`PAID_AI_BACKEND_VERIFIED=false` blocks Postgres inference even if storage and the
INTAKE_ENABLED flag are enabled accidentally. Production INTAKE_ENABLED is false,
and no provider key was configured. Vercel cannot use the single-host SQLite mode.
No paid calls occurred. Full spending-cap/settlement/expiry verification, dedicated
key/account review and current pricing ceilings remain prerequisites for AI.
Historical migration status below describes the earlier implementation stage.

## Postgres migration increment — 2026-12-20

An asynchronous Postgres ledger adapter and SQL migration are implemented but not
verified against a real database. `INTAKE_DEPLOYMENT_MODE=postgres` is explicitly
gated by `SHARED_BACKEND_VERIFIED=false` and `BACKEND_ENABLED`; it cannot make paid
calls, including on Vercel, until reviewed real-database verification permits it.
No in-memory or serverless-local SQLite fallback exists. The `single-host` adapter
below remains supported and tested. All AI mutation requests now require canonical
`APP_ORIGIN` and a matching browser Origin, in addition to the trusted IP header.
See [DATABASE.md](DATABASE.md) for role isolation, pooling and budget-state migration.

No SQLite spending is automatically reset or forgiven when switching backends.
Provider/token safeguards and the December 26 price-expiry guard are unchanged.
The async ledger interface supports both adapters. Pure budget policy is separated
from Node SQLite so the Postgres branch need not load/open a local SQLite database.
The route allows a 30-second platform window for bounded database/body work while
retaining the 12-second provider timeout. No Postgres concurrency success is claimed:
the real transaction tests were skipped, so serverless paid AI remains disabled.

Implemented 2026-12-19. No live paid call was made during implementation.

## Supported deployment

One Node.js 22.20+ host with every worker pointing at the **same persistent local
SQLite file**, behind an ingress that overwrites a configured single-client-IP
header and blocks direct public access to Node. SQLite write locks coordinate
processes on that host. No NFS, ephemeral filesystem, separate per-instance copies,
Vercel, Lambda or multi-host replicas. Those deployments require a different shared
transactional backend before enabling AI. `INTAKE_DEPLOYMENT_MODE=single-host` is
an operator attestation, not automatic proof of storage topology. `node:sqlite`
is experimental in Node 22; verified here on Node 22.20.0 / SQLite 3.50.4. Rollback
journaling is used, not WAL. Manual intake needs none of this configuration.

## Configuration and initialisation

`.env.example` contains names only. Keep values in server environment configuration
or ignored `.env.local`. Never use a `NEXT_PUBLIC_` key.

| Variable | Requirement |
| --- | --- |
| `OPENAI_API_KEY` | Dedicated ordinary global Standard text key used only by this intake service. No custom/private-inference or special account billing. |
| `INTAKE_ENABLED` | Exactly `true` opts in; otherwise paid calls are disabled. |
| `INTAKE_DEPLOYMENT_MODE` | Exactly `single-host`, only for the supported topology. |
| `INTAKE_BUDGET_PATH` | Absolute preinitialised persistent local file outside public assets/repository. Same file for every worker. |
| `INTAKE_IP_HEADER` | Canonical IP header YOUR trusted ingress strips and overwrites. Not a client-controlled forwarded header; comma-separated lists are rejected. |
| `INTAKE_IP_HASH_SECRET` | Stable secret of at least 32 characters, shared by workers. Do not rotate to reset rate limits. |

Provision a private directory with host-user-only permissions/ACLs first. Set
`INTAKE_BUDGET_PATH`, then run `node scripts/init-intake-budget.mjs`. This exclusively
creates a file, refuses existing paths and makes no API call. Configure remaining
variables and start Next.js. Missing configuration/file/schema, invalid IP, busy/
unavailable storage, detected serverless environments or expired pricing fail closed.

Never delete, replace, independently copy or reset the ledger while the key is usable.
Back up consistently with writers stopped; disable/reconcile the key before restoring
an older backup that could forget spend. Protect the host clock and storage permissions.
The ledger stores reservation IDs, HMAC IPs, amounts and timestamps, never descriptions,
prompts, responses or API keys. Settled records older than 24 hours may be pruned during
maintenance; **never automatically prune pending reservations**. No cleanup is scheduled.

## Spending invariant

`BEGIN IMMEDIATE` obtains the write lock before reading budget/rate state. Insertion
and commit happen before the provider call. Six independent Node processes test the
actual strategy against one file. It is not an unlocked check-then-update counter.

All unresolved maximum reservations plus reconciled usage ceilings completed during
the last 24 hours remain at most **5,000,000 micro-USD**. This rolling window is stricter
than midnight resets. Unresolved requests never age out, including after crashes and
ambiguous cancellation. Transactions use `synchronous=FULL`; lock/disk failures reject.

Every call reserves **$0.295509**, rounded upward, budgeting the entire published
**1,050,000-token context** plus **8,192 output tokens**, despite the 3,000-character
description limit. This avoids approximating hidden/system/schema token overhead.
Truncation is disabled; the provider rejects over-context requests. These ceilings
are the model contract, not AI-inferred usage or an approximate local tokenizer.

Input ceiling: $0.275/M = long-context $0.20 × 1.25 for the explicitly selected
30-minute cache write × 1.10 regional headroom. Output ceiling: $0.825/M = long-context
$0.75 × 1.10. Cache writes are total rates, not surcharges. No tools, Fast/Ultrafast,
background execution, images, audio or retries. Service tier is `default`; reasoning
is `none`. Billed output/reasoning is within the output ceiling. Dedicated ordinary
global billing excludes additional custom fees.

Completed responses with valid bounded usage replace the reservation once with a
conservative usage ceiling at those same rates, not an invented exact invoice. Cache
hits are not needed for cap safety. Unknown, partial or out-of-range usage and failed
reconciliation retain the entire reservation. A crash before sending may waste an
allowance; manual release requires verified provider usage. Sixteen unresolved maximum
calls fit; later calls are denied regardless of IP.

Rates checked **2026-12-19**. AI disables after **2026-12-26 UTC** until code/source
review updates verified rates, bounds, tests and this window. This deliberately short
guard covers only this dedicated service/key, not other consumers, taxes or arbitrary
commercial fees. Configure available provider-side hard spend controls too; alerts
alone do not replace atomic enforcement.

## Other limits and fallback

- Three admitted attempts per HMAC IP in a rolling hour, durably shared by workers.
- 16,000 HTTP body bytes, 3,000 description characters, eight extracted workloads.
- Five-second body-read deadline, 12-second provider deadline, 15-second client wait.
- One provider request, without automatic retries even after timeouts or rate limits.
- Strict JSON Schema plus independent Zod validation; invalid/empty/refused/incomplete
  output and API failures return useful manual fallback copy.
- No descriptions or raw exceptions logged. Disable infrastructure body capture too.
  `store:false` does not establish zero provider retention; consult OpenAI data controls.

Suggestions stage before import; existing drafts require replacement confirmation.
Exact catalogue names/IDs must actually appear in the description; families stay blank.
Missing hosts/tasks/quality/numbers stay blank. Every AI-read field still needs review.
Edits, cache changes, add/remove and reload revoke confirmation. AI never supplies
cache hits or validates a router. Description text stays in component memory; v3
drafts retain provenance but do not restore an authoritative review decision. Manual
calculation works when credentials, provider or budget store are unavailable.

## Sources verified 2026-12-19

- [Model contract](https://developers.openai.com/api/docs/models/gpt-6-luna)
- [Standard/long-context pricing](https://developers.openai.com/api/docs/pricing)
- [Cache lifetime and total write billing](https://developers.openai.com/api/docs/guides/prompt-caching)
- [Structured outputs and failure handling](https://developers.openai.com/api/docs/guides/structured-outputs)
- [Responses ceilings and truncation](https://developers.openai.com/api/reference/resources/responses/methods/create)
- [SQLite write-lock semantics](https://www.sqlite.org/lang_transaction.html)
- [Node 22 SQLite API](https://nodejs.org/docs/latest-v22.x/api/sqlite.html)
