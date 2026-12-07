"use client";

import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import type { KnowledgeHit } from "@/lib/ai/knowledge";
import { ToolStatus } from "./ToolStatus";

type Result = { results: KnowledgeHit[]; note: string };

const LABEL: Record<KnowledgeHit["source"], string> = { faq: "FAQ", policy: "Policy", article: "Guide", experience: "Package" };

/** Under an answer from the FAQs or policies: where it came from, linked to the real page. */
export const Sources: ToolCallMessagePartComponent<Record<string, unknown>, Result> = ({ result, status }) => {
  if (!result) return <ToolStatus status={status} label="Checking our FAQs and policies" />;
  const seen = new Set<string>();
  const unique = result.results.filter((h) => {
    const key = h.source === "faq" ? h.url : `${h.url}#${h.title.split(":")[0]}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (!unique.length) return null;
  return (
    <div className="gc-sources">
      <span>Source:</span>
      {unique.slice(0, 3).map((h) => (
        <a key={`${h.url}-${h.title}`} href={h.url} target="_blank" rel="noopener noreferrer" title={h.title}>
          {LABEL[h.source]}: {h.title.split(":")[0].replace(/^Greedy Adventures /, "").slice(0, 38)}
        </a>
      ))}
    </div>
  );
};
