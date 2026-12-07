import { APICallError, NoOutputGeneratedError, RetryError, StreamProviderError } from "ai";
import { ModelNotConfiguredError } from "./provider";

/**
 * What went wrong, as a short code. Only this code reaches the browser (never the provider's
 * message), and the widget turns it into a friendly sentence plus the human handoff card.
 */
export type ChatErrorCode = "rate_limited" | "model_unavailable" | "timeout" | "not_configured" | "unknown";

export const CHAT_ERROR_CODES: readonly ChatErrorCode[] = ["rate_limited", "model_unavailable", "timeout", "not_configured", "unknown"];

function causes(error: unknown): unknown[] {
  const out: unknown[] = [];
  const seen = new Set<unknown>();
  const walk = (e: unknown) => {
    if (!e || seen.has(e)) return;
    seen.add(e);
    out.push(e);
    if (RetryError.isInstance(e)) {
      walk(e.lastError);
      for (const x of e.errors) walk(x);
    }
    if (e instanceof Error && e.cause) walk(e.cause);
  };
  walk(error);
  return out;
}

export function classifyError(error: unknown): ChatErrorCode {
  const all = causes(error);
  if (all.some((e) => e instanceof ModelNotConfiguredError)) return "not_configured";
  for (const e of all) {
    if (APICallError.isInstance(e)) {
      const status = e.statusCode ?? 0;
      if (status === 429) return "rate_limited";
      if (status === 401 || status === 403) return "not_configured";
      if (status === 408 || status === 504) return "timeout";
      if (status >= 500 || status === 404 || status === 410) return "model_unavailable";
    }
  }
  // The free endpoint sometimes drops a stream mid-answer; that is the provider, not us.
  if (all.some((e) => StreamProviderError.isInstance(e) || NoOutputGeneratedError.isInstance(e))) return "model_unavailable";
  for (const e of all) {
    if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError" || /timed? ?out/i.test(e.message))) return "timeout";
    if (e instanceof Error && /ECONNRESET|ENOTFOUND|ECONNREFUSED|fetch failed|socket/i.test(e.message)) return "model_unavailable";
  }
  return "unknown";
}
