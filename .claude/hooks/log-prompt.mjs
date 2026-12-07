// UserPromptSubmit hook: append the submitted prompt, verbatim, to ai-log/prompts.md.
// Prints nothing (stdout on exit 0 would be injected into Claude's context) and always exits 0,
// so a logging problem can never block a prompt. Errors go to ai-log/.hook-errors.log.
import fs from "node:fs";
import path from "node:path";
import { appendEntry, isUserPrompt, logPath, readEntries } from "./prompt-log.mjs";

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => (raw += chunk));
process.stdin.on("end", () => {
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  try {
    const input = JSON.parse(raw);
    if (typeof input.prompt === "string") {
      const file = logPath(root);
      const entry = {
        timestamp: new Date().toISOString(),
        promptId: input.prompt_id ?? null,
        sessionId: input.session_id ?? null,
        source: "hook",
        prompt: input.prompt,
      };
      if (isUserPrompt(entry, readEntries(file))) appendEntry(file, entry);
    }
  } catch (err) {
    try {
      fs.mkdirSync(path.join(root, "ai-log"), { recursive: true });
      fs.appendFileSync(
        path.join(root, "ai-log", ".hook-errors.log"),
        `${new Date().toISOString()} ${err?.stack ?? err}\n`,
      );
    } catch {}
  }
  process.exit(0);
});
