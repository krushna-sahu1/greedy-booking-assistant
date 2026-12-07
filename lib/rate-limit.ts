/**
 * A small fixed-window limiter per client key, in memory. On Vercel each function instance has
 * its own memory, so this is a speed bump against a single noisy client burning the free model
 * credits, not a hard global limit. Good enough for a demo; a shared store would replace it.
 */
type Window = { start: number; count: number };

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const windows = new Map<string, Window>();
  return function check(key: string, now = Date.now()): { ok: true } | { ok: false; retryAfterS: number } {
    const w = windows.get(key);
    if (!w || now - w.start >= windowMs) {
      windows.set(key, { start: now, count: 1 });
      if (windows.size > 5_000) for (const [k, v] of windows) if (now - v.start >= windowMs) windows.delete(k);
      return { ok: true };
    }
    if (w.count >= limit) return { ok: false, retryAfterS: Math.ceil((w.start + windowMs - now) / 1000) };
    w.count++;
    return { ok: true };
  };
}

export function clientKey(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}
