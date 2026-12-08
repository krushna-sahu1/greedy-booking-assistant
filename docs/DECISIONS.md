# Decisions

Short notes, newest last. Each says what we chose, why, and what would change our mind.

## 1. Chat UI: assistant-ui on AI SDK 7 (kept)
assistant-ui is MIT, gives unstyled primitives we style ourselves, and maps each tool to a React
`render` component, which is exactly what package cards and a booking card need.
Alternatives: AI Elements (Vercel) says it is deprecated as of end of November 2026 in favour of
shadcn/ui; CopilotKit is strong but built around its own runtime and styling layer.
**Risk:** the AI SDK 7 adapter `@assistant-ui/ai-sdk` is at 0.0.20 and the tool API changed
recently (`defineToolkit` replaces `makeAssistantToolUI`). We pin exact versions. If the adapter
blocks us for more than ~2 hours, we drop to AI SDK's own `useChat` with our own components;
tools and the server route stay the same.

## 2. Model: NVIDIA hosted API, chosen by a bake-off, not by its model card
Free, OpenAI-compatible (`https://integrate.api.nvidia.com/v1`), and the AI SDK docs list NIM
under `@ai-sdk/openai-compatible`. But:
- Tool calling support varies by model, and there are open reports of NIM tool calls degrading to
  plain text mid-conversation (zed-industries/zed#55884).
- I could not read the trial terms (PDF) or confirm rate limits.
So step 7 runs a bake-off on our real tools and eval cases. Candidates: `z-ai/glm-5.3-flash`
(model page states function calling and structured output), `deepseek-ai/deepseek-v4-pro`,
`openai/gpt-oss-120b`. Reasoning effort set low for latency. The model id is an env var, and
the provider sits in one file, so switching provider is a one-file change if NIM proves flaky.

## 3. Data: scrape once into typed JSON, answer through tools, no vector DB
About 13 pages of real content. A zod-validated `site.json` is small enough to search with plain
code, it is diffable in git, and every answer can be traced to a field. The package page is the
source of truth; conflicting numbers elsewhere on the site go into a conflicts report.

## 4. Database: Supabase (kept), server-only writes
Plain `@supabase/supabase-js` with the `sb_secret_` key in a server-only module; RLS on and
`anon`/`authenticated` grants revoked, so the browser can't write. `@supabase/ssr` is not needed
since there is no login.
**Risk:** free projects pause after 1 week of inactivity, which would break the live link while
it is being reviewed. Mitigation: a Vercel cron that runs a tiny query once a day (06:00 UTC, within the hour). Daily is the most
Vercel Hobby allows; a more frequent expression fails the deployment (checked in Vercel docs 2026-12-08).

Created 2026-12-07 as `greedy-booking-assistant` in ap-south-1 (same region as my other
projects), $0/month. Tables `bookings` and `callback_requests`, RLS on with no policies and no
`anon`/`authenticated` grants (verified with `role_table_grants`). The advisor's "RLS enabled, no
policy" notice is expected: no browser role should touch these tables. Schema is in
`supabase/migrations/`, applied through the Supabase connector.

## 5. Nothing saved until the user confirms
The model can only *propose* a booking. The write path is a separate route called by the Confirm
button, which re-derives price and option from `site.json`. This holds even if the model
misbehaves, which a prompt rule alone would not guarantee.

## 6. Prompt log via hook + backfill from session files
The `UserPromptSubmit` hook catches prompts from now on. Earlier ones come from Claude Code's
session JSONL. Its format is internal and undocumented ("changes between versions"), so the
backfill script was checked against the current files and is a one-time tool.

## 7. Theme taken from their CSS, minus the banned colours and gradients
Tokens come from their stylesheet, not a screenshot guess: `--ink #111`, `--line #e7e7e7`,
`--ga-muted #6b6b6b`, navy cards `#0e1726`, League Gothic uppercase display, 46px pill buttons.
Their site itself uses orange (`#f26b2d`) and violet (`#7c5cf0`) icon accents and gradients (sky
section, photo scrims). The brief bans all three, so none appear anywhere: the "Why" tiles use
only their sky and mint accents, and every photo fade is a flat dark overlay (hero 25%, cards
50%, reels 32%, closing section 50% over the full photo with white text). Decided with the user
on 2026-12-08 after first keeping their scrims; checked in the browser: 0 computed gradients.

## 8. Homepage copy shows package-page prices
The live homepage cards show lower "From" prices than the package pages (Nepal US$400 vs $750,
Mount Abu ₹29,999 vs ₹35,400, Dubai AED 2,199 vs AED 2,749) and Nepal at 10,000 ft vs 13,000 ft.
Our copy shows the package-page values (from `conflicts.json`) so the page and the bot never
contradict each other in front of a user. Links go to the real site; only the homepage is copied.

## 9. Dev loads images unoptimized
This machine resolves the media hosts to NAT64 addresses (`64:ff9b::…`), which Next's image
optimizer refuses as private IPs (an SSRF guard). We keep the guard and set `unoptimized` in
development only; production on Vercel optimizes normally.

## 10. Model: Nemotron 3.5 Lightning (replaces the candidates in #2)
Picked on 2026-12-08 from two bake-offs on the live catalogue (`npm run check:model -- --list`).
Lightning passed the most cases both times (16/22, 21/22) and 24/24 on the final code; Nemotron
Super was close (14/22, 20/22) and slightly faster, Ultra slower with an invented unit conversion,
MiniMax and GLM failed on errors and timeouts. The user's rule: if close, take Lightning. Reading
the failing answers mattered more than the scores: most first-run "failures" were checker bugs
(no-break spaces, curly quotes), fixed before the second run.
**Risk:** the free endpoint occasionally errors (one transient `unknown` in the final checks);
the widget shows the friendly fallback with the call-back form when that happens.

## 11. Whole policy pages instead of FAQ search (replaces the search in #3)
The keyword search had grown weights, synonyms, heading bonuses and coverage rules, which were
hard to explain and still needed tuning. The policies are small (cancellations about 900 tokens,
terms about 1,200), so `getPolicy("cancellations" | "terms")` now returns the whole page plus the
four homepage promises; package FAQs already come with `getExperienceDetails`. `knowledge.ts` went
from 367 to 256 lines. Rule set by the user: keep it only if the eval score is the same or better.

| 24 cases, Lightning, same checks | Score | The failure |
|---|---|---|
| Before: keyword search | 23/24 | Russia: Pattaya written as "$9,500" instead of "฿9,500" |
| After: getPolicy, run 1 | 23/24 | Mount Abu age: invents "signs the waiver" |
| After: getPolicy, run 2 | 23/24 | same "waiver" invention |

Same score, so kept. Runs vary by one or two cases, so the "after" side ran twice. All three were
re-scored with identical checks (`npm run eval:rescore`) after two checker bugs found during the
comparison were fixed ("I can't confirm" read as an offer; "No ... currently listed" not
accepted as a no). The "waiver" phrase also appeared once with the old search (first bake-off),
but it showed up in both getPolicy runs: it is the next thing to fix.

## 12. Voice input with the browser's speech recognition
The user asked for a mic button that is free, fills the text box and never sends by itself.
assistant-ui ships a `WebSpeechDictationAdapter` and `ComposerPrimitive.Dictate`/`StopDictation`,
so the button is about 25 lines on top of the Web Speech API; interim words go straight into the
text box and the library never submits. Paid speech-to-text (Whisper API, Deepgram) or a hosted
open model would work in every browser but costs money or a server, which the brief rules out.
**Trade-offs:** Firefox has no Web Speech recognition, so the button is hidden there (the adapter
is only created when `isSupported()`); Chrome and Edge send the audio to their vendor's speech
service. A refused microphone shows a one-line note instead of failing silently.
