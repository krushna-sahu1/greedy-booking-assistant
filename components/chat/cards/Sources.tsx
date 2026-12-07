"use client";

import { type ToolCallMessagePartComponent, useAuiState } from "@assistant-ui/react";
import type { KnowledgeHit } from "@/lib/ai/knowledge";
import { ToolStatus } from "./ToolStatus";

type Result = { results: KnowledgeHit[]; note: string };

const LABEL: Record<KnowledgeHit["source"], string> = { faq: "FAQ", policy: "Policy", article: "Guide", experience: "Package", promise: "Our promise" };

/** One chip per page: every Terms section is the same "Terms and Conditions" link. */
function chip(h: KnowledgeHit): { key: string; label: string } {
  const page = h.title.split(":")[0].replace(/^Greedy Adventures /, "");
  if (h.source === "faq") return { key: h.url, label: `FAQ: ${page.length > 34 ? "this package" : page}` };
  if (h.source === "promise") return { key: "promise", label: "Our promise" };
  return { key: h.url, label: `${LABEL[h.source]}: ${page.slice(0, 38)}` };
}

/**
 * Where an answer came from, linked to the real page. The model often searches several times
 * for one answer; the chips for all of those searches are shown once, under the last one.
 */
export const Sources: ToolCallMessagePartComponent<Record<string, unknown>, Result> = ({ result, status, toolCallId }) => {
  const parts = useAuiState((s) => s.message.parts); // stable reference; filter during render
  const searches = parts.flatMap((p) => (p.type === "tool-call" && p.toolName === "searchInfo" ? [p] : []));
  if (!result) return <ToolStatus status={status} label="Checking our FAQs and policies" />;
  const last = searches.filter((p) => p?.result).at(-1);
  if (last && last.toolCallId !== toolCallId) return null;

  const seen = new Map<string, { label: string; url: string }>();
  for (const p of searches) {
    for (const h of (p.result as Result | undefined)?.results ?? []) {
      const c = chip(h);
      if (!seen.has(c.key)) seen.set(c.key, { label: c.label, url: h.url });
    }
  }
  if (!seen.size) return null;
  return (
    <div className="gc-sources">
      <span>Source:</span>
      {[...seen.values()].slice(0, 4).map((c) => (
        <a key={c.label + c.url} href={c.url} target="_blank" rel="noopener noreferrer">
          {c.label}
        </a>
      ))}
    </div>
  );
};
