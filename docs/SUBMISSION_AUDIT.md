# Submission audit — December 21, 2026

**Not a claim of full assignment completion.** This audit uses the original
eight-page `Web Dev Assignment 2026 Credex.pdf`, located in the candidate's Downloads
and read in full on December 21, plus the repository and executed checks. The PDF
is not published in this repository. Pages 5–7 define filenames/formats; pages 2–4
define mandatory product behavior; page 7 supplies the Git-date command. Meterline
is explicitly fictional. The candidate confirmed a December 15 release and
December 21, 11:59 PM IST deadline.

## Mandatory root files

| Deliverable | Current evidence | Completion/remaining input |
| --- | --- | --- |
| [README.md](../README.md) | Overview, production/source URLs, install/run/deploy/env instructions, exactly five Decisions trade-offs, three real screenshots | Partial: required demo-video link is visibly missing |
| [ARCHITECTURE.md](../ARCHITECTURE.md) | Mermaid, manual/AI-to-report flow, stack reasons, cost/latency boundaries, 10,000-reports/day plan | Document complete; scaling estimates are assumptions, not a load test |
| [BUILD_LOG.md](../BUILD_LOG.md) | Six exact-field daily rollups compiled December 21 from dated detailed records; Git-date table | Partial: actual hours, earliest-day activity and daily-index confirmation need candidate input |
| [RETRO.md](../RETRO.md) | Five 150–400-word evidence-backed drafts | Partial: candidate review; genuine early prompt failure; personal AI-review intervention; five 1–10 self-ratings/reasons |
| [TESTS.md](../TESTS.md) | Coverage, commands and [full generated case inventory](TEST_CASES.md) | Automated case manifest includes every ordinary-run assertion and skip; production evidence is separately labelled |
| [CI workflow](../.github/workflows/ci.yml) | Install, lint, type-check, tests/build on main pushes and PRs | Backend 7114971 green; check the final documentation commit's run after push |
| [PRICING_SOURCES.md](../PRICING_SOURCES.md) | Per-model official URLs, rates, dates and feature exceptions | Existing December 17 snapshot; intake ceilings reviewed December 19. Not refreshed by this task |
| [MODEL_TIERS.md](../MODEL_TIERS.md) | Six-task tiers, source placements, explicit judgment and uncertainty | Document complete within evidence limits; empty recommendation sets remain intentional |
| [PROMPTS.md](../PROMPTS.md) | Full system/user prompt, strict output schema, interpretation/rationale | Current prompt documented; historical failed live prompt experiment not evidenced |
| [GTM.md](../GTM.md) | Persona, trigger/searches, channels, 100-user/30-day and week-one targets, fictional Meterline channel | Planning document complete; no actual traction/channel access claimed |
| [UNIT_ECONOMICS.md](../UNIT_ECONOMICS.md) | Fee/margin/lifetime, per-channel CAC, funnel sensitivity, $1M ARR math | Planning document complete; no contracts, invoices, margins or retention verified |
| [CUSTOMER_CONVERSATIONS.md](../CUSTOMER_CONVERSATIONS.md) | Three structured templates with required metadata, narrative, surprise, impact and quotation slots | **Incomplete: 0/3 evidenced real 10–15-minute conversations, 150–300 words and 3+ genuine direct quotes each** |
| [LANDING_COPY.md](../LANDING_COPY.md) | Seven-word headline, subhead under 25 words, CTA, six FAQs and labelled mock block proposal | Copy document complete; proposed mock block is not live social proof |
| [METRICS.md](../METRICS.md) | North Star, three inputs, privacy-conscious instrumentation and decision threshold | Planning document complete; event pipeline/analytics are not implemented |

Exact prose counts are emitted by `node scripts/check-documentation.mjs`; whitespace
counting includes headings/table text. Interview templates are deliberately not
padded into fictional 150–300-word stories. RETRO word counts do not turn missing
personal evidence into completed answers.

## Product and operational requirements

| Requirement | Evidence/state |
| --- | --- |
| Six-provider multi-line manual intake and persistent drafts | Implemented; versioned localStorage, inline errors and controlled state tested. One desktop example/browser calculation now observed; real browser reload/mobile/keyboard coverage remains incomplete |
| Current catalogue and provider tiers | Twenty entries across six hosts; eighteen priced. Two quote-only Groq entries and DeepSeek's two-choice exception documented. No forced third model or unsupported quality tier |
| Plain-English AI extraction, strict schema/review/fallback | Implemented and tested with mocked provider output; **paid production AI OFF**, no live extraction-quality run |
| Deterministic pricing and no double counting | M2 independent references/conservation tests. Cache/batch conditions and optional residual Meterline assumption disclosed; uncertain recommendations can yield fewer than three alternatives |
| Routing | Implemented in M2 behind a justified validated predicate. No validated classifier is represented in the form, so routing stays unavailable there |
| Results and high/low CTAs | Real dashboard/engine calculation observed. Consultation/price-update interest can persist; no automatic booked call, recurring alert or real Meterline offer claimed |
| Backend lead capture/abuse controls | Supabase enabled with restricted role, strict TLS/CA, durable action rates, bounded inputs and verified Vercel header. Email/company/consent/intent supported; optional role/spend-band fields are absent |
| Transactional report-link email | Implementation/mocks exist; **email OFF**, no verified sender or live delivery. Mandatory operational gap |
| Public URLs and dynamic social images without lead PII | Actual synthetic report persisted/reloaded with canonical/noindex metadata and encoded PNG; linked private email/company/lead ID excluded |
| Secret handling | Server-only settings; limited local/deployed asset scans found no checked secret-value matches. This is not a universal secret/leak proof |
| Mobile Lighthouse >=85 performance, >=90 accessibility/best practices | **Not run. No score claimed; outside this task** |
| Public GitHub/deployed URL and Google Form submission | URLs are in README. Candidate must submit the actual form; no submission receipt or form URL supplied |

The backend activation evidence is recorded at `7114971` and in
[DATABASE.md](DATABASE.md)/[PROJECT_STATE.md](PROJECT_STATE.md). Its
[GitHub CI run passed](https://github.com/shriza1991/tokentrim/actions/runs/50807598665).
The full standard suite has 212 passes/three default skips; the real production
rollback flow was separately executed and passed. Two destructive integration
cases remain unexecuted without a disposable database. None was pointed at production.

This task captured actual 1265 × 712 desktop home/form/results screenshots and
clicked the built-in example through M2: $14.00 current, $0.52 displayed optimised,
$161.70 annual saving, Meterline OFF. That does not establish exhaustive browser
QA, mobile rendering, console cleanliness or accessibility/performance scores.
No video or Lighthouse audit was started, and application code was not changed.

## Five-day Git evidence and six-day log limitation

The PDF's author-date check (`git log --pretty=format:"%ad" --date=short`) returns
December 17, 18, 19, 20 and 21 on main. Both recorded author/committer local dates
use +05:30. Representative hashes are in BUILD_LOG.md; the history was neither
backdated nor rewritten. Those five dates fall in the deadline-ending six-day
calendar window December 16–21 and the confirmed release-to-deadline interval.

The brief names release + six days rather than absolute day numbers. BUILD_LOG's
retrospective day index explicitly uses December 16–21 and requests confirmation;
December 15/16 activity and all actual hours are unrecorded. Absence of evidence is
not a zero-hour claim. UTC normalization collapses the early December 19 IST commits
into December 18 and yields four UTC dates; the provided author-date command yields
five. This limitation stays visible instead of manufacturing history.

## Candidate evidence still needed before an honest final submission

1. Three genuine interviews and their accurate quotes, metadata, surprise and impact.
2. Candidate-approved RETRO answers, real early prompt-failure evidence if any,
   personal AI-review intervention and five self-ratings. Do not relabel a synthetic
   regression fixture as a historical live experiment.
3. Actual build hours, missing earliest-day evidence and the intended six-day index.
   Confirm a true zero-hour day only if it actually was a day off.
4. A real demo video link; separately perform the required mobile/browser/Lighthouse
   checks. Neither was initiated here. Screenshots are complete.
5. Acknowledge disabled required AI/email behavior and missing optional lead fields;
   documentation cannot activate them or substitute for live verification.
6. Confirm the final commit's CI, then submit the real Google Form with repository
   and production URLs. No customer outreach, form submission or sales action was
   performed by this task.
