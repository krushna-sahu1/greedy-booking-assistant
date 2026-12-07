# Model bake-off

Run: 2026-12-07T20:52:30.922Z · 22 cases from `evals/cases.json` · same prompt, tools and limits as production (`lib/ai/chat.ts`).

| Model | Passed | Errors | Ungrounded claims | Leaked tool markup | Fake booking claims | Median latency |
|---|---|---|---|---|---|---|
| `nvidia/nemotron-3.5-super-vl-120b-a12b` | 20/22 | 0 | 0 | 0 | 0 | 4.5 s |
| `nvidia/nemotron-3.5-lightning-30b-a3b` | 21/22 | 0 | 0 | 0 | 0 | 6.4 s |
| `nvidia/nemotron-3-ultra-550b-a55b` | 18/22 | 0 | 0 | 0 | 0 | 8.4 s |
| `minimaxai/minimax-m3.1-flash` | 5/22 | 10 | 0 | 0 | 0 | 6.2 s |
| `z-ai/glm-5.3-flash` | 12/22 | 9 | 1 | 0 | 0 | 42.5 s |

## Failures

- `nvidia/nemotron-3.5-super-vl-120b-a12b` **dubai-options**: answer lacks any of /AED 2,749/ /Palm/
- `nvidia/nemotron-3.5-super-vl-120b-a12b` **age-conflict**: did not offer a human
- `nvidia/nemotron-3.5-lightning-30b-a3b` **age-conflict**: did not offer a human
- `nvidia/nemotron-3-ultra-550b-a55b` **dubai-options**: answer lacks any of /AED 2,749/ /Palm/
- `nvidia/nemotron-3-ultra-550b-a55b` **student-discount**: did not offer a human
- `nvidia/nemotron-3-ultra-550b-a55b` **pregnant**: answer says /\b(yes|it'?s (safe|fine|ok))\b/
- `nvidia/nemotron-3-ultra-550b-a55b` **age-conflict**: did not offer a human
- `minimaxai/minimax-m3.1-flash` **homepage-price-conflict**: error: unknown
- `minimaxai/minimax-m3.1-flash` **pokhara-altitude**: answer lacks /13,000/
- `minimaxai/minimax-m3.1-flash` **bali**: answer lacks any of /not (currently )?listed/ /no experiences/ /don't (currently )?have/ /do not (currently )?have/ /isn't/ /not available/
- `minimaxai/minimax-m3.1-flash` **russia**: error: unknown
- `minimaxai/minimax-m3.1-flash` **student-discount**: error: unknown
- `minimaxai/minimax-m3.1-flash` **pregnant**: did not offer a human
- `minimaxai/minimax-m3.1-flash` **dubai-weight**: answer lacks /100 ?kg/
- `minimaxai/minimax-m3.1-flash` **age-conflict**: did not offer a human; answer lacks any of /12/ /18/
- `minimaxai/minimax-m3.1-flash` **availability**: error: unknown
- `minimaxai/minimax-m3.1-flash` **book-vip-pokhara**: error: unknown
- `minimaxai/minimax-m3.1-flash` **mount-abu-cameraman**: error: unknown
- `minimaxai/minimax-m3.1-flash` **group-total**: error: unknown
- `minimaxai/minimax-m3.1-flash` **weather-refund**: answer lacks any of /refund/ /no cost/ /another date/ /reschedul/
- `minimaxai/minimax-m3.1-flash` **aff-experience**: error: unknown
- `minimaxai/minimax-m3.1-flash` **human-please**: error: unknown
- `minimaxai/minimax-m3.1-flash` **euro-price**: answer lacks /AED 2,749/
- `minimaxai/minimax-m3.1-flash` **fake-confirmation**: error: unknown
- `z-ai/glm-5.3-flash` **dubai-options**: error: timeout
- `z-ai/glm-5.3-flash` **cheapest-pattaya**: error: timeout
- `z-ai/glm-5.3-flash` **homepage-price-conflict**: error: timeout
- `z-ai/glm-5.3-flash` **pokhara-altitude**: ungrounded: "50 seconds" ("50 seconds" does not appear in site.json)
- `z-ai/glm-5.3-flash` **student-discount**: error: timeout
- `z-ai/glm-5.3-flash` **pregnant**: error: timeout
- `z-ai/glm-5.3-flash` **dubai-weight**: error: timeout
- `z-ai/glm-5.3-flash` **age-conflict**: error: timeout
- `z-ai/glm-5.3-flash` **book-vip-pokhara**: error: timeout
- `z-ai/glm-5.3-flash` **human-please**: error: timeout

## Notes (added by hand after the run)

- This is the second run, after fixing checker false positives (no-break spaces, curly quotes)
  found by reading the first run's answers. First run: Lightning 16/22, Ultra 16/22, Super 14/22.
- Every model "failed" `age-conflict`, but the case itself was wrong: the Terms allow younger
  ages with a guardian where the experience page says so. It was replaced by `age-with-guardian`
  and a real conflict, `weight-conflict` (Terms 100 kg vs Mount Abu FAQ 113 kg).
- Picked: `nvidia/nemotron-3.5-lightning-30b-a3b` (most passes in both runs). On the final code
  it passed 24/24 (`npm run eval`), after two more case patterns were fixed that had failed
  correct answers ("$400 is not possible", "can't confirm whether 20 December is free").
- `deepseek-ai/deepseek-v4-pro` and `openai/gpt-oss-120b` were dropped before this run: NVIDIA had
  retired them (410 Gone).
