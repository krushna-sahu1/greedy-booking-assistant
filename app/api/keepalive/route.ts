import { ping } from "@/lib/db/bookings";

/**
 * Free Supabase projects pause after a week without activity, which would break the live demo
 * while it is being reviewed. A Vercel cron (vercel.json) calls this every few days.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }
  return Response.json({ ok: await ping() });
}
