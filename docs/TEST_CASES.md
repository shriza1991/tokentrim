# Automated test case inventory

Generated from an executed Vitest JSON report on 2026-12-21 (Asia/Calcutta).
Ordinary run: **212 passed, 3 skipped, 215 total**, 20 files.

This lists every reported assertion, including parameterised cases. PASS is an
ordinary-run result, not proof of live provider or database behavior. The explicit
production rollback preflight passed separately during storage activation; its
ordinary-run skip is still shown. Never give production to TEST_DATABASE_URL.

Regenerate after executing:

```sh
npm test -- --reporter=json --outputFile=.vercel/submission-tests.json
node scripts/document-test-cases.mjs
```

Suite-level coverage and operational limitations: [TESTS.md](../TESTS.md).

## tests/backend/actions.test.tsx

[Source](../tests/backend/actions.test.tsx)

```sh
npm test -- tests/backend/actions.test.tsx
```

- **PASS** — `optional backend controls with mocked HTTP only uses strict high/low intent thresholds`
- **PASS** — `optional backend controls with mocked HTTP only explains unavailable services without collecting contact or claiming a saved URL`
- **PASS** — `optional backend controls with mocked HTTP only shows a public URL only after a validated success response`
- **PASS** — `optional backend controls with mocked HTTP only keeps email/company values on failure and requires consent before sending`

## tests/backend/db-config.test.ts

[Source](../tests/backend/db-config.test.ts)

```sh
npm test -- tests/backend/db-config.test.ts
```

- **PASS** — `server-only production pool configuration uses the explicit trusted CA, verifies TLS and rejects URL SSL overrides`
- **PASS** — `server-only production pool configuration still requires certificate verification when no custom CA is supplied`

## tests/backend/email.test.ts

[Source](../tests/backend/email.test.ts)

```sh
npm test -- tests/backend/email.test.ts
```

- **PASS** — `transactional acknowledgements (mocked provider/storage only) sends only after a durable claim, with stable idempotency and a privacy-safe report URL`
- **PASS** — `transactional acknowledgements (mocked provider/storage only) marks email not configured and never calls Resend when sender/key is unavailable`
- **PASS** — `transactional acknowledgements (mocked provider/storage only) suppresses duplicate provider sends for durable accepted status`
- **PASS** — `transactional acknowledgements (mocked provider/storage only) suppresses duplicate provider sends for durable failed status`
- **PASS** — `transactional acknowledgements (mocked provider/storage only) suppresses duplicate provider sends for durable unknown status`
- **PASS** — `transactional acknowledgements (mocked provider/storage only) suppresses duplicate provider sends for durable sending status`
- **PASS** — `transactional acknowledgements (mocked provider/storage only) records provider failure without deleting a saved lead`
- **PASS** — `transactional acknowledgements (mocked provider/storage only) retains uncertain delivery after timeout without retrying or claiming sent`
- **PASS** — `transactional acknowledgements (mocked provider/storage only) does not claim acceptance when final database status cannot be recorded`
- **PASS** — `transactional acknowledgements (mocked provider/storage only) makes no recurring price-alert promise in the acknowledgement`

## tests/backend/postgres.test.ts

[Source](../tests/backend/postgres.test.ts)

```sh
npm test -- tests/backend/postgres.test.ts
```

- **PASS** — `safe offline Postgres adapter boundary requires explicit storage configuration after verification and keeps paid AI separately gated`
- **PASS** — `safe offline Postgres adapter boundary parameterises reservations and rejects unreadable admission responses`
- **PASS** — `safe offline Postgres adapter boundary does not reconcile unknown/out-of-range usage and propagates database outages`
- **SKIP** — `REAL Postgres transaction verification (isolated database required) atomically admits at most $5 across independent simultaneous connections`
- **SKIP** — `REAL Postgres transaction verification (isolated database required) persists/reloads reports, separates private leads and claims an acknowledgement once`

## tests/backend/production-flows.test.ts

[Source](../tests/backend/production-flows.test.ts)

```sh
npm test -- tests/backend/production-flows.test.ts
```

- **SKIP** — `REAL restricted production flow preflight (rollback-only) round-trips a private-free report and idempotent synthetic lead, then rolls back`

## tests/backend/production-smoke.test.ts

[Source](../tests/backend/production-smoke.test.ts)

```sh
npm test -- tests/backend/production-smoke.test.ts
```

- **PASS** — `production rollback smoke orchestration (mocked, not live SQL verification) checks permissions, independent lock contention, cap/rate bounds and rollback without committing`
- **PASS** — `production rollback smoke orchestration (mocked, not live SQL verification) rolls back both connections on a catalog/privilege failure before admission`
- **PASS** — `production rollback smoke orchestration (mocked, not live SQL verification) rejects administrator/wrong login before attempting budget writes`
- **PASS** — `production rollback smoke orchestration (mocked, not live SQL verification) fails closed if budget has no headroom and still rolls back`
- **PASS** — `production rollback smoke orchestration (mocked, not live SQL verification) does not accept successful concurrent admission as shared-lock verification`
- **PASS** — `production rollback smoke orchestration (mocked, not live SQL verification) rejects unexpected direct lead-table access without reading private rows`
- **PASS** — `production rollback smoke orchestration (mocked, not live SQL verification) does not report success if final rollback cleanup fails`

## tests/backend/public-report.test.tsx

[Source](../tests/backend/public-report.test.tsx)

```sh
npm test -- tests/backend/public-report.test.tsx
```

- **PASS** — `public snapshot presentation without private lead access builds canonical noindex OG/Twitter metadata without contact fields`
- **PASS** — `public snapshot presentation without private lead access gates public reads when infrastructure is unverified and provides generic missing metadata`
- **PASS** — `public snapshot presentation without private lead access reuses M6 read-only presentation with stored source/date and no edit/lead/share controls`
- **PASS** — `public snapshot presentation without private lead access renders an actual PNG fallback without invented financial numbers or lead lookup`
- **PASS** — `public snapshot presentation without private lead access renders an actual populated PNG from a validated M2 snapshot using a mocked store`

## tests/backend/readiness.test.ts

[Source](../tests/backend/readiness.test.ts)

```sh
npm test -- tests/backend/readiness.test.ts
```

- **PASS** — `token-protected deployment readiness probe is absent without configuration or valid authorisation`
- **PASS** — `token-protected deployment readiness probe rejects malformed UTF-8-length credentials without throwing or touching SQL`
- **PASS** — `token-protected deployment readiness probe checks the real restricted connection and reveals only keyed fingerprints, never IPs or secrets`
- **PASS** — `token-protected deployment readiness probe fails closed for elevated login or connection outage without raw errors`

## tests/backend/reports-leads.test.ts

[Source](../tests/backend/reports-leads.test.ts)

```sh
npm test -- tests/backend/reports-leads.test.ts
```

- **PASS** — `offline report/lead service contracts (not real database verification) recomputes all dollars through M2 instead of accepting supplied results`
- **PASS** — `offline report/lead service contracts (not real database verification) excludes client IDs, AI descriptions, confirmations and lead PII by construction`
- **PASS** — `offline report/lead service contracts (not real database verification) uses parameterised persistence and distinct public identifiers`
- **PASS** — `offline report/lead service contracts (not real database verification) does not claim a report saved on writer failure or denied rate admission`
- **PASS** — `offline report/lead service contracts (not real database verification) returns identical missing results for absent, corrupt and expired report snapshots`
- **PASS** — `offline report/lead service contracts (not real database verification) loads an intact stored snapshot without recomputing with newer prices`
- **PASS** — `offline report/lead service contracts (not real database verification) rejects invalid lead fields and missing consent`
- **PASS** — `offline report/lead service contracts (not real database verification) rejects invalid lead fields and missing consent`
- **PASS** — `offline report/lead service contracts (not real database verification) rejects invalid lead fields and missing consent`
- **PASS** — `offline report/lead service contracts (not real database verification) writes private leads separately and reports idempotency conflicts`
- **PASS** — `offline report/lead service contracts (not real database verification) keeps report and lead mutation endpoints disabled without verified infrastructure`
- **PASS** — `offline report/lead service contracts (not real database verification) denies lead admission with the lead-specific shared action before private persistence`

## tests/cost-engine/engine.test.ts

[Source](../tests/cost-engine/engine.test.ts)

```sh
npm test -- tests/cost-engine/engine.test.ts
```

- **PASS** — `baseline, quality and aggregate costs calculates exact input/output dollars without premature rounding`
- **PASS** — `baseline, quality and aggregate costs aggregates multiple lines and weights percentages by dollars`
- **PASS** — `baseline, quality and aggregate costs selects the cheapest eligible full replacement and comparable top three`
- **PASS** — `baseline, quality and aggregate costs keeps frontier restriction independent of price/category`
- **PASS** — `baseline, quality and aggregate costs preserves current spend when no confident alternatives exist`
- **PASS** — `baseline, quality and aggregate costs uses newly sourced basic summaries conservatively and preserves good-enough uncertainty`
- **PASS** — `baseline, quality and aggregate costs retains an already-efficient original rather than selecting a worse model`
- **PASS** — `baseline, quality and aggregate costs supports empty/zero workloads with finite zero percentages`
- **PASS** — `cache billing and assumptions does not infer cache hits from repeated share alone`
- **PASS** — `cache billing and assumptions enforces minimums on the repeated prefix, not the full prompt`
- **PASS** — `cache billing and assumptions charges cache misses/writes and reads separately with exact expected dollars`
- **PASS** — `cache billing and assumptions enforces cold starts even with a supplied 100% hit assumption`
- **PASS** — `cache billing and assumptions enforces retention, mechanism and write TTL eligibility`
- **PASS** — `cache billing and assumptions does not apply loss-making cache writes when hits are too low`
- **PASS** — `cache billing and assumptions accounts for OpenAI writes, rather than stacking a discount on all input`
- **PASS** — `cache billing and assumptions requires measured prefix confirmation for Groq and never guesses DeepSeek write billing`
- **PASS** — `cache billing and assumptions keeps mandatory Gemini trailing tokens uncached and respects snapshot expiry`
- **PASS** — `cache billing and assumptions does not invent a Flash-Lite explicit cache write tariff`
- **PASS** — `cache billing and assumptions supports separate explicit creation/storage charges for a fully specified fixture policy`
- **PASS** — `batching, routing and sequential savings applies batch rates to only the eligible fraction`
- **PASS** — `batching, routing and sequential savings re-prices cache/batch stacking using Anthropic batch cache rates`
- **PASS** — `batching, routing and sequential savings ranks final scenarios even when a higher base model cost is offset by verified caching`
- **PASS** — `batching, routing and sequential savings handles Groq non-stackable batching by replacing cache on just the batch fraction`
- **PASS** — `batching, routing and sequential savings evaluates 70/30 routing against full replacement, never after it`
- **PASS** — `batching, routing and sequential savings supports configurable routing while requiring a defensible task/classifier/quality`
- **PASS** — `batching, routing and sequential savings has an independent request-by-request reference calculation and telescoping savings`
- **PASS** — `batching, routing and sequential savings applies the 20% assignment discount to residual cost, independently of optimisation`
- **PASS** — `batching, routing and sequential savings retains cache-only when partitioning/warm-up makes batch more expensive`
- **PASS** — `batching, routing and sequential savings conserves traffic and nonnegative increments across a deterministic scenario grid`
- **PASS** — `batching, routing and sequential savings is reproducible and does not mutate frozen inputs/options`
- **PASS** — `validation, precision and provider-specific feasibility rejects invalid counts: -1`
- **PASS** — `validation, precision and provider-specific feasibility rejects invalid counts: NaN`
- **PASS** — `validation, precision and provider-specific feasibility rejects invalid counts: Infinity`
- **PASS** — `validation, precision and provider-specific feasibility rejects invalid counts: 0.5`
- **PASS** — `validation, precision and provider-specific feasibility rejects invalid counts: 9007199254740992`
- **PASS** — `validation, precision and provider-specific feasibility rejects unknown/unpriced models with structured line errors`
- **PASS** — `validation, precision and provider-specific feasibility rejects malformed shapes, enums, percentages and duplicate IDs`
- **PASS** — `validation, precision and provider-specific feasibility rejects unsafe monthly token products and unsafe primitive arithmetic`
- **PASS** — `validation, precision and provider-specific feasibility handles DeepSeek periods explicitly, preserving spend without recommendation confidence`
- **PASS** — `validation, precision and provider-specific feasibility enforces input+output combined context and model output caps`
- **PASS** — `validation, precision and provider-specific feasibility rejects OpenAI unverified long-context bands and uses Haiku prompt-length rates`
- **PASS** — `validation, precision and provider-specific feasibility excludes context-infeasible replacements while keeping a feasible baseline`
- **PASS** — `validation, precision and provider-specific feasibility rejects invalid option timing, cache keys, dates, storage and routing fractions`
- **PASS** — `validation, precision and provider-specific feasibility does not silently omit invalid lines from aggregate spend`

## tests/intake/ai-intake.test.tsx

[Source](../tests/intake/ai-intake.test.tsx)

```sh
npm test -- tests/intake/ai-intake.test.tsx
```

- **PASS** — `AI intake in the existing manual form stages suggestions, highlights inference and requires review before calculation`
- **PASS** — `AI intake in the existing manual form does not overwrite an existing draft when replacement confirmation is declined`
- **PASS** — `AI intake in the existing manual form preserves description/manual rows after API failure and still calculates with AI disabled`
- **PASS** — `AI intake in the existing manual form protects an incomplete restored draft containing only a provider choice`
- **PASS** — `AI intake in the existing manual form restores inference metadata but requires fresh confirmation after reload`
- **PASS** — `AI intake in the existing manual form offers an example without changing manual rows and handles invalid server output`

## tests/intake/budget.test.ts

[Source](../tests/intake/budget.test.ts)

```sh
npm test -- tests/intake/budget.test.ts
```

- **PASS** — `actual durable atomic SQLite budget strategy reserves exact full-context ceiling, including output/cache/long-context/regional overhead`
- **PASS** — `actual durable atomic SQLite budget strategy enforces a durable three-per-hour IP rate limit across separate connections`
- **PASS** — `actual durable atomic SQLite budget strategy retains uncertain reservations after restart and across day rollover`
- **PASS** — `actual durable atomic SQLite budget strategy reconciles known usage conservatively and never refunds twice`
- **PASS** — `actual durable atomic SQLite budget strategy fails closed on missing, corrupt or uninitialised stores and refuses reinitialisation`
- **PASS** — `actual durable atomic SQLite budget strategy keeps reconciled spend charged for a rolling day and leaves invalid usage fully reserved`
- **PASS** — `actual durable atomic SQLite budget strategy serialises simultaneous reservations from six real OS processes without exceeding $5`

## tests/intake/draft.test.tsx

[Source](../tests/intake/draft.test.tsx)

```sh
npm test -- tests/intake/draft.test.tsx
```

- **PASS** — `persistent workload intake round-trips multiple drafts including incomplete and invalid edits without silently zeroing them`
- **PASS** — `persistent workload intake rejects malformed storage and duplicate IDs safely`
- **PASS** — `persistent workload intake passes multiple controlled rows to the real engine with Meterline disabled`
- **PASS** — `persistent workload intake keeps unavailable models, blanks and DeepSeek period failures as structured validation errors`
- **PASS** — `persistent workload intake renders labelled fields, row actions, storage notice and discount policy`

## tests/intake/extract-route.test.ts

[Source](../tests/intake/extract-route.test.ts)

```sh
npm test -- tests/intake/extract-route.test.ts
```

- **PASS** — `fail-closed paid endpoint boundary does not call the provider without explicit enablement and credentials`
- **PASS** — `fail-closed paid endpoint boundary rejects serverless deployment, missing trusted IP and spoofed IP lists`
- **PASS** — `fail-closed paid endpoint boundary fails closed when persistent store is unavailable, without logging the description`
- **PASS** — `fail-closed paid endpoint boundary rejects oversized request bytes before opening a store or calling the provider`
- **PASS** — `fail-closed paid endpoint boundary fails closed after the verified pricing window expires`
- **PASS** — `fail-closed paid endpoint boundary keeps paid serverless AI disabled even after shared storage is configured`
- **PASS** — `fail-closed paid endpoint boundary rejects cross-origin mutations before reserving or calling the provider`
- **PASS** — `fail-closed paid endpoint boundary reserves durably before the provider request and reconciles completed usage through POST`

## tests/intake/extract-service.test.ts

[Source](../tests/intake/extract-service.test.ts)

```sh
npm test -- tests/intake/extract-service.test.ts
```

- **PASS** — `bounded AI extraction and deterministic review boundary extracts a valid single workload with one structured-output call and reconciles usage`
- **PASS** — `bounded AI extraction and deterministic review boundary normalises multiple workloads with unique identities and no inferred cache hits`
- **PASS** — `bounded AI extraction and deterministic review boundary labels inferred fields and downgrades unsupported explicit evidence`
- **PASS** — `bounded AI extraction and deterministic review boundary keeps ambiguous families and unknown models blank rather than substituting`
- **PASS** — `bounded AI extraction and deterministic review boundary preserves missing values as blanks, including provider/task/quality rather than manual defaults`
- **PASS** — `bounded AI extraction and deterministic review boundary requires review before real engine calculation, clears it on edits and on draft reload`
- **PASS** — `bounded AI extraction and deterministic review boundary rejects invalid JSON without releasing unknown usage`
- **PASS** — `bounded AI extraction and deterministic review boundary rejects wrong schema, extra instructions/properties and oversized extracted row arrays`
- **PASS** — `bounded AI extraction and deterministic review boundary handles missing/empty/refused/incomplete output without partial rows or unsafe refunds`
- **PASS** — `bounded AI extraction and deterministic review boundary times out once and keeps its maximum reservation`
- **PASS** — `bounded AI extraction and deterministic review boundary handles provider failures and provider rate limits without retries`
- **PASS** — `bounded AI extraction and deterministic review boundary rejects rate-limit before any provider call`
- **PASS** — `bounded AI extraction and deterministic review boundary rejects budget-exhausted before any provider call`
- **PASS** — `bounded AI extraction and deterministic review boundary fails closed on budget-store failure or invalid description and keeps useful manual fallback`

## tests/intake/validation.test.ts

[Source](../tests/intake/validation.test.ts)

```sh
npm test -- tests/intake/validation.test.ts
```

- **PASS** — `M4 validation and cache adapter maps invalid whole counts without replacing the original text: `
- **PASS** — `M4 validation and cache adapter maps invalid whole counts without replacing the original text: -1`
- **PASS** — `M4 validation and cache adapter maps invalid whole counts without replacing the original text: Infinity`
- **PASS** — `M4 validation and cache adapter maps invalid whole counts without replacing the original text: NaN`
- **PASS** — `M4 validation and cache adapter maps invalid whole counts without replacing the original text: 0.5`
- **PASS** — `M4 validation and cache adapter maps unknown/restricted models and context limits to actionable controls`
- **PASS** — `M4 validation and cache adapter preserves other rows on edits/removal and resets an incompatible provider/model/cache`
- **PASS** — `M4 validation and cache adapter migrates v1 and persists unfinished v2 cache inputs without assuming confirmation`
- **PASS** — `M4 validation and cache adapter does not infer hits or enable optional calculations from unconfirmed inputs`
- **PASS** — `M4 validation and cache adapter validates confirmed cache inputs against the selected provider policy`
- **PASS** — `M4 validation and cache adapter requires explicit Groq prefix eligibility and synchronizes model-wide estimates`
- **PASS** — `M4 validation and cache adapter blocks conflicting saved model-wide confirmations instead of choosing one silently`

## tests/intake/workload-form.test.tsx

[Source](../tests/intake/workload-form.test.tsx)

```sh
npm test -- tests/intake/workload-form.test.tsx
```

- **PASS** — `accessible controlled workload form loads a labelled example and calculates consistent real engine totals`
- **PASS** — `accessible controlled workload form preserves bad numeric text, links its inline error and focuses the field: `
- **PASS** — `accessible controlled workload form preserves bad numeric text, links its inline error and focuses the field: -1`
- **PASS** — `accessible controlled workload form preserves bad numeric text, links its inline error and focuses the field: Infinity`
- **PASS** — `accessible controlled workload form adds/removes rows without losing existing values, and keeps errors tied to stable IDs`
- **PASS** — `accessible controlled workload form restores incomplete edits after remount without writing initial defaults over them`
- **PASS** — `accessible controlled workload form keeps corrupt storage intact until editing and stays usable when storage is unavailable`
- **PASS** — `accessible controlled workload form reports quota failures and preserves current values/results instead of crashing`
- **PASS** — `accessible controlled workload form clears results on edits and resets incompatible models when provider changes`
- **PASS** — `accessible controlled workload form requires confirmation before reset/example replacement and keeps confirmed clearing persistent`
- **PASS** — `accessible controlled workload form enforces the maximum row count with an explained disabled action`
- **PASS** — `accessible controlled workload form opens advanced errors, requires valid confirmed estimates, and invalidates results after assumption edits`
- **PASS** — `accessible controlled workload form explains unsupported caching and conservative routing without fake opt-ins`
- **PASS** — `accessible controlled workload form retains an already-efficient workload with zero savings and no hypothetical discount`

## tests/landing/landing.test.tsx

[Source](../tests/landing/landing.test.tsx)

```sh
npm test -- tests/landing/landing.test.tsx
```

- **PASS** — `landing page and deterministic demonstration server-renders the requested headline with exactly one h1 and a main landmark`
- **PASS** — `landing page and deterministic demonstration uses valid CTA routes and functional section destinations`
- **PASS** — `landing page and deterministic demonstration labels illustrative data and the unfinished workload intake honestly`
- **PASS** — `landing page and deterministic demonstration gets default display figures from the public engine and an independent scaled fixture`
- **PASS** — `landing page and deterministic demonstration recomputes genuine sample control changes and separates the assignment discount`
- **PASS** — `landing page and deterministic demonstration retains zero independent savings for the uncertain RAG sample`
- **PASS** — `landing page and deterministic demonstration provides labelled native controls, navigation landmarks and at least five native FAQ disclosures`
- **PASS** — `landing page and deterministic demonstration provides the intake form and clearly qualifies backend availability`
- **PASS** — `landing page and deterministic demonstration renders official source links and a methodology that preserves uncertainty`

## tests/pricing/catalog.test.ts

[Source](../tests/pricing/catalog.test.ts)

```sh
npm test -- tests/pricing/catalog.test.ts
```

- **PASS** — `catalogue integrity covers six providers and at least eighteen models`
- **PASS** — `catalogue integrity has unique composite identifiers and distinguishes hosting from creation`
- **PASS** — `catalogue integrity lists production availability separately from price availability`
- **PASS** — `catalogue integrity rejects invalid prices: -1`
- **PASS** — `catalogue integrity rejects invalid prices: Infinity`
- **PASS** — `catalogue integrity rejects invalid prices: NaN`
- **PASS** — `catalogue integrity rejects invalid cache prices, dates, sources, identifiers, duplicate and overlapping bands`
- **PASS** — `catalogue integrity requires valid source dates/HTTPS URLs for every model and policy`
- **PASS** — `provider-specific verified prices keeps enterprise quote prices explicitly unavailable`
- **PASS** — `provider-specific verified prices enforces Haiku threshold on the entire request, including cached input`
- **PASS** — `provider-specific verified prices preserves TTL-dependent write rates and batch stacking for Anthropic`
- **PASS** — `provider-specific verified prices keeps OpenAI cache writes separate from reads and blocks conflicting long-context prices`
- **PASS** — `provider-specific verified prices does not stack Groq batch with caching`
- **PASS** — `provider-specific verified prices encodes Gemini storage, batch rates and published expiration`
- **PASS** — `provider-specific verified prices requires explicit DeepSeek peak/off-peak and does not guess batch rates`
- **PASS** — `provider-specific verified prices exposes incomplete Mistral caching without preventing ordinary pricing`
- **PASS** — `provider-specific verified prices fails closed for invalid/out-of-context input: -1`
- **PASS** — `provider-specific verified prices fails closed for invalid/out-of-context input: NaN`
- **PASS** — `provider-specific verified prices fails closed for invalid/out-of-context input: Infinity`
- **PASS** — `provider-specific verified prices fails closed for invalid/out-of-context input: 1.5`
- **PASS** — `provider-specific verified prices fails closed for invalid/out-of-context input: 9007199254740991`
- **PASS** — `provider-specific verified prices rejects pre-verification and malformed dates`
- **PASS** — `task quality eligibility has a placement for every supported task`
- **PASS** — `task quality eligibility requires benchmark evidence for frontier and excludes uncertain models`
- **PASS** — `task quality eligibility does not promote cheap/compact models to unsupported tasks`
- **PASS** — `task quality eligibility uses a monotone quality floor and never ranks candidates by price`
- **PASS** — `task quality eligibility rejects fabricated frontier metadata and excludes unpriced or restricted candidates`

## tests/results/dashboard.test.tsx

[Source](../tests/results/dashboard.test.tsx)

```sh
npm test -- tests/results/dashboard.test.tsx
```

- **PASS** — `transparent engine-backed results renders exact independently expected current, optimised, monthly/annual savings and percentage`
- **PASS** — `transparent engine-backed results renders multiple workload identities, inputs and per-line engine recommendations`
- **PASS** — `transparent engine-backed results renders exactly the top three alternatives returned by M2 with tier and comparable costs`
- **PASS** — `transparent engine-backed results explains zero alternatives and retains eligible processing-only savings`
- **PASS** — `transparent engine-backed results shows actual negative model-stage contributions as a cost increase on the left`
- **PASS** — `transparent engine-backed results charts only incremental contributions without double-counting (Meterline false)`
- **PASS** — `transparent engine-backed results charts only incremental contributions without double-counting (Meterline true)`
- **PASS** — `transparent engine-backed results reruns the existing intake adapter for the Meterline toggle and preserves control focus`
- **PASS** — `transparent engine-backed results shows the high-potential CTA only above $1,000/month and makes no commercial promise`
- **PASS** — `transparent engine-backed results does not show the high-potential CTA at exactly $1,000/month`
- **PASS** — `transparent engine-backed results keeps low savings honest and describes notifications without collecting interest`
- **PASS** — `transparent engine-backed results renders a meaningful zero-spend result with finite zero percentages and no high CTA`
- **PASS** — `transparent engine-backed results preserves positive sub-cent values in summary and formats extremely tiny values explicitly`
- **PASS** — `transparent engine-backed results links official pricing/task evidence with snapshot, exclusions and comparable-token caveats`
- **PASS** — `transparent engine-backed results focuses the result heading after calculation, supports editing and clears stale results`
- **PASS** — `transparent engine-backed results renders reviewed AI-imported workloads through the same dashboard`
- **PASS** — `transparent engine-backed results returns focus to results when the unchanged form is submitted again`
- **PASS** — `transparent engine-backed results recalculates accessibly without calling AI or losing entered values`
- **PASS** — `transparent engine-backed results renders an all-zero lever chart without false bars`
