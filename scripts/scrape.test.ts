import * as cheerio from "cheerio";
import { describe, expect, it } from "vitest";
import type { Destination, Experience } from "../lib/data/schema";
import { findConflicts, mediaUrl, parseMoney, resolveStreamedBoundaries, slugify } from "./scrape";

describe("parseMoney", () => {
  it.each([
    ["AED 2,749", "AED", 2749],
    ["฿9,500", "THB", 9500],
    ["₹35,400", "INR", 35400],
    ["$750", "USD", 750],
    ["US$400", "USD", 400],
  ])("%s", (text, currency, amount) => {
    expect(parseMoney(text)).toEqual({ amount, currency, display: text });
  });

  it("rejects prices it does not understand instead of guessing", () => {
    expect(() => parseMoney("€1,000")).toThrow(/Unrecognised/);
  });
});

describe("mediaUrl", () => {
  it("unwraps Next image proxy URLs", () => {
    expect(
      mediaUrl("/_next/image?url=https%3A%2F%2Fv2studio.greedyadventures.com%2Fapi%2Fpublic%2Fmedia%2Fabc&w=3840&q=75"),
    ).toBe("https://v2studio.greedyadventures.com/api/public/media/abc");
  });
  it("makes relative paths absolute", () => {
    expect(mediaUrl("/media/reels/x.jpg")).toBe("https://greedyadventures.com/media/reels/x.jpg");
  });
});

describe("slugify", () => {
  it("makes stable option ids", () => {
    expect(slugify("Photos & Video")).toBe("photos-video");
    expect(slugify("Double Cameraman")).toBe("double-cameraman");
  });
});

describe("resolveStreamedBoundaries", () => {
  it("swaps the streamed content in for the skeleton", () => {
    const $ = cheerio.load(
      `<section><!--$?--><template id="B:2"></template><div class="sk">loading</div><!--/$--></section>` +
        `<div hidden id="S:2"><a class="place">Pattaya</a></div>`,
    );
    resolveStreamedBoundaries($);
    expect($("section").html()).toContain('<a class="place">Pattaya</a>');
    expect($(".sk").length).toBe(0);
    expect($('[id="S:2"]').length).toBe(0);
  });
});

describe("findConflicts", () => {
  const money = (amount: number, display: string) => ({ amount, currency: "USD", display });
  const destination = {
    slug: "nepal",
    name: "Nepal",
    url: "https://greedyadventures.com/destinations/nepal",
    tagline: "",
    cardAltitude: "10,000 ft",
    cardFromPrice: money(400, "US$400"),
    experienceSlugs: ["pokhara"],
  } satisfies Destination;
  const experience = {
    destinationSlug: "nepal",
    url: "https://greedyadventures.com/destinations/nepal/pokhara",
    facts: ["13,000 ft, as advertised"],
    options: [{ inclusions: ["Tandem jump from 13,000 ft"], price: money(750, "$750") }],
  } as unknown as Experience;

  it("flags homepage numbers that disagree with the package page", () => {
    const conflicts = findConflicts([destination], [experience]);
    expect(conflicts.map((c) => [c.field, c.value, c.trustedValue])).toEqual([
      ["fromPrice", "US$400", "$750"],
      ["altitude", "10,000 ft", "13,000 ft"],
    ]);
  });

  it("is quiet when they agree", () => {
    const agrees = { ...destination, cardAltitude: "13,000 ft", cardFromPrice: money(750, "$750") };
    expect(findConflicts([agrees], [experience])).toEqual([]);
  });
});
