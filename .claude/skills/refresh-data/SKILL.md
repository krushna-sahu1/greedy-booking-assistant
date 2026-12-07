---
name: refresh-data
description: Re-scrape greedyadventures.com into lib/data/site.json, validate it, and show what changed. Use when the site may have changed or the scraper was edited.
disable-model-invocation: true
---

1. Run `npm run scrape`. It must exit 0; a zod validation error means the site layout changed:
   show the failing path and the page it came from.
2. Show `git diff --stat lib/data/` and summarise real changes: new or removed experiences,
   price changes, new FAQs, media added or removed. Ignore reordering.
3. Show `lib/data/conflicts.json` and say which conflicts are new.
4. Run `npm test -- lib/data` and the eval tag `data` (`npm run eval -- data`).
5. For anything surprising, ask the `data-verifier` agent to check it against the live page.

Do not commit; report and let the user decide.
