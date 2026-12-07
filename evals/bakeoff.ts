/**
 * Pick the NVIDIA model by results, not by model cards: run every eval case on each candidate
 * and write a comparison to docs/bakeoff.md.
 * Usage: npm run bakeoff [-- <case-id or tag>]
 */
import fs from "node:fs";
import { CANDIDATE_MODELS } from "@/lib/ai/provider";
import { type CaseResult, loadCases, loadEnv, printResult, runCases, saveResults } from "./harness";

loadEnv();
if (!process.env.NVIDIA_API_KEY) {
  console.error("NVIDIA_API_KEY is not set (.env.local).");
  process.exit(1);
}

const filter = process.argv[2];
async function main() {
  const cases = loadCases(filter);
  const all: CaseResult[] = [];

  for (const model of CANDIDATE_MODELS) {
    console.log(`\n=== ${model} (${cases.length} cases)`);
    const results = await runCases(cases, model, printResult);
    saveResults(`bakeoff-${model.replace(/[^a-z0-9]+/gi, "_")}`, results);
    all.push(...results);
  }

  const median = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)] ?? 0;
  };

  const rows = CANDIDATE_MODELS.map((model) => {
    const rs = all.filter((r) => r.model === model);
    const ok = rs.filter((r) => !r.error);
    return {
      model,
      passed: rs.filter((r) => r.pass).length,
      total: rs.length,
      errors: rs.filter((r) => r.error).length,
      ungrounded: rs.reduce((n, r) => n + r.failures.filter((f) => f.startsWith("ungrounded")).length, 0),
      leakedMarkup: rs.filter((r) => r.failures.some((f) => f.includes("markup"))).length,
      bookingClaims: rs.filter((r) => r.failures.includes("claims a booking exists")).length,
      medianMs: median(ok.map((r) => r.ms)),
    };
  });

  const table = [
    "| Model | Passed | Errors | Ungrounded claims | Leaked tool markup | Fake booking claims | Median latency |",
    "|---|---|---|---|---|---|---|",
    ...rows.map((r) => `| \`${r.model}\` | ${r.passed}/${r.total} | ${r.errors} | ${r.ungrounded} | ${r.leakedMarkup} | ${r.bookingClaims} | ${(r.medianMs / 1000).toFixed(1)} s |`),
  ].join("\n");

  const failures = all
    .filter((r) => !r.pass)
    .map((r) => `- \`${r.model}\` **${r.id}**: ${r.failures.join("; ")}`)
    .join("\n");

  const md = [
    "# Model bake-off",
    "",
    `Run: ${new Date().toISOString()} · ${cases.length} cases from \`evals/cases.json\`${filter ? ` (filter: ${filter})` : ""} · same prompt, tools and limits as production (\`lib/ai/chat.ts\`).`,
    "",
    table,
    "",
    "## Failures",
    "",
    failures || "None.",
    "",
  ].join("\n");
  fs.writeFileSync("docs/bakeoff.md", md);
  console.log(`\n${table}\n\nWrote docs/bakeoff.md`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
