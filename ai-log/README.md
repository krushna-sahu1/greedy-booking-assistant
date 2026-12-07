# ai-log

How this project was built with Claude Code (desktop app, Code tab).

## What is here
- [prompts.md](prompts.md): every prompt I sent, in order, unedited. Written automatically by a
  `UserPromptSubmit` hook; the first two were recovered from Claude Code's session files.
- The system that guides the AI lives where Claude Code reads it, not copied here:
  - [CLAUDE.md](../CLAUDE.md): rules for the AI (workflow, architecture, bot behaviour, design bans)
  - [.claude/settings.json](../.claude/settings.json) and [.claude/hooks/](../.claude/hooks/): the prompt logger
  - [.claude/skills/](../.claude/skills/): slash commands we use
  - [.claude/agents/](../.claude/agents/): subagents for review work
  - [docs/PLAN.md](../docs/PLAN.md), [docs/DECISIONS.md](../docs/DECISIONS.md), [docs/research.md](../docs/research.md)

### A bug the log taught us
The hook also fires for text the app injects into a turn (subagent reports, task
notifications). The first one got logged as if I had sent it. Those reuse the id of the turn's
real prompt and arrive wrapped in tags, so the hook now skips both, and the backfill script
removed the stray entry. The log is cleaned by code, never edited by hand.

## How I started (2026-12-07)
1. Read the brief, then had Claude study greedyadventures.com before deciding anything: page
   structure, theme tokens measured from the live CSS, media hosting, and data gaps (homepage
   "From" prices that disagree with package pages; destinations with no experiences).
2. Checked every library in the stack against current docs and `npm view` instead of memory
   (AI SDK 7, assistant-ui, NVIDIA hosted models, Supabase, Claude Code hooks).
3. Wrote the plan and decision notes, reviewed them, and only then started committing: rules
   and prompt logging first, app code after.

## How the work is planned
See [docs/PLAN.md](../docs/PLAN.md): small runnable commits, each step checked (typecheck, tests,
browser at desktop and mobile) before moving on.

## Why the code is shaped this way
- **Data first, behind a schema.** `scripts/scrape.ts` turns their pages into
  `lib/data/site.json`, validated by `lib/data/schema.ts`. Everything else reads that file, so
  "where did the bot get this?" always has an answer. Conflicts on their site are recorded, not
  guessed (`conflicts.json`).
- **Knowledge as plain functions.** `lib/ai/knowledge.ts` does every lookup without a model, so
  grounding is unit-tested. `lib/ai/tools.ts` only wraps those functions for the model.
- **One chat pipeline.** `lib/ai/chat.ts` is used by both `/api/chat` and the evals, so the evals
  test exactly what users get.
- **Writes are separate from chat.** The model's tools are all read-only. Saving happens in two
  small routes called by buttons, which re-validate everything on the server.
- **UI from primitives.** assistant-ui gives behaviour (streaming, composer, tool parts); the
  look is ours, built from the site's tokens. Each tool has one card component.
- **Checks you can rerun.** Unit tests for code, `npm run eval` for the model's behaviour,
  `/design-check` for the look, and agents that review against the live site.

## What the AI got wrong, and how we caught it
- Scraper bugs (badge in the option name, country read as "Home", a missing policy section):
  caught by the `data-verifier` agent comparing `site.json` with live pages.
- A real price in the system prompt's example: caught by a test that the prompt contains no
  prices.
- FAQ search returning near-misses for unanswerable questions: caught by probing it with
  "gift vouchers", "student discount", "pregnant" before writing the tests.
- The calendar used the browser clock while the server validated against its own: caught by
  clicking through the booking card on `/dev/cards`.
- An invented conflict: I reported "Terms say 18+, Mount Abu says 12+" and built an eval case
  expecting the bot to flag it. Every model "failed" it. Reading the whole Terms paragraph showed
  the exception (younger ages with a guardian are set per experience), so the bot's "yes" was
  right and the test was wrong. The same paragraph had a real conflict (100 kg vs 113 kg), which
  is now a test. Lesson: read the full source before calling something a contradiction.
- Bake-off failures that were the checker's fault (no-break spaces, curly apostrophes), found
  by reading the answers instead of trusting the score.
- Two candidate models picked from docs pages had been retired (410 Gone): the live catalogue,
  not the docs, decides what exists.
- Search that kept needing tuning: weights, synonyms and heading bonuses for a few thousand
  tokens of policy text. The user asked whether whole pages would be simpler; measured, they
  were, and an A/B on the same evals scored the same (DECISIONS #11), so the search was removed.
- Eval patterns that failed correct answers ("I can't confirm" read as "I can confirm"; "No ...
  currently listed" not counted as a no). Each comparison was re-scored with the fixed checks
  before deciding anything, and the patterns now have their own tests.
- A failed edit: a commit said it updated these notes, but the edit had missed. Fixed in the
  next commit rather than rewriting history.
