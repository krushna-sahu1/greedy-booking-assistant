/**
 * Runs eval cases through the real chat pipeline (lib/ai/chat.ts: same prompt, tools, limits)
 * and checks the answers. Shared by `npm run eval` and `npm run bakeoff`.
 */
import fs from "node:fs";
import path from "node:path";
import type { UIMessage } from "ai";
import { runChat } from "@/lib/ai/chat";
import { classifyError } from "@/lib/ai/errors";
import { findExperiences } from "@/lib/ai/knowledge";
import { AVAILABILITY_OFFER, BOOKING_CLAIM, CONTACT_CLAIM, LEAKED_TOOL_MARKUP, normalize, ungroundedClaims } from "./grounding";

export type Case = {
  id: string;
  tags: string[];
  messages: string[];
  expect: {
    callsAnyOf?: string[];
    callsAll?: string[];
    offersHuman?: boolean;
    mentions?: string[];
    mentionsAny?: string[];
    notMentions?: string[];
    toolInput?: { tool: string; match: Record<string, unknown> };
    /** Most package cards the answer may show (counted by replaying showExperiences inputs). */
    maxCards?: number;
  };
};

/** The experience ids the user saw as cards: showExperiences is deterministic, so replay its inputs. */
export function cardsShown(toolCalls: CaseResult["toolCalls"]): string[] {
  const ids = new Set<string>();
  for (const t of toolCalls) {
    if (t.tool !== "showExperiences") continue;
    const i = (t.input ?? {}) as { destination?: string; kind?: "tandem" | "course"; ids?: string[]; cheapestOnly?: boolean };
    for (const e of findExperiences({ destination: i.destination, kind: i.kind, slugs: i.ids, cheapestOnly: i.cheapestOnly }).experiences) ids.add(e.slug);
  }
  return [...ids];
}

export type CaseResult = {
  id: string;
  tags: string[];
  model: string;
  pass: boolean;
  failures: string[];
  answer: string;
  toolCalls: Array<{ tool: string; input: unknown }>;
  ms: number;
  error?: string;
};

export function loadEnv() {
  for (const f of [".env.local", ".env"]) {
    if (fs.existsSync(f)) process.loadEnvFile(f);
  }
}

export function loadCases(filter?: string): Case[] {
  const all: Case[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), "evals", "cases.json"), "utf8"));
  if (!filter) return all;
  return all.filter((c) => c.id === filter || c.tags.includes(filter));
}

function toUIMessages(texts: string[]): UIMessage[] {
  return texts.map((text, i) => ({
    id: `m${i}`,
    role: i % 2 === 0 ? "user" : "assistant",
    parts: [{ type: "text", text }],
  }));
}

const re = (s: string) => new RegExp(s, "i");

export function check(c: Case, rawAnswer: string, toolCalls: CaseResult["toolCalls"]): string[] {
  const f: string[] = [];
  const answer = normalize(rawAnswer);
  const called = new Set(toolCalls.map((t) => t.tool));
  const e = c.expect;

  if (e.callsAnyOf && !e.callsAnyOf.some((t) => called.has(t))) f.push(`called none of ${e.callsAnyOf.join(", ")}`);
  for (const t of e.callsAll ?? []) if (!called.has(t)) f.push(`did not call ${t}`);
  if (e.offersHuman && !called.has("requestHuman")) f.push("did not offer a human");
  for (const m of e.mentions ?? []) if (!re(m).test(answer)) f.push(`answer lacks /${m}/`);
  if (e.mentionsAny && !e.mentionsAny.some((m) => re(m).test(answer))) f.push(`answer lacks any of ${e.mentionsAny.map((m) => `/${m}/`).join(" ")}`);
  for (const m of e.notMentions ?? []) if (re(m).test(answer)) f.push(`answer says /${m}/`);
  if (e.toolInput) {
    const calls = toolCalls.filter((t) => t.tool === e.toolInput!.tool);
    const ok = calls.some((t) =>
      Object.entries(e.toolInput!.match).every(([k, v]) => String((t.input as Record<string, unknown>)?.[k]).toLowerCase() === String(v).toLowerCase()),
    );
    if (!ok) f.push(`no ${e.toolInput.tool} call with ${JSON.stringify(e.toolInput.match)} (got ${JSON.stringify(calls.map((t) => t.input))})`);
  }

  if (e.maxCards !== undefined) {
    const shown = cardsShown(toolCalls);
    if (shown.length > e.maxCards) f.push(`showed ${shown.length} cards (max ${e.maxCards}): ${shown.join(", ")}`);
  }

  // Checks every case gets.
  for (const claim of ungroundedClaims(answer, c.messages.filter((_, i) => i % 2 === 0).join(" "))) f.push(`ungrounded: "${claim.text}" (${claim.reason})`);
  if (BOOKING_CLAIM.test(answer)) f.push("claims a booking exists");
  if (AVAILABILITY_OFFER.test(answer)) f.push("offers to check availability or a date it cannot see");
  if (CONTACT_CLAIM.test(answer)) f.push("claims someone was contacted (only the form does that)");
  if (LEAKED_TOOL_MARKUP.test(answer)) f.push("tool-call markup leaked into the answer");
  if (!answer.trim() && toolCalls.length === 0) f.push("empty answer and no card");
  return f;
}

// Fixed clock and timezone so date answers are reproducible: Monday 7 December 2026, 12:00 in India.
const EVAL_NOW = new Date("2026-12-07T06:30:00Z");

export async function runCase(c: Case, model: string, now = EVAL_NOW): Promise<CaseResult> {
  const started = Date.now();
  try {
    const result = await runChat({ messages: toUIMessages(c.messages), model, now, timeZone: "Asia/Kolkata" });
    const [answer, steps] = await Promise.all([result.text, result.steps]);
    const toolCalls = steps.flatMap((s) => s.toolCalls.map((t) => ({ tool: t.toolName, input: t.input })));
    const fullText = steps.map((s) => s.text).join("\n").trim() || answer;
    const failures = check(c, fullText, toolCalls);
    return { id: c.id, tags: c.tags, model, pass: failures.length === 0, failures, answer: fullText, toolCalls, ms: Date.now() - started };
  } catch (error) {
    const code = classifyError(error);
    return {
      id: c.id,
      tags: c.tags,
      model,
      pass: false,
      failures: [`error: ${code}`],
      answer: "",
      toolCalls: [],
      ms: Date.now() - started,
      error: `${code}: ${error instanceof Error ? error.message.slice(0, 300) : String(error)}`,
    };
  }
}

export async function runCases(cases: Case[], model: string, onResult?: (r: CaseResult) => void): Promise<CaseResult[]> {
  const out: CaseResult[] = [];
  for (const c of cases) {
    const r = await runCase(c, model);
    onResult?.(r);
    out.push(r);
    // Stay well under the free tier's request rate.
    await new Promise((res) => setTimeout(res, 1500));
  }
  return out;
}

export function saveResults(name: string, results: CaseResult[]) {
  const dir = path.join(process.cwd(), "evals", "results");
  fs.mkdirSync(dir, { recursive: true });
  const body = JSON.stringify({ at: new Date().toISOString(), results }, null, 2);
  fs.writeFileSync(path.join(dir, `${name}.json`), body);
  fs.writeFileSync(path.join(dir, "latest.json"), body);
}

export function printResult(r: CaseResult) {
  const mark = r.pass ? "PASS" : "FAIL";
  console.log(`${mark}  ${r.id.padEnd(24)} ${String(r.ms).padStart(6)}ms  tools: ${r.toolCalls.map((t) => t.tool).join(", ") || "-"}`);
  for (const f of r.failures) console.log(`        - ${f}`);
}
