---
name: design-check
description: Compare a page of our app against the live greedyadventures.com theme (computed styles, screenshots at desktop and mobile, banned patterns). Use after any UI change.
argument-hint: "[our-url, default http://localhost:3000] [reference-url, default https://greedyadventures.com]"
---

Check that our UI matches greedyadventures.com. Ours: `$0` (default `http://localhost:3000`).
Reference: `$1` (default `https://greedyadventures.com`). Measure, don't eyeball.

1. Make sure the dev server is running (`npm run dev`); start it with the browser preview if not.
2. In the built-in browser, open the reference and ours. On each, run the probe in
   [probe.js](probe.js) with the JavaScript tool and keep the JSON it returns.
3. Diff the two results: fonts (family, weight, size, letter-spacing, text-transform of h1/h2/body),
   colours (text, bg, border, muted), radii, button styles. List every mismatch with both values.
4. Screenshot both at desktop width and at 375×812 (resize, then reset to desktop afterwards).
   With the chat widget open, check on mobile: full screen, composer visible, nothing cut off,
   tap targets at least 44px.
5. Grep our code for banned patterns: `gradient`, `orange`, `violet`, `purple`, `fuchsia`,
   `Sparkle`, `Wand`, `shadow-2xl`, `backdrop-blur`, emoji in UI strings.
6. Hand the measurements to the `design-reviewer` agent if the diff is large or unclear.

Report: a short table of mismatches (property, ours, theirs, file to fix), the banned-pattern hits,
and a one-line verdict. Do not fix anything unless asked.
