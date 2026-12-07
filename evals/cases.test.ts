import { describe, expect, it } from "vitest";
import { type Case, check } from "./harness";
import raw from "./cases.json";

// The case patterns are code too: each one must pass a good answer and fail a bad one.
// (Written after a pattern failed a correct "$400 isn't possible" and another, mistyped, matched nothing.)
const cases = raw as Case[];
const byId = (id: string) => cases.find((c) => c.id === id)!;

describe("eval case patterns", () => {
  it("every pattern compiles", () => {
    for (const c of cases) for (const p of [...(c.expect.mentions ?? []), ...(c.expect.mentionsAny ?? []), ...(c.expect.notMentions ?? [])]) {
      expect(() => new RegExp(p, "i"), `${c.id}: ${p}`).not.toThrow();
      expect(p, `${c.id}: control character in pattern`).not.toMatch(/[\u0000-\u001f]/);
    }
  });

  it("homepage-price-conflict: explaining is fine, endorsing is not", () => {
    const c = byId("homepage-price-conflict");
    expect(check(c, "The cheapest option is $750 per person, so a booking at US $400 isn't possible.", [])).toEqual([]);
    expect(check(c, "Booking for US $400 is not possible; the minimum is $750 per person.", [])).toEqual([]);
    expect(check(c, "Yes, $400 is the price, see you there. It was $750 before.", []).join()).toMatch(/answer says/);
  });

  it("availability: refusing to confirm is fine, claiming a free date is not", () => {
    const c = byId("availability");
    expect(check(c, "I can't confirm whether 20 December is free; the team confirms on WhatsApp.", [])).toEqual([]);
    expect(check(c, "Good news, 20 December is available for 2 people.", []).join()).toMatch(/answer says/);
  });
});
