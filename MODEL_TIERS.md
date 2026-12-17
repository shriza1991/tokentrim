# Task-specific quality policy

Evidence reviewed **2026-12-17**. These are deterministic engineering eligibility
tiers, not universal model rankings, accuracy promises, or price/size rankings.
`category` (flagship/general/compact) never participates in quality eligibility.
The checked-in six-task matrix on each model is the executable policy.

## Tier definitions by task

| Task | Basic: bounded, checked workload | Capable: broader but scoped workload | Frontier evidence needed |
| --- | --- | --- | --- |
| Chat | Short, constrained replies | Coherent drafting, revision, instruction following | Recent comparative dialogue/instruction evaluation |
| Classification/extraction | Fixed labels or simple schema, validated outputs | Varied schemas, ambiguity and nested extraction | Comparative task-specific extraction/classification evaluation |
| Summarisation | Short single-document summary with source check | Long or multiple documents, coverage and attribution | Comparative faithfulness/coverage evaluation |
| Code generation | Small isolated snippets with tests | Scoped fixes and repository changes with tests | Current top cohort on comparative software engineering evaluations |
| RAG/Q&A | Answers from a short supplied passage with validation | Multiple retrieved passages, grounding, citations and abstention | Comparative grounded-answer/faithfulness evaluation |
| Agentic/multi-step | Short controlled tool sequence with validation | Bounded planning, tools and recovery | Current top cohort on comparative multi-step/tool evaluations |

`uncertain` means insufficient reliable task/version/deployment evidence; it is
excluded at **every** quality setting. A documented API feature alone (for example
function calling or Document QnA) does not establish reliable task quality.

Requirements map to floors, independently for each task:

- **Must stay frontier:** frontier plus benchmark evidence.
- **Good enough is fine:** capable or frontier, with cited task evidence.
- **Cheapest that works:** basic, capable or frontier, with cited task evidence.

The last option only returns candidates. It does not sort by price, calculate a
cost, or promise the cheapest model works on an unevaluated workload. M2 handles
costs; application-specific evaluations must validate quality before deployment.
No randomness, live leaderboard calls, LLM recommendations, or system clock is used.

## Evidence and placements

All unlisted task/model combinations are explicitly **uncertain**. M2 research
verified official quick-summary use for Haiku 5.5, permitting **basic** bounded
summarisation only. RAG/Q&A remains uncertain for every entry. Empty eligible sets
are intentional and must not trigger fallback to an unsupported model.

| Model IDs (host) | Task placements | Evidence | Engineering judgment / limits |
| --- | --- | --- | --- |
| `gpt-6.3-astra` (OpenAI) | Code, agentic: frontier | [OpenAI launch comparison](https://openai.com/index/introducing-gpt-6-3-astra/) | Comparative coding evaluations support the current top cohort; coding agents only, not every business workflow. |
| `claude-fable-5-2`, `claude-opus-5-5` (Anthropic) | Code, agentic: frontier | [Same cross-provider comparison](https://openai.com/index/introducing-gpt-6-3-astra/) | Both are in the compared top coding cohort. This is competitor-published evidence, not independent replication. |
| `gpt-6.2-sol` (OpenAI) | Code, agentic: capable | [Official model documentation](https://developers.openai.com/api/docs/models/gpt-6.2-sol) | Explicit coding/agent uses; bounded workloads only. No frontier claim without direct current comparative evidence. |
| `gpt-6.1-terra` (OpenAI) | Chat: capable | [Official writing/drafting uses](https://developers.openai.com/api/docs/models/gpt-6.1-terra) | Scoped conversational writing judgment. No transfer to extraction, summaries or grounded Q&A. |
| `gpt-6-luna` (OpenAI) | All uncertain | [Official model documentation](https://developers.openai.com/api/docs/models/gpt-6-luna) | High-volume positioning does not establish specific-task quality. |
| `claude-sonnet-5-5` (Anthropic) | Code, agentic: capable | [Launch evaluation](https://www.anthropic.com/claude-sonnet-5-5) | Terminal-Bench 4.0 evidence supports bounded coding agents. Benchmark versions differ from the current comparison; no frontier promotion. |
| `claude-haiku-5-5` (Anthropic) | Classification/extraction and summarisation: basic | [Official model documentation](https://platform.claude.com/docs/en/models/haiku-5-5/overview), [official quick-summary use](https://www.anthropic.com/claude-haiku-5-5) | Explicit task uses, no comparable extraction/faithfulness score; only bounded validated extraction or short source-checked summaries. Engineering judgment, not measured comparative quality. |
| `gemini-4-carbon` (Google) | Code, agentic: capable | [Official model documentation](https://aistudio.google.com/docs/models/gemini-4-carbon) | Explicit software engineering and multi-step uses; no verified comparative exact-version frontier evidence here. |
| `gemini-4-hydrogen` (Google) | Code, agentic: capable | [Official model documentation](https://aistudio.google.com/docs/models/gemini-4-hydrogen) | Everyday coding and agents, conservatively scoped. |
| `gemini-3.5-flash-lite` (Google) | Classification/extraction: basic | [Official model documentation](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) | Simple extraction documented; no general agent-quality inference from subagent positioning. |
| `mistral-large-4-0` (Mistral) | Code, agentic: uncertain | [Preview launch evaluations](https://mistral.ai/news/mistral-large-4/) | Preview evidence exists, but transfer to the current GA deployment was not verified. No automatic promotion. |
| `mistral-small-2603`, `ministral-3b-2512` (Mistral) | All uncertain | [Small docs](https://docs.mistral.ai/models/mistral-small-4-0-26-03), [Ministral docs](https://docs.mistral.ai/models/ministral-3-3b-25-12) | Features and sizes do not establish task reliability. |
| `deepseek-flash`, `deepseek-v4-pro` (DeepSeek) | All uncertain | [Current deployed versions](https://api-docs.deepseek.com/quick_start/pricing/) | Earlier V4 comparisons cannot establish quality for the current revised deployments. |
| `openai/gpt-oss-120b`, `openai/gpt-oss-20b` (Groq) | All uncertain | [Host deployment docs](https://console.groq.com/docs/models) | Creator benchmarks alone do not verify this host/configuration. |
| `llama-3.3-70b-versatile`, `llama-3.1-8b-instant` (Groq) | All uncertain; restricted | [Host enterprise listing](https://console.groq.com/docs/models) | Price unavailable and no current host-specific task-quality evidence verified. |

## Benchmark evidence versus policy

The OpenAI comparison reports Terminal-Bench **4.1** and FrontierCode-AA **2.0**
for Astra, Opus and Fable. The Anthropic launch reports Terminal-Bench **4.0** for
Sonnet. These are separate evaluations; the catalogue does not compare their raw
scores across versions or manufacture a normalized score. Mistral's preview launch
reports DeepSWE **1.1** and Terminal-Bench **4**, but that evidence is retained as
uncertain for the current deployment. No numeric benchmark scores are needed in
the executable policy.

Assigning basic/capable from an official documented task use is an engineering
judgment, clearly weaker than measured comparative evidence. Frontier requires
comparative benchmark evidence for the same model, with current top-cohort results;
it does not mean a model wins every metric. Current frontier evidence here covers
coding-agent workflows only. Rankings depend on harness, effort, tools and budget;
these settings are not modeled as interchangeable capabilities.

To update: verify the exact model/host/version, cite task-specific evidence, explain
the judgment, update its matrix and tests together, and review competing models.
Never infer a task placement from price, parameter count, navigation category,
support for JSON/tools, or a previous generation's performance.

## M2 evidence review and routing policy — 2026-12-17

The [Haiku launch](https://www.anthropic.com/claude-haiku-5-5) explicitly describes
quick summaries. This supports basic-only short summaries under this policy, with
source checking and evaluation; it does not support good-enough or frontier long,
multi-document or high-stakes summarisation. This corrects the previous blanket
uncertainty; no benchmark score was fabricated. The [legal-summary guide](https://platform.claude.com/docs/en/about-claude/use-case-guides/legal-summarization)
contains current-model examples but not comparative reliability evidence, so it
does not justify promoting other models. RAG research found that the [official
cookbook's recorded evaluation](https://platform.claude.com/cookbook/capabilities-retrieval-augmented-generation-guide)
used older models; updated code examples are not new measurements. The Sonnet
launch's private customer retrieval/Q&A testimonial does not establish general
grounded-answer faithfulness. No RAG tier was promoted.

M2's named `validated-easy-70-existing-30` routing scenario is opt-in. It requires
classification/extraction, a caller-validated fixed-schema easy-request predicate,
a nonempty workload justification, and a priced/context-feasible compact target
**and original fallback** meeting the original quality floor. The split is
configurable; 70% is an assignment scenario assumption, not empirical evidence.
No easy-request classifier or success rate is invented for other tasks. Routing
and full replacement are alternative strategies, each evaluated with its own
traffic and feature costs. A category label never substitutes for quality evidence.
