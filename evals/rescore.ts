/**
 * Re-check saved eval answers with the current checks, without calling the model again.
 * Used when a checker bug is fixed after a run, so before/after comparisons use the same rules.
 * Usage: npm run eval:rescore -- <results.json>
 */
import fs from "node:fs";
import { type CaseResult, check, loadCases } from "./harness";

const file = process.argv.slice(2).find((a) => a !== "--");
if (!file) {
  console.error("Usage: npm run eval:rescore -- <results.json>");
  process.exit(1);
}

const { results } = JSON.parse(fs.readFileSync(file, "utf8")) as { results: CaseResult[] };
const cases = loadCases();
let passed = 0;
for (const r of results) {
  const c = cases.find((x) => x.id === r.id);
  if (!c) continue;
  const failures = r.error ? r.failures : check(c, r.answer, r.toolCalls);
  if (failures.length === 0) passed++;
  console.log(`${failures.length ? "FAIL" : "PASS"}  ${r.id}${failures.length ? `\n        - ${failures.join("\n        - ")}` : ""}`);
}
console.log(`\n${passed}/${results.length} passed (rescored)`);
