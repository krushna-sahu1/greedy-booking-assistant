"use client";

import { type ToolCallMessagePartComponent, useAuiState } from "@assistant-ui/react";
import type { PolicyPage } from "@/lib/ai/knowledge";
import { ToolStatus } from "./ToolStatus";

type Result = ({ found: true } & PolicyPage) | { found: false; note: string };

/**
 * Under an answer that used a policy: which page it came from, linked to the real page. If the
 * model read both policies, both chips show once, under the last read.
 */
export const Sources: ToolCallMessagePartComponent<Record<string, unknown>, Result> = ({ result, status, toolCallId }) => {
  const parts = useAuiState((s) => s.message.parts); // stable reference; filter during render
  const reads = parts.flatMap((p) => (p.type === "tool-call" && p.toolName === "getPolicy" && p.result ? [p] : []));
  if (!result) return <ToolStatus status={status} label="Reading our policies" />;
  if (reads.at(-1)?.toolCallId !== toolCallId) return null;

  const pages = new Map<string, string>();
  for (const p of reads) {
    const r = p.result as Result;
    if (r.found) pages.set(r.url, r.title.replace(/^Greedy Adventures /, ""));
  }
  if (!pages.size) return null;
  return (
    <div className="gc-sources">
      <span>Source:</span>
      {[...pages].map(([url, title]) => (
        <a key={url} href={url} target="_blank" rel="noopener noreferrer">
          {title}
        </a>
      ))}
    </div>
  );
};
