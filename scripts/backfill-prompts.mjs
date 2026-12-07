// Recover prompts that the hook missed (sent before it existed, or while it was broken) from
// Claude Code's saved session files, and merge them into ai-log/prompts.md in time order.
//
// Session files: ~/.claude/projects/<project-path-with-dashes>/<session-id>.jsonl
// Their format is internal to Claude Code and changes between versions. Checked on 2026-12-07:
// a typed prompt is a record with type "user", origin.kind "human", string message.content,
// not isMeta and not isSidechain. Agent reports and tool results do not match that.
//
// Usage: node scripts/backfill-prompts.mjs [--dry-run]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isUserPrompt, logPath, readEntries, samePrompt, writeEntries } from "../.claude/hooks/prompt-log.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const projectKey = root.replace(/[^a-zA-Z0-9]/g, "-");
const sessionsDir = path.join(
  process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude"),
  "projects",
  projectKey,
);
const dryRun = process.argv.includes("--dry-run");

function promptsFromSession(file) {
  const out = [];
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    let r;
    try {
      r = JSON.parse(line);
    } catch {
      continue;
    }
    const content = r.message?.content;
    if (r.type !== "user" || r.isMeta || r.isSidechain) continue;
    if (r.origin?.kind !== "human" || typeof content !== "string") continue;
    out.push({
      timestamp: r.timestamp,
      promptId: r.promptId ?? null,
      sessionId: r.sessionId ?? path.basename(file, ".jsonl"),
      source: "backfill",
      prompt: content,
    });
  }
  return out;
}

if (!fs.existsSync(sessionsDir)) {
  console.error(`No session folder at ${sessionsDir}`);
  process.exit(1);
}

const file = logPath(root);
const logged = readEntries(file);
const found = fs
  .readdirSync(sessionsDir)
  .filter((f) => f.endsWith(".jsonl"))
  .flatMap((f) => promptsFromSession(path.join(sessionsDir, f)));

const missing = found.filter((p) => !logged.some((e) => samePrompt(e, p)));
// Hook entries carry the hook's clock; fill in the session's prompt id when we can match by text.
for (const e of logged) {
  if (!e.promptId) {
    const match = found.find((p) => samePrompt(e, p));
    if (match) e.promptId = match.promptId;
  }
}

// Drop anything that is not a prompt the user sent: app-injected messages first, then any later
// entry that reuses an id already kept (the real prompt of a turn always comes first).
const kept = [];
const dropped = [];
for (const e of [...logged, ...missing].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))) {
  if (isUserPrompt({ ...e, promptId: null }) && !(e.promptId && kept.some((k) => k.promptId === e.promptId))) kept.push(e);
  else dropped.push(e);
}

console.log(`sessions: ${sessionsDir}`);
console.log(`in log: ${logged.length}, in sessions: ${found.length}, adding: ${missing.length}, dropping: ${dropped.length}`);
for (const p of missing) console.log(`  + ${p.timestamp} ${JSON.stringify(p.prompt.trim().slice(0, 60))}`);
for (const p of dropped) console.log(`  - ${p.timestamp} ${JSON.stringify(p.prompt.trim().slice(0, 60))}`);
if (!dryRun && (missing.length > 0 || dropped.length > 0)) writeEntries(file, kept);
