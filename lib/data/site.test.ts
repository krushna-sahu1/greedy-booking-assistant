import { describe, expect, it } from "vitest";
import conflicts from "./conflicts.json";
import { Conflict, SiteData } from "./schema";
import raw from "./site.json";

// Invariants on the committed data. If a re-scrape breaks one, the site changed: look before fixing.
const data = SiteData.parse(raw);

describe("site.json", () => {
  it("has the experiences we studied", () => {
    expect(data.experiences.map((e) => e.slug).sort()).toEqual([
      "a-license-course-pattaya",
      "aff-course-pattaya",
      "mount-abu-tandem-skydiving",
      "palm-tandem-skydive-dubai",
      "sea-view-tandem-skydive-pattaya",
      "tandem-skydive-pokhara-nepal",
    ]);
  });

  it("gives every experience a from price equal to its cheapest option", () => {
    for (const e of data.experiences) {
      const cheapest = Math.min(...e.options.map((o) => o.price.amount));
      expect(e.fromPrice.amount, e.slug).toBe(cheapest);
    }
  });

  it("uses unique option ids within each experience", () => {
    for (const e of data.experiences) {
      const ids = e.options.map((o) => o.id);
      expect(new Set(ids).size, e.slug).toBe(ids.length);
    }
  });

  it("links destinations only to experiences that exist", () => {
    const slugs = new Set(data.experiences.map((e) => e.slug));
    for (const d of data.destinations) for (const s of d.experienceSlugs) expect(slugs.has(s), `${d.slug} -> ${s}`).toBe(true);
  });

  it("knows Indonesia and Russia have no experiences", () => {
    for (const slug of ["indonesia", "russia"]) {
      expect(data.destinations.find((d) => d.slug === slug)?.experienceSlugs).toEqual([]);
    }
  });

  it("has FAQs and media for every experience", () => {
    for (const e of data.experiences) {
      expect(e.faqs.length, e.slug).toBeGreaterThan(0);
      expect(e.gallery.length + e.highlights.length, e.slug).toBeGreaterThan(0);
    }
  });

  it("records the homepage price conflicts", () => {
    const parsed = conflicts.map((c) => Conflict.parse(c));
    expect(parsed.filter((c) => c.field === "fromPrice").map((c) => c.value).sort()).toEqual([
      "AED 2,199",
      "US$400",
      "₹29,999",
    ]);
  });
});
