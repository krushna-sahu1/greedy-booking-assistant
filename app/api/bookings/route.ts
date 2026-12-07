import { validateBooking } from "@/lib/booking/validate";
import { DatabaseNotConfiguredError, insertBooking } from "@/lib/db/bookings";
import { clientKey, createRateLimiter } from "@/lib/rate-limit";

/**
 * The only way a booking is saved: the user pressed Confirm on the booking card. The server
 * re-reads the experience, option and price from site.json and ignores any price it is sent.
 */
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60_000 });

export async function POST(req: Request) {
  if (!limiter(clientKey(req)).ok) {
    return Response.json({ ok: false, message: "Too many attempts. Please wait a few minutes or request a call back." }, { status: 429 });
  }
  const input = await req.json().catch(() => null);
  const checked = validateBooking(input);
  if (!checked.ok) return Response.json(checked, { status: 422 });

  try {
    const saved = await insertBooking(checked.row);
    return Response.json({
      ok: true,
      id: saved.id,
      reference: saved.reference,
      summary: {
        option: checked.row.option_name,
        date: checked.row.jump_date,
        people: checked.row.people,
        unitPrice: checked.display.unit,
        total: checked.display.total,
      },
    });
  } catch (error) {
    console.error("[bookings] insert failed:", error);
    const message =
      error instanceof DatabaseNotConfiguredError
        ? "Bookings are not switched on in this demo yet. Please request a call back instead."
        : "We couldn't save your booking. Nothing was charged. Please try again or request a call back.";
    return Response.json({ ok: false, message }, { status: 503 });
  }
}
