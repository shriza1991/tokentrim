# TokenTrim requirements

Recorded from the user's M1 assignment on 2026-12-17. No earlier AGENTS.md,
requirements, roadmap, project state, or original assignment brief was present.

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
