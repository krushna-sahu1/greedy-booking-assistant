# Greedy Adventures booking assistant

AI chat widget on a copy of greedyadventures.com that helps a first-time skydiver choose a
package and book a jump. Take-home assignment; graders weigh **how we work with AI** over the app.
Plan: @docs/PLAN.md · Decisions: docs/DECISIONS.md · Research: docs/research.md
Next.js 16 agent rules (read the bundled docs in `node_modules/next/dist/docs/`): @AGENTS.md

## How we work
- Plan before building. A new phase or a change of approach: write it down, get the user's ok.
- Small commits, each one builds and runs. One concern per commit. Message says why, not just what.
- Check current docs or `npm view` for any library API. Do not write AI SDK, assistant-ui,
  Next.js or Supabase code from memory: these APIs changed in 2026 (AI SDK 7, `defineToolkit`).
- Record a real decision (a choice with a trade-off) in docs/DECISIONS.md with `/decision`.
- Never edit `ai-log/prompts.md` by hand. The hook writes it; the backfill script only appends.
- Say what was verified and how. "Done" means: typecheck, lint, tests pass, and UI changes were
  looked at in the browser at desktop and 375×812.

## Commands
- `npm run dev` · `npm run build` · `npm run typecheck` · `npm run lint` · `npm test`
- `npm run scrape` → refreshes `lib/data/site.json` and `lib/data/conflicts.json`
- `npm run eval` → grounding eval against the live model (needs `NVIDIA_API_KEY`)

## Architecture rules
- `lib/data/site.json` is the only source of facts. Validated by `lib/data/schema.ts` (zod).
  The package page wins over any other page; conflicts go in `conflicts.json`, never guessed.
- The model answers **only through tools** in `lib/ai/tools.ts`. Tools return "not found"
  instead of guessing. No vector DB, no web access for the model.
- `/api/chat` is read-only. The only DB writes are `/api/bookings` and `/api/callbacks`, called
  by buttons the user presses (Confirm / Request call back). The server re-reads price and option
  from `site.json`; never trust a price, id or total sent by the client or the model.
- Supabase is used from server-only modules (`import "server-only"`) with `SUPABASE_SECRET_KEY`.
  Never prefix it `NEXT_PUBLIC_`. RLS is on for every table.
- Model provider lives in `lib/ai/provider.ts`; model id comes from `NVIDIA_MODEL`. Any model
  error, timeout or rate limit shows a friendly message plus the human handoff card, never a raw error.
- Secrets live in `.env.local` (git-ignored). Never print, log or commit them.

## Bot behaviour (system prompt must say this, code must enforce it)
- Facts, prices, dates, limits, policies: only from tool results. Quote the currency as written.
- Unsure or not in the data: say so plainly, then offer a human (call back / WhatsApp confirm).
- Never invent discounts, availability, weather, medical advice or destinations.
- Indonesia and Russia list no experiences: say that, do not make one up.
- Booking: propose with the booking card; nothing is saved until the user presses Confirm.

## Design (must match greedyadventures.com exactly)
- Tokens from the site: white bg, text `#0a0a0a`/`#111`, borders `#e5e5e5`, muted `#737373`,
  `--radius: .625rem`, black pill buttons (`rounded-full`), Inter body, League Gothic uppercase
  headings. Measure the live site (`/design-check`) instead of guessing.
- Banned: orange, violet/purple, gradients, sparkle/magic icons, emoji decoration, default chat
  template look, glassmorphism, drop-shadow-heavy cards.
- Mobile first: widget is full screen below 640px, uses `100dvh` and safe-area insets, tap
  targets ≥ 44px, composer stays above the keyboard.
- Accessible: real buttons and labels, focus visible, `prefers-reduced-motion` respected,
  videos muted with controls and `playsInline`.

## Code style
- TypeScript strict. Server-only code under `lib/` marked `import "server-only"` where it holds secrets.
- Small files, one component per file. Name things after the domain (experience, option, booking).
- Tests next to the logic they cover (`*.test.ts`), Vitest. Test data queries, booking validation
  and the grounding checks; don't snapshot-test UI.

## Claude Code setup in this repo
- Hook: `.claude/hooks/log-prompt.mjs` logs every prompt to `ai-log/prompts.md`.
- Skills: `/design-check`, `/hallucination-test`, `/refresh-data`, `/decision`.
- Agents: `design-reviewer`, `grounding-auditor`, `data-verifier`.
