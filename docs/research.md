# Research notes (2026-12-07)

Checked against current docs and npm, not memory. "Unverified" means no official page confirmed it.

## Versions (`npm view`, 2026-12-07)
| Package | Version |
|---|---|
| next | 16.5.1 |
| ai | 7.1.1 |
| @ai-sdk/react | 4.0.196 |
| @ai-sdk/openai-compatible | 3.0.100 |
| @assistant-ui/react | 0.15.38 |
| @assistant-ui/ai-sdk | 0.0.20 (peer: `ai ^7.0.101`) |
| @supabase/supabase-js | 2.120.0 |
| supabase (CLI) | 3.5.0 |
| zod | 4.6.7 |

## AI SDK 7 (ai-sdk.dev)
- Tools: `tool({ description, inputSchema: z.object(...), execute })`. Multi-step: `stopWhen: isStepCount(n)`.
- Streaming to UI: `createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) })`.
- Human in the loop: tools without `execute` + client `addToolOutput`, or server `toolApproval` +
  `addToolApprovalResponse`. `needsApproval` is deprecated.
- NIM: documented under OpenAI-compatible providers (`/providers/openai-compatible-providers/nim`).

## assistant-ui
- AI SDK 7 runtime: `@assistant-ui/ai-sdk`, hook `useChatRuntime` (needs
  `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls` for client tools).
- Tool UI: `defineToolkit` with a `render` per tool; `humanTool()` + `addResult` for user input.
  `makeAssistantToolUI` is deprecated.
- Unstyled primitives (`ThreadPrimitive`, `MessagePrimitive`, `ComposerPrimitive`). MIT.

## NVIDIA hosted API
- `POST https://integrate.api.nvidia.com/v1/chat/completions`, `Authorization: Bearer $NVIDIA_API_KEY`.
- Pages stating tool calling: glm-5.3-flash, deepseek-v4-pro, kimi-k2-thinking, gpt-oss-120b.
- Unverified: free-tier rate limits, card requirement, trial terms for public demos.
- Known issue: zed-industries/zed#55884 (NIM tool calls turning into plain text after a few turns).

## Supabase
- Keys: `sb_publishable_…` (browser), `sb_secret_…` (server, bypasses RLS). Legacy `anon`/`service_role` deprecated early 2027.
- Env: `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (server only).
- Free tier: 500 MB DB, 2 active projects, paused after 1 week of inactivity.

## Claude Code
- `UserPromptSubmit` hook gets `{ session_id, transcript_path, cwd, prompt, ... }` on stdin; stdout on
  exit 0 is injected as context, so the logger prints nothing. Exec form: `"command": "node", "args": [...]`.
- `.claude/commands/*.md` still work but are merged into skills; new ones go in `.claude/skills/<name>/SKILL.md`.
- Subagents: `.claude/agents/<name>.md` with `name`, `description`, `tools`, `model`.
- Transcripts: `~/.claude/projects/E--greedy-booking-assistant/<session>.jsonl`, internal format.
