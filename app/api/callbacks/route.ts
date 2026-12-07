import { validateCallback } from "@/lib/booking/validate";
import { DatabaseNotConfiguredError, insertCallback } from "@/lib/db/bookings";
import { clientKey, createRateLimiter } from "@/lib/rate-limit";

/** Saves a call-back request after the user submits the "talk to a person" card. */
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60_000 });

export async function POST(req: Request) {
  if (!limiter(clientKey(req)).ok) {
    return Response.json({ ok: false, message: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }
  const input = await req.json().catch(() => null);
  const checked = validateCallback(input);
  if (!checked.ok) return Response.json(checked, { status: 422 });

  try {
    await insertCallback(checked.row);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("[callbacks] insert failed:", error);
    const message =
      error instanceof DatabaseNotConfiguredError
        ? "Call-backs are not switched on in this demo yet."
        : "We couldn't save your request. Please try again in a moment.";
    return Response.json({ ok: false, message }, { status: 503 });
  }
}
