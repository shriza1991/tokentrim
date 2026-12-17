# Pricing source ledger

Implementation and live verification date: **2026-12-17** (Asia/Calcutta).
Scope: paid, global, standard text inference in USD per million provider-tokenizer tokens.
This is a versioned snapshot, not a live feed. Model IDs are actual API identifiers;
moving IDs are not promises of immutable weights. Category labels are navigation aids.

Each row below was checked against the linked official pricing page on the stated
date. Metadata/context links are also in each model's `metadataSource` in code.
No API keys or paid inference calls were used. Official documentation access verifies
published availability, not access for every account. M1 began in an empty local checkout; remote AGENTS.md and assignment planning
documents were subsequently fetched and merged. The original PDF is not included.

| Host | API model ID | Standard input / output | Official pricing source | Verified |
| --- | --- | --- | --- | --- |
| OpenAI | `gpt-6.3-astra` | 8 / 40 | [API pricing](https://developers.openai.com/api/docs/pricing) | 2026-12-17 |
| OpenAI | `gpt-6.2-sol` | 2 / 10 | [API pricing](https://developers.openai.com/api/docs/pricing) | 2026-12-17 |
| OpenAI | `gpt-6.1-terra` | 1 / 5 | [API pricing](https://developers.openai.com/api/docs/pricing) | 2026-12-17 |
| OpenAI | `gpt-6-luna` | 0.1 / 0.5 | [API pricing](https://developers.openai.com/api/docs/pricing) | 2026-12-17 |
| Anthropic | `claude-fable-5-2` | 8 / 40 | [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) | 2026-12-17 |
| Anthropic | `claude-opus-5-5` | 4 / 20 | [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) | 2026-12-17 |
| Anthropic | `claude-sonnet-5-5` | 2 / 10 | [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) | 2026-12-17 |
| Anthropic | `claude-haiku-5-5` | 0.1 / 0.5 through 100K; 0.5 / 2.5 above | [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) | 2026-12-17 |
| Google | `gemini-4-carbon` | 4 / 20 | [Gemini pricing](https://aistudio.google.com/docs/pricing#gemini-4-carbon) | 2026-12-17 |
| Google | `gemini-4-hydrogen` | 1.5 / 7.5 | [Gemini pricing](https://aistudio.google.com/docs/pricing#gemini-4-hydrogen) | 2026-12-17 |
| Google | `gemini-3.5-flash-lite` | 0.3 / 2.5 | [Gemini pricing](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) | 2026-12-17 |
| Mistral | `mistral-large-4-0` | 0.7 / 2.1 | [Mistral pricing](https://docs.mistral.ai/inference/pricing) | 2026-12-17 |
| Mistral | `mistral-small-2603` | 0.15 / 0.6 | [Mistral pricing](https://docs.mistral.ai/inference/pricing) | 2026-12-17 |
| Mistral | `ministral-3b-2512` | 0.1 / 0.1 | [Mistral pricing](https://docs.mistral.ai/inference/pricing) | 2026-12-17 |
| DeepSeek | `deepseek-flash` | peak 0.3 / 1.2; off-peak 0.15 / 0.6 | [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing/) | 2026-12-17 |
| DeepSeek | `deepseek-v4-pro` | peak 1.32 / 3.96; off-peak 0.66 / 1.98 | [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing/) | 2026-12-17 |
| Groq | `openai/gpt-oss-120b` | 0.33 / 0.71 | [Groq models and prices](https://console.groq.com/docs/models) | 2026-12-17 |
| Groq | `openai/gpt-oss-20b` | 0.17 / 0.36 | [Groq models and prices](https://console.groq.com/docs/models) | 2026-12-17 |
| Groq | `llama-3.3-70b-versatile` | unavailable: sales quote | [Groq models and prices](https://console.groq.com/docs/models) | 2026-12-17 |
| Groq | `llama-3.1-8b-instant` | unavailable: sales quote | [Groq models and prices](https://console.groq.com/docs/models) | 2026-12-17 |

## Provider conditions

All following sources were also read on **2026-12-17**. The catalogue stores actual
batch rates rather than a universal discount flag. Derived rates below use only
provider-documented multipliers. `null` means no usable separate rate, never free.
Check `cache.status`, its requirements, and `supportsPricingOperation` before use.

### OpenAI

Only requests through 272,000 input tokens are enabled. The flattened pricing page
and [Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra),
[Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol),
[Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra), and
[Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) model pages disagree
on long-context output pricing. Larger requests return unavailable pending resolution.
These model pages give 1,050,000-token contexts; Astra/Sol separately cap input at
922,000 tokens. That input distinction cannot affect enabled short-context requests.

Short-context batch rates are half standard, including caching. Cache reads are
0.4, 0.1, 0.05, 0.01 respectively. [Caching documentation](https://developers.openai.com/api/docs/guides/prompt-caching)
sets a 1,024 visible-token minimum: 30-minute writes replace ordinary input at
1.25× input, and 12-hour Responses writes at 2.5×. Fast, Ultrafast, background,
regional/FedRAMP/private-inference premiums and tool fees are excluded.

### Anthropic

[Cache documentation](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
sets a 512-token minimum for these models. Five-minute and one-hour writes replace
input at 1.25× and 2×. Read rates: Fable/Opus 0.2, Sonnet 0.1, Haiku 0.01/0.05
by prompt-length band. Haiku's threshold includes cached tokens. Batch halves input,
output, reads and writes; hits remain best effort. US-only and fast inference are
excluded. Context windows are 1M as listed in the [model overview](https://platform.claude.com/docs/en/models/overview).

### Google

Batch input, output and reads are half standard for these entries. Carbon/Hydrogen
reads are 0.2/0.075; implicit cache only, 4,096-token floor, no storage surcharge
currently. [Caching rules](https://aistudio.google.com/docs/caching) require a trailing
2,050 tokens to be recomputed on Gemini 4; do not count all shared tokens as reads.
The entries expire **2027-01-12**, when a published cache-write change takes effect.
Flash-Lite reads cost 0.03 standard / 0.015 batch; explicit storage costs 1 per
million token-hours in both modes. Creation uses input billing; no separate write
rate is encoded. Implicit caching has no storage fee. This catalogue's Flash-Lite
storage field describes explicit caching; M2 must distinguish that mechanism.

Carbon/Hydrogen have combined 1,048,576-token windows; Flash-Lite has that input
limit. Model metadata: [Carbon](https://aistudio.google.com/docs/models/gemini-4-carbon),
[Hydrogen](https://aistudio.google.com/docs/models/gemini-4-hydrogen),
[Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite).
Thinking output is billable. Free/contributor tiers, tools, grounding, and
multimodal prices are outside scope.
The cheaper [Gemini 2.5 Flash-Lite](https://aistudio.google.com/docs/models/gemini-2.5-flash-lite)
is limited to existing active users; the official page directs new projects to
3.5 Flash-Lite or Hydrogen. It is excluded from this new-project catalogue.

### Mistral

[Batch documentation](https://docs.mistral.ai/inference/batch-processing) specifies
50% off asynchronous jobs; each selected model lists batching. [Large](https://docs.mistral.ai/models/mistral-large-4-0),
[Small](https://docs.mistral.ai/models/mistral-small-4-0-26-03), and
[Ministral](https://docs.mistral.ai/models/ministral-3-3b-25-12) verify IDs and contexts
(1M, 256K, 256K respectively; K preserved as decimal provider labels).
Large advertises a 0.07 read rate. Indexed pricing and rendered tables disagree
about Small/Ministral cache eligibility. The [cache guide](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching)
does not resolve the full selected-model write tariff/minimum. All Mistral caching
is unverified and disabled, while ordinary/batch token pricing remains usable.
Regional surcharges and priority are excluded. Small is the current middle choice;
the retired/deprecated Medium family is not added to force a naming tier.

### DeepSeek

Only **two** direct API models are listed; no artificial middle model. Flash serves
V4.1-Flash-1214 and Pro serves V4-Pro-0813, each with 1M context. Old Flash aliases
are not additional models. Cache-hit rates: Flash 0.006 peak / 0.003 off-peak;
Pro 0.044 / 0.022. No separate write tariff or batch rate verified.
Peak applies weekdays 01:00–04:00 and 06:00–10:00 UTC, excluding Chinese public
holidays. All other periods are off-peak. Caller must supply the period: this
module does not guess holidays, blend time rates, or implement scheduling.

### Groq

Creators are OpenAI for GPT-OSS and Meta for Llama; the host is Groq.
[Caching](https://console.groq.com/docs/prompt-caching) is automatic on selected
GPT-OSS models with a 50% read discount, no extra cache fees and two-hour idle
expiration. No minimum is specified. [Batch](https://console.groq.com/docs/batch)
halves ordinary rates with 24-hour to seven-day windows and **does not stack**
caching. Accordingly batch read prices are null. Llama enterprise entries remain
restricted and unpriced; no historic public prices are reused. These four models
span the available general-purpose host choices without claiming a frontier tier.

## Refresh and consumer contract

Re-read official pages, update rates and `verifiedOn` together, review expiry and
quality evidence, update this ledger, then run the checks. Unscheduled future
price changes cannot be detected offline. Dates supplied to queries describe the
snapshot's applicability, not a guarantee that a provider has held prices fixed.
M2 must reject unavailable results, enforce feature conditions, count provider
tokens including reasoning, account for combined context/output limits, and keep
unrepresented fees outside estimates. No optional price may default to zero.
