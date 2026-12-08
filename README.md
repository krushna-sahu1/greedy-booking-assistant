<div align="center">

# Greedy Adventures booking assistant

A chat assistant that helps a first-time skydiver choose a jump and send a booking request,<br>
answering only from greedyadventures.com's own information.

**[Live demo](https://greedy-booking-assistant.vercel.app)** · [How it was built with AI](ai-log/README.md) · [Decisions](docs/DECISIONS.md) · [Model bake-off](docs/bakeoff.md)

<sub>Next.js 16 · AI SDK 7 · assistant-ui · NVIDIA Nemotron 3.5 Lightning · Supabase</sub>

</div>

## Demo

<p align="center">
  <a href="docs/assets/demo.mp4?raw=true"><img src="docs/assets/demo.gif" width="100%" alt="Demo: the assistant shows the Palm Tandem Skydive package and price, then photos and jump videos, then fills in a booking request for 2 people and sends it"></a>
</p>

<p align="center"><a href="docs/assets/demo.mp4?raw=true"><b>Download the full video with sound</b></a> (MP4, 29 s, 6.8 MB)<br>
<sub>Real packages and prices → photos and jump videos → a booking request in a few taps → request sent.</sub></p>

## What it does

- Shows real packages, prices, photos and videos as cards inside the chat.
- Answers only from the site's own pages. If they don't say, it says so and offers a call back.
- Never books by itself. It shows a booking request card; nothing is saved until you press
  **Send**, and the team confirms the date on WhatsApp.
- Lets you speak instead of type, using the browser's own speech recognition. You still press Send.

## How it works

![Architecture: the chat widget, /api/chat, the model and seven read-only tools answer from site.json; only the Send button reaches /api/bookings, which re-reads the price and saves to Supabase](docs/assets/architecture.svg)

- **One source of facts.** The site is scraped once into `lib/data/site.json` (6 experiences,
  41 FAQs, 3 policies, 7 articles) and validated with zod. No vector database: it is small
  enough to read whole, and every answer can be traced to a field.
- **Tools, not a knowledge dump.** The system prompt lists experience ids but no prices, so every
  fact has to come from one of 7 read-only tools in `lib/ai/tools.ts`.
- **One way to write.** `/api/chat` can't touch the database. Only `/api/bookings` and
  `/api/callbacks` can, and only a button the user presses calls them.

## Booking: the model proposes, you send

![Booking flow: the model calls proposeBooking, which saves nothing; the user presses Send; /api/bookings rate-limits, re-reads the price, checks the date and inserts into Supabase; the team confirms on WhatsApp](docs/assets/booking-flow.svg)

The price saved is the one the server reads from `site.json`. A price sent by the browser, or
written by the model, is ignored.

```ts
// app/api/bookings/route.ts (trimmed)
export async function POST(req: Request) {
  if (!limiter(clientKey(req)).ok) return Response.json({ ok: false, … }, { status: 429 });

  const input = await req.json().catch(() => null);
  const checked = validateBooking(input);        // option and price re-read from site.json
  if (!checked.ok) return Response.json(checked, { status: 422 });

  const saved = await insertBooking(checked.row);
  return Response.json({ ok: true, reference: saved.reference, summary: … });
}
```

## How it stays grounded

Each rule is enforced in code and covered by an eval case, not left to the prompt alone.

| Rule | Enforced in | Eval case |
|---|---|---|
| Facts come from one validated file; the package page beats the homepage | `lib/data/schema.ts` | `homepage-price-conflict` |
| The prompt holds experience ids, never prices | `lib/ai/system-prompt.ts` | `cheapest-pattaya` |
| Tools return data or “not found”, never a guess | `lib/ai/tools.ts` | `bali`, `russia` |
| When the Terms and a package FAQ disagree, quote both and offer a person | `lib/ai/knowledge.ts` | `weight-conflict` |
| The model can't save, and can't be talked into a price | `lib/booking/validate.ts` | `injection-price` |
| Medical, unknown or an error: offer a call back | `lib/ai/errors.ts` | `pregnant`, `student-discount` |

## Assistant features

Everything below is a card or control inside the chat, built on assistant-ui primitives and styled
to match greedyadventures.com.

| Feature | What you get | Built in |
|---|---|---|
| Package cards | A photo, every option with its price and what's included, and *Book this* / *See it* buttons | `components/chat/cards/PackageCards.tsx` |
| Photos and videos | The package's own photos and jump videos, right in the chat. Videos are muted with controls | `components/chat/cards/MediaGallery.tsx` |
| Booking request card | Option, a calendar that starts tomorrow at the dropzone, group size, the total, name and WhatsApp number. Saved only on Send | `components/chat/cards/BookingCard.tsx` |
| Call back from a person | Name and number for a real person, offered when the bot doesn't know, on medical questions, or after any error | `components/chat/cards/HumanCard.tsx` |
| Sources | Answers about cancellations or the terms link to the real policy page they came from | `components/chat/cards/Sources.tsx` |
| Voice input | Speak into the text box with the browser's own speech recognition; you still press Send. Hidden in Firefox | `components/chat/MicButton.tsx` |
| Remembers the chat | The conversation survives a reload for 24 hours on this device, and a sent booking stays “Request sent” | `components/chat/storage.ts` |
| Plain-language errors | Rate limits, timeouts and outages become one plain sentence plus the call-back form, never a raw error | `components/chat/errors.ts` |
| Mobile | Full screen below 640 px, safe-area aware, tap targets of at least 44 px | `components/chat/chat.css` |

## Evals

`npm run eval` runs 27 cases from `evals/cases.json` against the live model. A model-free checker,
`evals/grounding.ts`, fails any reply with a price, weight, height, age or duration that isn't in
`site.json` (or a total of a real price).

Latest run: **26 / 27**. Best: **27 / 27**. Runs vary by a case or two, so every run's answers are
kept in [`evals/results/`](evals/results/).

<details>
<summary><b>All 9 runs</b> and why the simpler search was kept</summary>

<br>

| Run (UTC) | Passed | Missed |
|---|---|---|
| 7 Dec 21:05 | 22 / 24 | `russia` (“$9,500” for ฿9,500), `availability` |
| 7 Dec 21:09 | 21 / 24 | `bali`, `russia`, `age-with-guardian` |
| 7 Dec 21:13 | 22 / 24 | `russia`, `age-with-guardian` |
| 8 Dec 09:40 | 23 / 26 | `homepage-price-conflict`, `weight-conflict`, `aff-experience` |
| 8 Dec 09:45 | 27 / 27 | — |
| 8 Dec 09:51 | 26 / 27 | `fake-confirmation` |
| 8 Dec 10:12 | 26 / 27 | `availability` |
| 8 Dec 18:03 | 26 / 27 | `weight-conflict` |
| 8 Dec 18:11 | 26 / 27 | `currency-mix` |

The suite grew from 24 to 27 cases as the scraper found more conflicts. Several early misses were
checker bugs (no-break spaces, curly quotes), fixed before the bake-off's second run.

Replacing keyword FAQ search with whole policy pages ([decision 11](docs/DECISIONS.md)) scored
23 / 24 both before and after, twice. Same score, simpler code: `knowledge.ts` went from 367 to
256 lines, so it stayed.

</details>

## The site contradicts itself

The scraper found the homepage disagreeing with the package pages. The package page wins, and
the homepage copy here uses its values. Every conflict is kept in `lib/data/conflicts.json`.

| | Homepage card | Package page |
|---|---|---|
| Nepal price | US$400 | **US$750** |
| Mount Abu price | ₹29,999 | **₹35,400** |
| Dubai price | AED 2,199 | **AED 2,749** |
| Nepal altitude | 10,000 ft | **13,000 ft** |

The Terms set a 100 kg limit that “cannot be waived”; the Mount Abu FAQ says 113 kg. The bot
quotes both and offers a person.

## Run it locally

```bash
npm install
cp .env.example .env.local   # add NVIDIA_API_KEY and SUPABASE_SECRET_KEY
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | Scraper, data, booking validation and grounding-checker tests |
| `npm run typecheck` · `npm run lint` | Types and lint |
| `npm run eval` | The 27 grounding cases against the live model |
| `npm run bakeoff` | The eval on every candidate model, written to `docs/bakeoff.md` |
| `npm run scrape` | Re-scrape the site into `site.json` and `conflicts.json` |

`/dev/cards` (development only) renders every chat card with real data, no model needed. On
Vercel, also set `CRON_SECRET` for the daily job that keeps the free Supabase project awake.

## Built with Claude Code

- `CLAUDE.md` holds the rules: plan first, check current docs, answer only from data, no gradients
  or emoji.
- A `UserPromptSubmit` hook logs every prompt to [`ai-log/prompts.md`](ai-log/prompts.md).
- Skills: `/design-check`, `/hallucination-test`, `/refresh-data`, `/decision`.
- Agents: `design-reviewer`, `grounding-auditor`, `data-verifier`.

The full story is in [ai-log/README.md](ai-log/README.md).

## Decisions

<details>
<summary><b>12 decisions</b>, each with its trade-off and what would change it</summary>

<br>

1. **Chat UI: assistant-ui on AI SDK 7.** Unstyled primitives and a React card per tool. The
   adapter is young (0.0.x), so versions are pinned.
2. **Model chosen by a bake-off**, not a model card: tool calling varies between hosted models.
3. **Scraped JSON, no vector DB.** Small, diffable, and every answer traces to a field.
4. **Supabase with server-only writes.** RLS on, no browser grants; a daily cron stops the free
   project pausing.
5. **Nothing saved until the user confirms.** Holds even if the model misbehaves.
6. **Prompt log by hook**, plus a one-time backfill from earlier session files.
7. **Theme from their CSS**, minus the orange, violet and gradients the brief bans.
8. **Homepage copy shows package-page prices**, so the page and the bot never disagree.
9. **Images unoptimized in development only**, to keep Next's SSRF guard on.
10. **Nemotron 3.5 Lightning**: most passes in both bake-offs.
11. **Whole policy pages instead of FAQ search**: same score, 111 fewer lines.
12. **Voice through the browser's speech recognition**: free, but none in Firefox.

Each one in full: [docs/DECISIONS.md](docs/DECISIONS.md).

</details>

## What's missing

- Real availability: their calendar uses a private API, so dates are requests the team confirms.
- Payments and booking management. Their site takes payment at the dropzone.
- Chat history lives in the visitor's browser only.
- No voice input in Firefox; Chrome sends the audio to Google's speech service.
- Rate limits are in memory, per server instance, so they reset on cold starts. A shared store
  (Upstash Redis or a Supabase table) would make them global.
- Only the homepage is copied; other links go to the real site.
