# TokenTrim agent guidelines

Read `docs/REQUIREMENTS.md` and `docs/PROJECT_STATE.md` before implementing a task.

- Work in small, reviewable increments. Prefer targeted edits.
- TypeScript, Next.js App Router, and testable, pure cost-calculation functions are the preferred stack.
- LLM use is restricted to natural-language intake. Validate structured output with a schema and provide a manual fallback.
- Never invent model pricing, benchmark rankings, interview quotes, implementation progress, test results, or deployment status.
- Keep pricing metadata traceable to official pages with checked dates. Treat model quality as task-specific and evidence-backed.
- Do not double-count savings; document order, assumptions and incompatible pricing levers.
- Protect server-only secrets, enforce IP rate limits, bounded input, and a hard daily LLM cost budget of at most $5 including concurrency.
- Prefer accessibility, mobile performance, minimal dependencies, and an end-to-end usable product over bonuses.
- Follow meaningful conventional commits. Do not fabricate timestamps, Git history or daily build logs.
- On each task: state acceptance criteria, change only necessary files, run feasible checks, and report what actually ran.
- Keep root filenames exactly as required by the assignment. Never treat planning documents as substitutes for working features.
