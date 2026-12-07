# Plan: Greedy Adventures booking assistant

Brief: an AI chat widget on a copy of greedyadventures.com that helps a first-time skydiver pick a
package and book a jump. It answers only from the site's data, shows package cards, photos and
videos, books through a confirm-first booking card, and offers a human when unsure.
Time: 3 days. Graders weigh **how we work with AI** more than the app itself.

Decision notes: [DECISIONS.md](DECISIONS.md). Research notes: [research.md](research.md).

## What the site is (studied 2026-12-07)

- Next.js + Tailwind v4 + shadcn/ui neutral tokens. White background, `#0a0a0a`/`#111` text,
  `#e5e5e5` borders, `--radius: .625rem`, black pill buttons (`999px`), Inter body,
  **League Gothic uppercase** headings. A floating black "Contact us" pill sits bottom right,
  which is where our chat launcher goes.
- 6 destinations (Pattaya, Nepal, Mount Abu, Dubai, Indonesia, Russia). Indonesia and Russia
  list **no experiences**.
- 6 bookable experiences: 4 tandem jumps (Dubai AED 2,749, Pattaya ฿9,500, Mount Abu ₹35,400,
  Pokhara $750) and 2 courses in Pattaya (AFF ฿85,800, A License ฿155,800). Each page has
  package options with inclusions, highlights (videos), itinerary, FAQs, a photo gallery.
- Media is served from `v2studio.greedyadventures.com/api/public/media/<uuid>` (images and
  videos, no file extension). Blog (7 posts), terms, cancellations, privacy.
- **Data conflicts already found:** the homepage destination cards show lower "From" prices than
  the package pages (Nepal US$400 vs $750, Mount Abu ₹29,999 vs ₹35,400, Dubai AED 2,199 vs
  AED 2,749), and Nepal's altitude is 10,000 ft on the card vs 13,000 ft on the package. The
  scraper records these as conflicts; the bot quotes package pages only. These make good
  hallucination tests.

## Phase 0: the AI working system (before any app code)

| Piece | Where | What it does |
|---|---|---|
| Rules | `CLAUDE.md` | Plan first, small commits, check current docs (not memory), data-only answers, design bans, how to verify before saying "done". Under 150 lines. |
| Prompt log hook | `.claude/settings.json` + `.claude/hooks/log-prompt.mjs` | `UserPromptSubmit` hook appends every prompt verbatim, with timestamp and session id, to `ai-log/prompts.md`. Prints nothing, always exits 0, so it never blocks or leaks into context. |
| Backfill | `scripts/backfill-prompts.mjs` | Reads saved sessions in `~/.claude/projects/E--greedy-booking-assistant/*.jsonl`, takes real typed prompts (`type: "user"`, string content, not `isMeta`), and merges them into the log in time order, deduped by `promptId`. Covers this first prompt and anything sent before the hook worked. |
| Commands (skills) | `.claude/skills/*/SKILL.md` | `/design-check` compares a page of ours against the live site (computed styles + screenshots). `/hallucination-test` runs the grounding eval and summarises failures. `/refresh-data` reruns the scraper and shows a data diff. `/decision` appends a short note to `docs/DECISIONS.md`. |
| Agents | `.claude/agents/*.md` | `design-reviewer` (read-only, checks tokens, fonts, spacing and the "no slop" bans). `grounding-auditor` (red-teams the bot: tries to make it invent prices, dates, discounts, destinations). `data-verifier` (spot-checks `data/site.json` against live pages). |
| Notes | `ai-log/README.md` | How I started, how I planned, why the code is shaped this way. Points to the system files above. |

## Phase 1+: the app

**Stack:** Next.js 16 (App Router) on Vercel · AI SDK 7 (`ai`, `@ai-sdk/openai-compatible`) ·
assistant-ui (`@assistant-ui/react` + `@assistant-ui/ai-sdk`) · NVIDIA hosted models ·
Supabase Postgres · zod · Vitest.

```
app/
  page.tsx                  homepage copy (static rebuild, not an iframe)
  api/chat/route.ts         streamText + tools, read-only
  api/bookings/route.ts     the only write path; called by the Confirm button
  api/callbacks/route.ts    "talk to a human" requests, also confirm-first
components/site/            homepage sections
components/chat/            widget shell, thread, composer (assistant-ui primitives)
components/chat/cards/      PackageCard, MediaGallery, BookingCard, HumanHandoffCard
lib/data/                   schema.ts (zod), site.json (scraped), queries.ts
lib/ai/                     provider.ts, tools.ts, system-prompt.ts
lib/db/                     supabase server client, bookings.ts
scripts/scrape.ts           site -> data/site.json + conflicts report
evals/                      grounding cases + runner
supabase/migrations/        bookings, callback_requests
```

**Tools the model gets (all read from `site.json`, no vector DB):**
`listDestinations`, `searchExperiences({destination?, kind?})`, `getExperience({slug})`,
`showMedia({slug, kind})`, `searchFaq({query, slug?})` (keyword match over FAQs, terms,
cancellations), `proposeBooking({slug, optionId, date?, people})`, `requestHuman({reason})`.
_As built: `showExperiences`, `getExperienceDetails` (with the package FAQs and the Terms'
participation rules), and `getPolicy` replaced `searchFaq` (DECISIONS #11)._

**Grounding rules, enforced in code, not only in the prompt:**
- Every fact comes from a tool result. Tools return `null`/"not found" instead of guessing.
- `proposeBooking` writes nothing. It renders the booking card. Saving happens only when the
  user presses **Confirm**, which calls `/api/bookings`. The server re-reads price and option
  from `site.json` (never from the model), checks the date is in the future, then inserts.
- No answer found → the bot says so and shows the human handoff card.
- Model error, timeout or rate limit → the widget shows a friendly message and the same human
  handoff card instead of a raw error (added 2026-12-07 at the user's request).

**Mobile:** the widget opens full screen below 640px (safe-area insets, `100dvh`, keyboard does
not cover the composer), cards stack to one column, date picker is touch-sized. Checked at
375×812 in the browser on every UI step (added 2026-12-07 at the user's request).

## Commit steps (small, each one runs)

1. `git init`, `.gitignore`, `CLAUDE.md`, `docs/`
2. Prompt-log hook + backfill → `ai-log/prompts.md`
3. Skills and agents
4. Next.js scaffold + theme tokens + fonts
5. Scraper → typed `site.json` + zod schema + tests + conflicts report
6. Homepage copy
7. Provider + tools + `/api/chat` + **model bake-off** (pick the NVIDIA model from results)
8. Chat widget with assistant-ui primitives, package cards, media in chat
9. Booking card + date picker + Supabase migration + `/api/bookings`
10. Human handoff card + `/api/callbacks`
11. Grounding evals + `/design-check` pass, fix what they find
12. Vercel deploy, README (run, SDK and model choice, what's missing), `ai-log/README.md`

Rough split: day 1 steps 1–6, day 2 steps 7–10, day 3 steps 11–12 and buffer.

## What I need from you

- An **NVIDIA API key** from build.nvidia.com in `.env.local` (I can't test tool calling without it).
- A **Supabase** project (free) or the OK to create one with the Supabase connector.
- A **GitHub repo** and **Vercel** account for the live link (step 12).
