import { ping } from "@/lib/db/bookings";

/**
 * Free Supabase projects pause after a week without activity, which would break the live demo
 * while it is being reviewed. A Vercel cron (vercel.json) calls this once a day: the most the
 * Hobby plan allows (more frequent expressions fail the deploy), and Vercel sends CRON_SECRET as
 * "Authorization: Bearer <secret>". Runs only on production deployments, no retries.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }
  return Response.json({ ok: await ping() });
}
