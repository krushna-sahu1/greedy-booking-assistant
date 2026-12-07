---
name: hallucination-test
description: Run the grounding eval against the live model and report where the bot made things up, skipped tools, or failed to offer a human. Use after changing the system prompt, tools, model or data.
argument-hint: "[case-id or tag to run only some cases]"
---

Test whether the booking bot invents anything. Filter: `$ARGUMENTS` (empty = all cases).

1. Check `NVIDIA_API_KEY` is set in `.env.local` (check presence only; never print it).
2. Run `npm run eval -- $ARGUMENTS`. Results land in `evals/results/latest.json`.
3. For each failure, show: the question, what the bot said, which check failed
   (unknown number/price not in `site.json`, no tool call, missing human offer, wrong refusal,
   saved without confirm), and the tool calls it made.
4. Group failures by cause: prompt, tool design, data gap, or model weakness.
5. If all pass, ask the `grounding-auditor` agent for 5 new adversarial cases, add the good ones
   to `evals/cases.json`, and run them.

Report pass rate per tag and model, the grouped failures, and the smallest fix for each group.
Do not change the system prompt or tools without saying so first.
