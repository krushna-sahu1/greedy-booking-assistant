# Greedy Adventures booking assistant

A chat assistant on a copy of the greedyadventures.com homepage. It helps a first-time skydiver
pick a package and send a booking request, answering only from the site's own information.

- Live demo: https://greedy-booking-assistant.vercel.app
- How this was built with AI: [ai-log/](ai-log/README.md) (every prompt, the rules, agents and skills)
- Plan and decisions: [docs/PLAN.md](docs/PLAN.md), [docs/DECISIONS.md](docs/DECISIONS.md)

## Run it

```bash
npm install
cp .env.example .env.local   # add NVIDIA_API_KEY (build.nvidia.com) and SUPABASE_SECRET_KEY
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | Unit tests: scraper, data invariants, search, booking validation, grounding checker |
| `npm run typecheck` / `npm run lint` | Types and lint |
| `npm run scrape` | Re-scrape the site into `lib/data/site.json` and `conflicts.json` |
| `npm run eval` | Grounding eval against the live model (22 adversarial cases) |
| `npm run bakeoff` | Run the eval on every candidate model, write `docs/bakeoff.md` |

`/dev/cards` (development only) renders every chat card with real data, no model needed.

## How it works

```
greedyadventures.com ──scrape──▶ lib/data/site.json (zod-validated, + conflicts.json)
                                        │
user ─▶ chat widget ─▶ /api/chat ─▶ model ─▶ tools (read-only lookups over site.json)
          │                                   └─▶ cards: packages, photos/videos, booking, call-back
          └─ Confirm / Call me back ─▶ /api/bookings, /api/callbacks ─▶ Supabase
```

- **Answers only from their information.** The model gets tools, not a knowledge dump: the
  system prompt lists experience ids but no prices, so every fact has to come from a tool result.
  Policies are short, so the bot reads the whole page (`getPolicy`); package FAQs come with the
  package. If neither says it, the prompt says to say so and offer a person.
- **Nothing is saved until the user sends it, and it is a request.** The model can only show a
  booking request card, which asks for a WhatsApp number and says the team confirms the date on
  WhatsApp. `/api/bookings` is called by the Send button, and it re-reads the option and price from
  `site.json`; a price sent by the browser is ignored.
- **When unsure, a human.** `requestHuman` shows a call-back form. Model errors and rate limits
  show a friendly message with the same form.
- **Speak instead of typing.** A mic button in the text box uses the browser's own speech
  recognition (Web Speech API, free). Words appear in the text box as you speak; you still press
  Send. Browsers without it (Firefox) get no button. See docs/DECISIONS.md #12.
- **Theme.** Tokens are taken from their stylesheet (ink `#111`, line `#e7e7e7`, League Gothic
  headings, pill buttons). The homepage is rebuilt from the scraped data with their class names.

## Choices

**Chat SDK: [assistant-ui](https://github.com/assistant-ui/assistant-ui) (MIT) on the Vercel AI SDK 7.**
It gives unstyled primitives (thread, message, composer) and lets each tool render its own React
card, which is exactly what package and booking cards need, while we own every pixel of the
styling. Vercel's AI Elements says it is deprecated in favour of shadcn/ui as of November 2026;
CopilotKit is strong but brings its own runtime and styling layer. Risk: the AI SDK 7 adapter is
young (0.0.x), so versions are pinned and we use only the stable primitives.

**Model: `nvidia/nemotron-3.5-lightning-30b-a3b` on NVIDIA's free hosted API, chosen by a
bake-off.** Every candidate ran the same 22-24 adversarial cases through the production prompt
and tools ([docs/bakeoff.md](docs/bakeoff.md)). Lightning passed the most in both runs (16/22,
then 21/22 next to 20/22 for Nemotron Super) with no invented numbers in the second run, and
24/24 on the final code. Super was slightly faster (median 4.5 s vs 6.4 s); accuracy decided it.
Two candidates picked from docs pages (DeepSeek V4 Pro, gpt-oss-120b) had been retired by NVIDIA
(410 Gone), GLM 5.3 Flash timed out at about 50 s per answer, and MiniMax M3.1 errored on most
cases. The model id is the `NVIDIA_MODEL` env var, so switching is a config change.

**Data: scraped JSON, no vector DB.** Six experiences, 41 FAQs, three policies and seven
articles fit in one file. Small enough that the bot reads whole policy pages instead of
searching them (see docs/DECISIONS.md #11), and every answer can be traced to a field.

**Database: Supabase**, written only from the server with the secret key; RLS on, no browser
grants. A daily Vercel cron (the Hobby plan maximum) keeps the free project from pausing; it
needs `CRON_SECRET` set in Vercel.

## Data notes

The scraper found contradictions on the live site, kept in `lib/data/conflicts.json`: the
homepage cards show lower "From" prices than the package pages (Nepal US$400 vs $750, Mount Abu
₹29,999 vs ₹35,400, Dubai AED 2,199 vs AED 2,749) and Nepal at 10,000 ft vs 13,000 ft. The
package page is treated as the source of truth.

The Terms say tandem jumps "carry a 100 kg weight limit… it cannot be waived", while the Mount Abu
FAQ says "Maximum weight is 113 kg" with surcharges. Every experience lookup returns the Terms'
participation rules next to the package's FAQs, and the bot is told to quote both and offer a
person. (An earlier note here said the age rules conflict. They don't: the Terms set 18+ but say
younger ages with a guardian are set per experience, which is what Mount Abu's 12+ is.)

## What's missing

- Real availability: their calendar loads it from a private API, so dates are requests that the
  team confirms on WhatsApp, as on their site.
- Payments and booking management (their site takes payment at the dropzone).
- Conversations are kept only in the visitor's browser (localStorage), not on the server.
- Voice input depends on the browser: none in Firefox, and Chrome sends the audio to Google's
  speech service. A self-hosted model (e.g. Whisper) would work everywhere but is not free to run.
- **Rate limiting is in memory, per server instance.** `lib/rate-limit.ts` caps each IP (20 chat
  requests a minute, 5 bookings or call-backs per 10 minutes) to protect the free model credits,
  but on Vercel every function instance keeps its own counts and they reset on cold starts, so a
  determined client can exceed it. A shared store (e.g. Upstash Redis or a Supabase table) would
  make it global.
- Only the homepage is copied; other links go to the real site.
