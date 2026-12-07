# Prompt log

Every prompt sent to Claude Code in this project, in order and unedited.
Written by `.claude/hooks/log-prompt.mjs` (UserPromptSubmit hook). Prompts sent before the hook
existed were recovered from Claude Code's saved session files by `scripts/backfill-prompts.mjs`.
The desktop app wraps pasted text in `<pasted_content>` tags; they are kept as sent.

## 1 · 2026-12-07T16:54:18.929Z
<!-- prompt-id: c3b7c6fd-9182-4546-a35d-40e9f1377208 session: 71809260-dd7b-4dc3-a361-4e3a2774b089 source: backfill -->

```text


<pasted_content id="558e">
I got a take-home assignment from Greedy Adventures. The PDF is in my Downloads folder, "Greedy Adventures - Take-home assignment", read it first. They care more about how I work with AI than the final app, so before writing any app code I want to set up the project properly: a CLAUDE.md with our rules, a hook that logs every prompt I send into ai-log/ automatically (this first prompt and any sent before the hook works should be added from Claude Code's saved session history), a few commands and agents we'll actually use, like checking our design against their site and testing whether the bot makes things up, and a plan in docs/ with short notes on key decisions.

My thinking on the build: study their site yourself, its theme, packages, photos and videos, and scrape it into clean typed data so the AI only answers through tools from that data, no vector DB since the data is small. For the stack I'm thinking Vercel AI SDK with assistant-ui for the chat, NVIDIA's free models for the AI, and Supabase for the database. Check the current docs for all of them, don't go from memory, and make sure the NVIDIA model handles tool calling well. If you'd pick something different, tell me why. Nothing gets saved until the user confirms the booking. Show me the plan first and wait for my ok, then commit in small steps.
</pasted_content id="558e">

```

## 2 · 2026-12-07T17:08:27.267Z
<!-- prompt-id: f78c790a-4091-488b-95a9-4f35a5e76bf6 session: 71809260-dd7b-4dc3-a361-4e3a2774b089 source: backfill -->

```text
looks good, go ahead. You can create the Supabase project with the connector. I will add the NVIDIA key to .env.local now. show a friendly message with the human option when the model fails or hits limits, and make sure the widget works on mobile.
```
