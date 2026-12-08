import { describe, expect, it } from "vitest";
import {
  experienceDetails,
  experienceMedia,
  findExperiences,
  getPolicy,
  prepareBookingQuote,
  resolveDestination,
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

  it("shows one card for the cheapest in a place", () => {
    const r = findExperiences({ destination: "Pattaya", cheapestOnly: true });
    expect(r.experiences.map((e) => e.slug)).toEqual(["sea-view-tandem-skydive-pattaya"]);
  });

  it("never compares prices across currencies: one cheapest per currency", () => {
    expect(findExperiences({ cheapestOnly: true }).experiences).toHaveLength(4); // THB, AED, INR, USD
  });

  it("returns prices exactly as the site prints them", () => {
    const [pattaya] = findExperiences({ slugs: ["sea-view-tandem-skydive-pattaya"] }).experiences;
    expect(pattaya.options.map((o) => o.price.display)).toEqual(["฿9,500", "฿12,500", "฿14,000", "฿20,000"]);
  });
});

describe("experienceDetails ageLimit", () => {
  it("uses the experience's own age when it has one (Terms defer to it)", () => {
    const d = experienceDetails("mount-abu-tandem-skydiving");
    expect(d.found && d.ageLimit.answer).toMatch(/12\+.*guardian consent/);
    expect(d.found && d.ageLimit.answer).not.toMatch(/18/);
  });

  it("falls back to the Terms' 18+ when the experience says nothing", () => {
    const d = experienceDetails("palm-tandem-skydive-dubai");
    expect(d.found && d.ageLimit).toMatchObject({ answer: expect.stringMatching(/^18 or older/), source: "Terms and Conditions" });
  });
});

describe("experienceDetails weightLimit", () => {
  it("flags Mount Abu's 113 kg against the Terms' 100 kg as a conflict", () => {
    const d = experienceDetails("mount-abu-tandem-skydiving");
    expect(d.found && d.weightLimit).toMatchObject({ conflict: true, answer: expect.stringMatching(/113 kg[\s\S]*100 kg/) });
  });

  it("treats a stricter package limit as no conflict (Nepal 95 kg, Dubai 90/100 kg)", () => {
    for (const slug of ["tandem-skydive-pokhara-nepal", "palm-tandem-skydive-dubai"]) {
      const d = experienceDetails(slug);
      expect(d.found && d.weightLimit?.conflict).toBe(false);
    }
  });
});

describe("getPolicy", () => {
  it("returns the whole cancellation policy, weather rules included", () => {
    const p = getPolicy("cancellations");
    expect(p?.title).toBe("Greedy Adventures Cancellation Policy");
    expect(p?.sections.length).toBe(11);
    expect(p?.sections.some((s) => /weather stops the Activity/i.test(s.heading) && /full refund/.test(s.text))).toBe(true);
  });

  it("comes with the homepage promises", () => {
    expect(getPolicy("cancellations")?.promises).toContainEqual({ title: "Free weather reschedule", text: "Or your money back" });
  });

  it("returns the terms with the participation rules", () => {
    const p = getPolicy("terms");
    expect(p?.sections.find((s) => /Requirements/.test(s.heading))?.text).toMatch(/18 or older/);
  });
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
