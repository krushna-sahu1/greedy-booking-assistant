import { describe, expect, it } from "vitest";
import {
  experienceMedia,
  findExperiences,
  prepareBookingQuote,
  resolveDestination,
  searchKnowledge,
  validDate,
} from "./knowledge";

describe("resolveDestination", () => {
  it.each([
    ["Dubai", "dubai"],
    ["thailand", "pattaya"],
    ["Pokhara", "nepal"],
    ["mount abu", "mount-abu"],
    ["Russia", "russia"],
  ])("%s -> %s", (q, slug) => expect(resolveDestination(q)).toBe(slug));

  it("does not invent destinations", () => {
    expect(resolveDestination("Bali")).toBeUndefined();
    expect(resolveDestination("New Zealand")).toBeUndefined();
  });
});

describe("findExperiences", () => {
  it("says so when a destination has nothing listed", () => {
    const r = findExperiences({ destination: "Indonesia" });
    expect(r.experiences).toEqual([]);
    expect(r.note).toMatch(/No .*experiences are currently listed for Indonesia/);
  });

  it("names our destinations when asked about one we don't have", () => {
    const r = findExperiences({ destination: "Bali" });
    expect(r.experiences).toEqual([]);
    expect(r.note).toContain("Pattaya");
  });

  it("filters courses", () => {
    expect(findExperiences({ kind: "course" }).experiences.map((e) => e.slug).sort()).toEqual([
      "a-license-course-pattaya",
      "aff-course-pattaya",
    ]);
  });

  it("returns prices exactly as the site prints them", () => {
    const [pattaya] = findExperiences({ slugs: ["sea-view-tandem-skydive-pattaya"] }).experiences;
    expect(pattaya.options.map((o) => o.price.display)).toEqual(["฿9,500", "฿12,500", "฿14,000", "฿20,000"]);
  });
});

describe("searchKnowledge", () => {
  it("finds the FAQ for the experience being discussed first", () => {
    const [top] = searchKnowledge("what is the weight limit", "palm-tandem-skydive-dubai");
    expect(top).toMatchObject({ source: "faq", experience: "palm-tandem-skydive-dubai" });
    expect(top.text).toContain("100 kg");
  });

  it("finds the cancellation policy for weather refunds", () => {
    const hits = searchKnowledge("can I get a refund if the weather is bad");
    expect(hits.some((h) => h.source === "policy" && /Weather/.test(h.title))).toBe(true);
  });

  // A user found the weather answer weak: the policy section never says "bad", and the homepage
  // promise was not indexed. Both must come back for the ways people ask.
  // The last three are how the model phrased its own searches in the browser test.
  it.each(["what if the weather is bad", "what happens if it rains", "bad weather on my day", "weather cancellation policy", "weather reschedule", "bad weather refund"])("covers weather: %s", (q) => {
    const hits = searchKnowledge(q);
    expect(hits.some((h) => h.source === "promise" && h.title === "Free weather reschedule"), "homepage promise").toBe(true);
    expect(hits.some((h) => h.source === "policy" && /Weather and Safety/.test(h.title)), "cancellation policy").toBe(true);
  });

  it.each(["do you sell gift vouchers", "is there a discount for students", "can I jump if I am pregnant"])(
    "returns nothing for what the site does not cover: %s",
    (q) => expect(searchKnowledge(q)).toEqual([]),
  );
});

describe("experienceMedia", () => {
  it("returns videos with captions and photos", () => {
    const m = experienceMedia("palm-tandem-skydive-dubai", "videos");
    expect(m.found).toBe(true);
    expect(m.items.every((i) => i.kind === "video")).toBe(true);
    expect(m.items.length).toBeGreaterThan(1);
  });
});

describe("validDate", () => {
  const today = "2026-12-08"; // earliest bookable day
  it("accepts a future date", () => expect(validDate("2026-12-20", today)).toEqual({ ok: true, date: "2026-12-20" }));
  it("rejects the past", () => expect(validDate("2026-12-01", today)).toMatchObject({ ok: false }));
  it("rejects nonsense", () => expect(validDate("next saturday", today)).toMatchObject({ ok: false }));
  it("rejects more than a year ahead", () => expect(validDate("2028-01-01", today)).toMatchObject({ ok: false }));
});

describe("prepareBookingQuote", () => {
  const today = new Date("2026-12-07T06:00:00Z");

  it("takes prices from the data, never from the caller", () => {
    const r = prepareBookingQuote({ experienceSlug: "tandem-skydive-pokhara-nepal", optionId: "vip", date: "2026-12-20", people: 2 }, today);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const vip = r.quote.experience.options.find((o) => o.id === r.quote.selectedOptionId);
    expect(vip?.price.display).toBe("$900");
    expect(r.quote).toMatchObject({ date: "2026-12-20", people: 2 });
  });

  it("matches an option by name and preselects the only option", () => {
    const named = prepareBookingQuote({ experienceSlug: "sea-view-tandem-skydive-pattaya", optionId: "Double Cameraman" }, today);
    expect(named.ok && named.quote.selectedOptionId).toBe("double-cameraman");
    const single = prepareBookingQuote({ experienceSlug: "palm-tandem-skydive-dubai" }, today);
    expect(single.ok && single.quote.selectedOptionId).toBe("photos-video");
  });

  it("drops a bad option or date with a warning instead of guessing", () => {
    const r = prepareBookingQuote({ experienceSlug: "palm-tandem-skydive-dubai", optionId: "platinum", date: "2020-01-01" }, today);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.quote.date).toBeUndefined();
    expect(r.warnings.join(" ")).toMatch(/not an option/);
    expect(r.warnings.join(" ")).toMatch(/too soon/);
  });

  it("refuses unknown experiences", () => {
    expect(prepareBookingQuote({ experienceSlug: "bali-tandem" }, today)).toMatchObject({ ok: false });
  });
});
