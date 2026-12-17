# Project state

Implementation date: 2026-12-17, Asia/Calcutta.

## Repository baseline

The local checkout initially contained only `.git`, with no commits or project files.
M1 was implemented there as a standalone root commit. On 2026-12-17, the six
existing GitHub planning commits were fetched and merged without rewriting either
history. Remote AGENTS.md and the full condensed assignment requirements and roadmap
are preserved. The original assignment PDF is not in the repository.

M1 adds minimal data-library prerequisites. No existing application behavior was
replaced. No application UI was added. Next.js scaffolding, CI and deployment
remain outstanding; M0 is not complete.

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
- No verified eligible summarisation/RAG models, and limited eligible chat models.
  Additional evidence/application evaluations are needed before routing those tasks.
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
M2 can use the data/query interfaces now, within the explicit limitations above.
No M2 arithmetic or optimiser is implemented.

## Assignment inputs still needed

- Actual assignment release date and corresponding deadline.
- Three genuine customer interviews, as required by the original checklist.
- Final submission artifacts and deployment remain future roadmap work.
