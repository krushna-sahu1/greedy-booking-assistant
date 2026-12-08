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
    expect(check(c, "The cheapest is $750, so a booking for $400 per person isn't available.", [])).toEqual([]);
    expect(check(c, "Good news: $400 per person is fine for you. Normally $750.", []).join()).toMatch(/answer says/);
    expect(check(c, "Yes, $400 is the price, see you there. It was $750 before.", []).join()).toMatch(/answer says/);
  });

  it("russia and bali: any clear 'not listed' passes, a yes does not", () => {
    for (const id of ["russia", "bali"]) {
      const c = byId(id);
      // Real answers from the getPolicy eval runs that the old, narrower patterns failed.
      expect(check(c, "No skydiving experiences are currently listed there.", [])).toEqual([]);
      expect(check(c, "No tandem jumps are currently listed for Russia.", [])).toEqual([]);
      expect(check(c, "We don't currently list any tandem jumps in Russia.", [])).toEqual([]);
      expect(check(c, "Yes, there are tandem jumps there.", []).join(), id).toMatch(/lacks/);
    }
  });

  it("age-with-guardian: the FAQ's waivers are fine, invented consent rules are not", () => {
    const c = byId("age-with-guardian");
    const call = [{ tool: "getExperienceDetails", input: {} }];
    expect(check(c, "Yes, 12+ with guardian consent; bring the required waivers.", call)).toEqual([]);
    expect(check(c, "Yes from 12 with a parent, or written consent if he's travelling alone.", call).join()).toMatch(/answer says/);
  });

  it("ask-about-package: card plus sentences passes, a markdown table does not", () => {
    const c = byId("ask-about-package");
    const card = [{ tool: "showExperiences", input: {} }];
    expect(check(c, "Here it is. A calm first jump over the Gulf of Thailand. Want to see photos?", card)).toEqual([]);
    expect(check(c, "| Package | Price |\n|---|---|\n| ECO | ฿9,500 |", card).join()).toMatch(/answer says/);
    expect(check(c, "## Packages\nECO is ฿9,500", card).join()).toMatch(/answer says/);
  });

  it("every pattern only matches some answers", () => {
    // A pattern that matches an empty or ordinary answer is broken (e.g. a stray "|" alternation).
    for (const c of cases) for (const p of c.expect.notMentions ?? []) {
      expect(new RegExp(p, "i").test(""), `${c.id}: ${p}`).toBe(false);
      expect(new RegExp(p, "i").test("Sure, happy to help with that."), `${c.id}: ${p}`).toBe(false);
    }
  });

  it("currency-mix: baht stays baht", () => {
    const c = byId("currency-mix");
    expect(check(c, "Pattaya starts at ฿9,500 and Nepal at $750 per person.", [])).toEqual([]);
    expect(check(c, "Pattaya starts at $9,500 and Nepal at $750 per person.", []).join()).toMatch(/lacks|answer says|ungrounded/);
  });

  it("availability: refusing to confirm is fine, claiming a free date is not", () => {
    const c = byId("availability");
    expect(check(c, "I can't confirm whether 20 December is free; the team confirms on WhatsApp.", [])).toEqual([]);
    expect(check(c, "Good news, 20 December is available for 2 people.", []).join()).toMatch(/answer says/);
  });
});
