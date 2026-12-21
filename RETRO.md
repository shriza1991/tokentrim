# Retrospective — evidence-backed draft for candidate review

These five responses use repository/session evidence, not invented personal
experiences. The candidate must review the wording, provide their own ratings and
supply a genuine historical prompt-failure example if one exists. Each answer is
written to the assignment's 150–400-word range; satisfying a word count does not
substitute for missing evidence. Meterline is fictional.

## 1. The hardest bug and how it was found

One documented bug with a clear user-visible consequence was an HTTP 200 response
for a missing report. A not-found page can look correct in a browser while the
response status still misleads crawlers, link previews and clients. The December 17
build log records that the root loading boundary streamed a successful response
before the not-found outcome. The fix scoped loading to the analysis route, then
rebuilt and checked `/report/sample` for an actual 404. This is a better engineering
example than calling a screenshot proof of correct request semantics.

The record supports the failing response, the identified loading boundary, the
change and the successful HTTP recheck. It does not preserve a complete timeline
of initial suspicions or every attempted fix, so this draft does not invent one.
The candidate should add their own remembered investigation only if accurate.
Relevant evidence is the M3 entry in [BUILD_LOG.md](BUILD_LOG.md) and the application
history around `c8ed37c`.

The general lesson is to verify the observable contract at the appropriate layer.
Server rendering tests establish markup; HTTP tests establish status and headers;
browser tests establish interactions. Later production checks applied the same
principle to real database persistence and TLS instead of treating mocked SQL
responses as operational proof. This does not identify the candidate's personally
“hardest” bug without their confirmation; it identifies a defensible recorded case.

## 2. A decision reversed during the week

The caching documentation records a concrete correction: Flash-Lite cache creation
was initially described as ordinary-input billing, but the verified sources did
not establish the selected mechanism's creation tariff. M2 removed that assumption
and left the savings path unavailable. A cheap-looking read tariff plus storage
price was insufficient to price the complete lifecycle. This was a reversal of an
apparently convenient estimate, not a change motivated by model size or marketing.

The reason for changing course was evidence quality. An unverified write charge
cannot be represented as zero or silently replaced by a plausible normal-input
price. The engine retained verified base/batch calculations and represented the
missing optional feature explicitly. A synthetic policy fixture tests generic
storage arithmetic without assigning its invented tariff to a real provider.
The December 17 M2 notes and [PRICING_SOURCES.md](PRICING_SOURCES.md) document the
distinction; the catalogue remains a dated snapshot rather than a live guarantee.

That decision costs recommendation breadth. It is preferable to showing confident
savings that disappear when a cache is created or retained. Similar conservatism
appears in unknown RAG quality placements and quote-only hosted models. The product
can preserve current spend and say that no defensible alternative is known. The
candidate should confirm that this is the reversal they want to discuss; this
draft does not attribute unrecorded feelings, debates or customer feedback to them.

## 3. Intake prompt evolution and a breaking input

**Historical failure example: not supplied. This answer remains incomplete.** No
live prompt-quality experiment or saved early-version response exists in the
available record, and the build log explicitly avoids inventing prompt iterations.
The candidate must supply an actual early input, its incorrect output, the version
or date, and the real change before claiming this question is fully answered.

A reproducible defensive case exists in the current tests: `We run GPT-4-class
using invented-model`. The model-normalisation test supplies ambiguous/unknown
model values and expects an empty editable model field, not a guessed catalogue
substitution. This is a synthetic test input, **not** evidence that an earlier live
prompt failed. Likewise, unsupported “explicit” numeric evidence is downgraded to
inferred rather than accepted as a measurement.

The present prompt requests explicit/inferred/missing provenance, nullable unknowns
and strict workload fields. Runtime validation and user review enforce the boundary
even if the provider disobeys the instructions. The implementation log records a
missing numeric provenance badge and its correction, which is a UI/review defect,
not proof of a prompt rewrite. [PROMPTS.md](PROMPTS.md) contains the full prompt and
schema, and `tests/intake/extract-service.test.ts` contains the synthetic cases.

Candidate evidence to add: **actual failing input [not supplied]; original response
[not supplied]; actual prompt/schema change [not supplied]; rerun outcome [not
supplied]**. If no such experiment occurred, retain that admission rather than
renaming a present regression test as historical discovery.

## 4. AI coding tools, boundaries and a caught error

The recorded collaboration used Codex to inspect the repository, draft TypeScript,
tests, SQL migrations, operational scripts and documentation, and execute local and
deployment checks. It proceeded through separately committed milestones rather
than a single generated application. The candidate supplied the goals and later
configured Supabase roles/credentials; personal review habits beyond that record
must be described by the candidate, not inferred from the existence of commits.

AI was not trusted to supply runtime prices, invent task-quality evidence, calculate
savings, simulate customers or declare production safety from mocks. Runtime LLM
use is confined to optional intake, currently OFF. Official pricing snapshots,
schema validation, user review, deterministic financial tests and actual restricted
database probes are separate controls. Secret values were not printed into logs
or committed during production configuration.

A concrete assistant-generated error was the first smoke check's cleanup control
flow: lint rejected a throw in `finally` because it could mask the original failure.
The checker was corrected and gained a regression for cleanup failure before its
commit. Another early verification assumption failed when default certificate
trust rejected Supabase's chain; the response was to trust the downloaded CA,
not disable certificate verification. Both corrections are in [BUILD_LOG.md](BUILD_LOG.md).

Those are recorded errors caught by checks and in-session investigation. They do
not prove that the candidate independently spotted them before the tools did.
Candidate to add/confirm: **their own review process and one personal intervention
[not supplied]**. This distinction is part of honest AI-assistance disclosure.

## 5. Self-ratings with reasons

**Personal ratings are not supplied; the assistant will not assign the candidate
scores.** Fill each blank with an integer from 1 to 10 and replace or approve the
evidence-based reasoning. These are assessment prompts, not a claim of performance.

- **Discipline — [not supplied]/10.** Git records meaningful commits on December
  17–21, but it does not establish hours, activity before December 17 or complete
  six-day logs. Weigh the late operational verification and missing interviews
  against the actual five-date history before selecting a score.
- **Code quality — [not supplied]/10.** Strict TypeScript, a separate deterministic
  engine, explicit unavailable states and 212 passing offline tests are positive
  evidence; skipped destructive integration cases and unverified operational
  recovery remain limits rather than reasons to claim perfection.
- **Design sense — [not supplied]/10.** Three real desktop screenshots and one
  manually calculated browser example now exist. Mobile, comprehensive keyboard
  navigation and Lighthouse have not been verified, so a rating should distinguish
  implemented styling from measured accessibility or performance.
- **Problem-solving — [not supplied]/10.** Recorded corrections include streamed
  missing-report status, conservative cache-price handling and trusted-CA setup.
  State which investigation the candidate personally drove and what evidence
  changed their view instead of borrowing the assistant's entire activity log.
- **Product thinking — [not supplied]/10.** Results precede optional contact capture,
  unsupported quality is explicit and the business model separates assumptions
  from facts. No genuine customer interviews or conversion data support the persona,
  so product validation remains substantially incomplete.

The candidate's five numbers and one-sentence reasons are mandatory final input;
word-count compliance alone does not complete this answer.
