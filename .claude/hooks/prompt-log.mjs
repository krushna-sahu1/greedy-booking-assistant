// Shared by the UserPromptSubmit hook (log-prompt.mjs) and scripts/backfill-prompts.mjs.
// Format of ai-log/prompts.md: one entry per prompt, prompt text verbatim in a fenced block.
import fs from "node:fs";
import path from "node:path";

const HEADER = `# Prompt log

Every prompt sent to Claude Code in this project, in order and unedited.
Written by \`.claude/hooks/log-prompt.mjs\` (UserPromptSubmit hook). Prompts sent before the hook
existed were recovered from Claude Code's saved session files by \`scripts/backfill-prompts.mjs\`.
The desktop app wraps pasted text in \`<pasted_content>\` tags; they are kept as sent.
`;

const ENTRY_RE =
  /^## \d+ · (\S+)\n<!-- prompt-id: (\S*) session: (\S*) source: (\S+) -->\n\n(`{3,})text\n([\s\S]*?)\n\5$/gm;

export function logPath(root) {
  return path.join(root, "ai-log", "prompts.md");
}

export function readEntries(file) {
  if (!fs.existsSync(file)) return [];
  const md = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  return [...md.matchAll(ENTRY_RE)].map((m) => ({
    timestamp: m[1],
    promptId: m[2] || null,
    sessionId: m[3] || null,
    source: m[4],
    prompt: m[6],
  }));
}

function fenceFor(text) {
  const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map((m) => m[0].length));
  return "`".repeat(longest + 1);
}

function formatEntry(e, n) {
  const fence = fenceFor(e.prompt);
  return `## ${n} · ${e.timestamp}\n<!-- prompt-id: ${e.promptId ?? ""} session: ${e.sessionId ?? ""} source: ${e.source} -->\n\n${fence}text\n${e.prompt}\n${fence}\n`;
}

export function writeEntries(file, entries) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const body = entries.map((e, i) => formatEntry(e, i + 1)).join("\n");
  fs.writeFileSync(file, `${HEADER}\n${body}`, "utf8");
}

export function appendEntry(file, entry) {
  const existing = readEntries(file);
  if (existing.length === 0) return writeEntries(file, [entry]);
  fs.appendFileSync(file, `\n${formatEntry(entry, existing.length + 1)}`, "utf8");
}

// The UserPromptSubmit hook also fires for text the app injects into the conversation: reports
// from subagents, background-task notifications, CI and session events. Those reuse the prompt id
// of the user's turn they arrive in, and they come wrapped in these tags. Neither is a prompt the
// user sent, so neither belongs in the log. (Found 2026-12-07 when a subagent report was logged.)
const INJECTED = /^\s*(<agent-message\b|<task-notification\b|<side-sessions-event\b|<ci-monitor-event\b|\[SYSTEM NOTIFICATION)/;

export function isUserPrompt(entry, logged = []) {
  if (INJECTED.test(entry.prompt)) return false;
  if (entry.promptId && logged.some((e) => e !== entry && e.promptId === entry.promptId)) return false;
  return true;
}

// Same prompt if the ids match, or (when either id is missing) same text within two minutes.
export function samePrompt(a, b) {
  if (a.promptId && b.promptId) return a.promptId === b.promptId;
  const dt = Math.abs(Date.parse(a.timestamp) - Date.parse(b.timestamp));
  return a.prompt === b.prompt && dt < 120_000;
}
