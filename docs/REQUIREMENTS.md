# Credex Round 1 — condensed requirements

Source: **Web Dev Assignment 2026 Credex.pdf**, 8 pages. This is an implementation checklist, not a substitute for the full brief.

## Original-brief verification — December 21, 2026

The original eight-page PDF was located outside the checkout and read in full on
December 21. It is not committed here. Its pages 5–7 confirm the exact root filenames,
five 150–400-word RETRO responses, 300–700-word GTM/UNIT_ECONOMICS, 200–500-word
METRICS, three 150–300-word real interviews, three screenshots, video link and daily
build-log fields. Meterline is explicitly fictional. Page 4 requests optional role
and spend-band fields in addition to company; those two fields are not implemented.
Paid AI and transactional email remain disabled, so code presence is not a claim
that all six mandatory MVP features operate end to end.

User-confirmed release/deadline: December 15 / December 21, 2026, 11:59 PM IST.
The PDF itself gives a relative release-plus-six-days rule. See BUILD_LOG.md for
the disclosed daily-index convention and author-date versus UTC Git counts.
Current per-deliverable evidence and missing manual inputs are in
[SUBMISSION_AUDIT.md](SUBMISSION_AUDIT.md). Historical milestone scope below is
retained; M1-only scope boundaries are not the scope of the final submission.

## Product

Free, publicly accessible LLM Cost Optimizer for engineers/founders, presented as a Meterline lead-generation product. No login. Ask for email only after results are shown.

## Six mandatory MVP areas

1. **Workload input:** multiple workload lines; each collects provider/model, requests per month, average input/output tokens, task (chat, classification/extraction, summarisation, code generation, RAG/Q&A, agentic/multi-step), quality requirement (must stay frontier/good enough/cheapest that works), repeated input-prefix share, and share eligible for up-to-24h batch. Persist form across reloads. Support current flagship, mid-tier and small models across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and an open-weight model on a hosted provider.
2. **Plain-English intake:** server-side LLM converts text to structured workload lines. Validate JSON with an in-code schema, identify inferred fields, and require user review/edit before calculation. On timeout, invalid data or failure, offer functional manual intake. Store full prompts and schema in `PROMPTS.md`.
3. **Deterministic cost engine:** per-line current cost from official published token prices; task-specific quality-filtered model options; real caching and batch rates/eligibility; explicit justified easy-request routing split; Meterline 20% committed-capacity discount. Apply levers sequentially without double-counting, and model incompatible alternatives honestly. Maintain official dated links in `PRICING_SOURCES.md` and evidence-backed tiers in `MODEL_TIERS.md`.
4. **Results:** current monthly cost, optimised monthly cost, annual savings, per-line changes/reasons, top 3 alternative models with quality/trade-off, lever contribution chart. Over $1000/mo savings: prominent Meterline CTA. Under $50/mo or already-efficient: honestly say so and offer price-drop signup.
5. **Leads/security:** capture email plus optional company/role/monthly LLM spend band in real backend; send transactional report link; per-IP limits on lead and LLM endpoints, maximum input length, hard $5/day maximum LLM-key spend, documented cap behavior.
6. **Sharing:** unique public URL per report; omit email/company from public payload; expose models, usage and savings; dynamic OG image showing savings and X/Twitter card tags.

## Quality and constraints

- React/Next.js/Vue/Svelte/Solid/vanilla allowed; TypeScript preferred. No website builders or prebuilt dashboard templates.
- Mobile Lighthouse: performance >=85; accessibility >=90; best practices >=90.
- Secrets never in client/repo; server-side LLM API only.
- Cost calculation and recommendations must not depend on LLM output generation.

## Required submission

One Google Form response with public GitHub URL and deployed URL. At repository root:
- `README.md`: concise product overview, 3+ screenshots, demo video link, quick start/deployment/env vars, five trade-offs, deployed URL.
- `ARCHITECTURE.md`: Mermaid/ASCII diagram, intake-to-report data flow, stack reasoning, bounded LLM cost/latency, scaling to 10k reports/day.
- `BUILD_LOG.md`: one genuine entry per each of six days, exact format from PDF.
- `RETRO.md`: five 150–400-word answers covering bug investigation, reversed decision, prompt evolution, AI coding assistance incl. caught error, self-ratings.
- `TESTS.md`: at least eight automated tests; >=5 cost-engine tests (one double-counting) and >=2 LLM validation tests.
- `.github/workflows/ci.yml`: lint, type-check, tests on every push to main; latest commit green.
- `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`: dated official pricing; sourced quality tiers; complete prompts and schema.
- `GTM.md` (300–700 words): precise persona, trigger, channels, first 100 users/30 days, unique Meterline distribution, week-one numbers.
- `UNIT_ECONOMICS.md` (300–700 words): customer value, channel CAC, conversion funnel, $1M ARR in 18 months with calculations.
- `CUSTOMER_CONVERSATIONS.md`: **three real** 10–15-minute interviews, 150–300 words each, required metadata, >=3 direct quotes each and product impact. Fabrication means rejection.
- `LANDING_COPY.md`: hero <=10 words, subhead <=25, CTA, clearly marked mock social proof, five FAQs including storage and accuracy.
- `METRICS.md` (200–500 words): North Star, three leading metrics, instrumentation, pivot threshold.

## Process

- Six-day assignment; deadline is release date + six days, 11:59 PM IST. Actual release date must be confirmed, not assumed.
- Commits across >=5 distinct calendar days within six-day window; meaningful conventional commits preferred.
- Record truthful six-day progress, including zero-hour days. Never backdate.
- AI coding tools allowed, with honest disclosure.
- Bonus only after MVP: spot-check, CSV import, alerts, embed, launch post.
- Evaluation: entrepreneurial 25; engineering 15; thinking 15; programming 15; AI judgment 10; engine 10; discipline 10.

## M1 implementation scope

The following acceptance criteria came from the explicit M1 implementation request.
They supplement the assignment checklist above. The original PDF is not in this checkout.

## M1 acceptance criteria

- Strict TypeScript catalogue with at least 18 real API model entries across
  OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek and one hosted open-weight
  provider (Groq selected). Distinguish creator from host and document exceptions.
- Official pricing URLs and verification dates for every entry; explicit
  unavailable states instead of guessed rates. Represent input/output, cache,
  batch, prompt-length and other relevant eligibility conditions.
- Six task types and three quality requirements with deterministic eligibility,
  cited evidence, engineering judgments identified and uncertain placements excluded.
- Reusable listing, lookup, pricing, quality eligibility, incomplete-feature and
  integrity-validation functions. No network or LLM calls at runtime.
- Offline Vitest coverage for providers, identifiers, finite prices, sources,
  availability, task eligibility and cache/batch metadata.
- Execute type-check, lint and tests; record actual results and limitations.

## Scope boundaries

Only minimal TypeScript, package scripts, lint and test prerequisites are needed.
No UI, authentication, dashboard, Next.js runtime, provider integration or M2
cost optimisation engine. Existing functionality must be preserved (none existed).
No secrets or unsourced pricing/benchmark numbers.

Quality floors select candidates, not guarantees. A missing task-quality evidence
set may intentionally yield zero candidates. Unverified optional feature prices
must not invalidate otherwise verified ordinary input/output prices, but that
feature must remain unavailable. Unverified enterprise base prices block the model.
