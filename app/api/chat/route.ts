import { createUIMessageStreamResponse, safeValidateUIMessages, toUIMessageStream } from "ai";
import { runChat } from "@/lib/ai/chat";
import { classifyError } from "@/lib/ai/errors";
import { createTools } from "@/lib/ai/tools";
import { isTimeZone } from "@/lib/dates";
import { confirmedBookings } from "@/lib/db/bookings";
import { clientKey, createRateLimiter } from "@/lib/rate-limit";

export const maxDuration = 60;

const limiter = createRateLimiter({ limit: 20, windowMs: 60_000 });
const MAX_MESSAGES = 60;
const MAX_TEXT = 2_000;

/** Errors go to the browser as a bare code; the widget turns it into words and a human option. */
const fail = (code: string, status: number) => new Response(code, { status, headers: { "content-type": "text/plain" } });

export async function POST(req: Request) {
  const limit = limiter(clientKey(req));
  if (!limit.ok) return fail("rate_limited", 429);

  let body: { messages?: unknown; bookingIds?: unknown; timeZone?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail("bad_request", 400);
  }

  const tools = createTools();
  const parsed = await safeValidateUIMessages({ messages: body.messages, tools });
  if (!parsed.success) return fail("bad_request", 400);
  const messages = parsed.data.slice(-MAX_MESSAGES);
  const last = messages.at(-1);
  const lastText = last?.parts.map((p) => (p.type === "text" ? p.text : "")).join("") ?? "";
  if (lastText.length > MAX_TEXT) return fail("too_long", 413);

  // Booking ids come from the browser, so they are only hints: the server looks each one up and
  // tells the model only about bookings that really exist.
  const ids = Array.isArray(body.bookingIds) ? body.bookingIds.filter((x): x is string => typeof x === "string").slice(0, 5) : [];
  const confirmed = await confirmedBookings(ids).catch(() => []);

  try {
    const result = await runChat({
      messages,
      confirmed,
      timeZone: isTimeZone(body.timeZone) ? body.timeZone : "UTC",
      abortSignal: req.signal,
      onError: (error) => console.error("[chat] model error:", classifyError(error), error),
    });
    return createUIMessageStreamResponse({
      stream: toUIMessageStream({
        stream: result.stream,
        sendReasoning: false,
        onError: (error) => classifyError(error),
      }),
    });
  } catch (error) {
    const code = classifyError(error);
    console.error("[chat] failed before streaming:", code, error);
    return fail(code, code === "rate_limited" ? 429 : 503);
  }
}
