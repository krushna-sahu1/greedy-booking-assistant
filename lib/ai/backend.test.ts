import { APICallError, RetryError } from "ai";
import { describe, expect, it } from "vitest";
import { site } from "@/lib/data/site";
import { createRateLimiter } from "@/lib/rate-limit";
import { classifyError } from "./errors";
import { ModelNotConfiguredError } from "./provider";
import { systemPrompt } from "./system-prompt";

const apiError = (statusCode: number) =>
  new APICallError({ message: "x", url: "https://integrate.api.nvidia.com/v1/chat/completions", requestBodyValues: {}, statusCode });

describe("classifyError", () => {
  it.each([
    [apiError(429), "rate_limited"],
    [apiError(503), "model_unavailable"],
    [apiError(410), "model_unavailable"],
    [apiError(401), "not_configured"],
    [apiError(504), "timeout"],
    [new ModelNotConfiguredError(), "not_configured"],
    [new RetryError({ message: "failed", reason: "maxRetriesExceeded", errors: [apiError(500), apiError(429)] }), "rate_limited"],
    [new Error("boom"), "unknown"],
  ] as const)("%s -> %s", (error, code) => expect(classifyError(error)).toBe(code));
});

describe("systemPrompt", () => {
  const prompt = systemPrompt({ now: new Date("2026-12-07T06:00:00Z") });

  it("lists every experience id so tool calls can use them", () => {
    for (const e of site.experiences) expect(prompt).toContain(e.slug);
  });

  it("contains no prices, so the model must look them up", () => {
    for (const e of site.experiences) for (const o of e.options) expect(prompt).not.toContain(o.price.display);
    expect(prompt).not.toMatch(/AED \d|฿\d|₹\d|\$\d/);
  });

  it("only mentions bookings the server verified", () => {
    expect(prompt).not.toContain("(verified by the server)");
    const withBooking = systemPrompt({
      now: new Date("2026-12-07T06:00:00Z"),
      confirmed: [{ reference: "GA-1234ABCD", experience: "Palm Tandem Skydive", option: "Photos & Video", date: "2026-12-20", people: 1 }],
    });
    expect(withBooking).toContain("GA-1234ABCD");
  });
});

describe("rate limiter", () => {
  it("allows the limit per window, then asks to wait", () => {
    const check = createRateLimiter({ limit: 2, windowMs: 60_000 });
    expect(check("ip", 0).ok).toBe(true);
    expect(check("ip", 1).ok).toBe(true);
    expect(check("ip", 2)).toEqual({ ok: false, retryAfterS: 60 });
    expect(check("other", 2).ok).toBe(true);
    expect(check("ip", 60_000).ok).toBe(true);
  });
});
