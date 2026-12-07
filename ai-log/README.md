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
_Filled in as the app is built._
