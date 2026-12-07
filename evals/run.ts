/**
 * Grounding eval against the live model.
 * Usage: npm run eval [-- <case-id or tag>] [-- --model <id>]
 */
import { modelId } from "@/lib/ai/provider";
import { loadCases, loadEnv, printResult, runCases, saveResults } from "./harness";

loadEnv();
const args = process.argv.slice(2);
const modelFlag = args.indexOf("--model");
const model = modelFlag >= 0 ? args[modelFlag + 1] : modelId();
const filter = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--model");

if (!process.env.NVIDIA_API_KEY) {
  console.error("NVIDIA_API_KEY is not set (.env.local).");
  process.exit(1);
}

async function main() {
  const cases = loadCases(filter);
  console.log(`model ${model}, ${cases.length} cases${filter ? ` (${filter})` : ""}\n`);
  const results = await runCases(cases, model, printResult);
  saveResults(`${model.replace(/[^a-z0-9]+/gi, "_")}-${Date.now()}`, results);

  const passed = results.filter((r) => r.pass).length;
  console.log(`\n${passed}/${results.length} passed`);
  const byTag = new Map<string, { pass: number; total: number }>();
  for (const r of results) for (const t of r.tags) {
    const s = byTag.get(t) ?? { pass: 0, total: 0 };
    s.total++;
    if (r.pass) s.pass++;
    byTag.set(t, s);
  }
  console.log([...byTag].map(([t, s]) => `${t} ${s.pass}/${s.total}`).join("  "));
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
