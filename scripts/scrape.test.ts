import * as cheerio from "cheerio";
import { describe, expect, it } from "vitest";
import type { Destination, Experience } from "../lib/data/schema";
import {
  findConflicts,
  mediaUrl,
  parseExperience,
  parseMoney,
  parsePolicy,
  resolveStreamedBoundaries,
  slugify,
  textOf,
  videoLabel,
} from "./scrape";

// Regressions found by the data-verifier agent on 2026-12-07.
describe("verifier regressions", () => {
  it("keeps list items apart when flattening text", () => {
    const $ = cheerio.load("<div><p>You can:</p><ul><li>wait, at no cost;</li><li>move to any other date</li></ul></div>");
    expect(textOf($, $("div"))).toBe("You can: wait, at no cost; move to any other date");
  });

  const page = `<main>
    <nav class="crumbs"><a href="/">Home</a><span>/</span><span>Nepal</span><span>/</span><span>Nepal</span></nav>
    <h1 class="exp-title">Tandem Skydive</h1>
    <div class="exp-meta"><span>Nepal, Nepal</span><span class="dot"></span><span>3 hours</span><span class="dot"></span><span>Easy</span></div>
    <div class="pkgs"><article class="pkg"><div class="pkg-body">
      <h3>VIP <span class="pkg-badge">Most booked</span></h3>
      <p class="pkg-description"><span class="description-text">Handcam.</span><li>Jump</li></p>
    </div><div class="pkg-side"><p class="pkg-price"><strong>$900</strong></p></div></article></div>
    <div class="faqs"><details><summary>Weather?</summary><p>Yes.</p><ul><li>Wait</li><li>Move</li></ul></details></div>
  </main>`;

  it("keeps the badge out of the option name and reads country, level and FAQ lists", () => {
    const e = parseExperience(cheerio.load(page), "https://greedyadventures.com/destinations/nepal/x");
    expect(e.options[0]).toMatchObject({ id: "vip", name: "VIP", badge: "Most booked" });
    expect(e.country).toBe("Nepal");
    expect(e.level).toBe("Easy");
    expect(e.faqs[0].answer).toBe("Yes. Wait Move");
  });

  it("captures policy groups written as plain paragraphs", () => {
    const $ = cheerio.load(`<h1 class="legal-title">Cancellation Policy</h1><div class="legal-body">
      <p>Intro.</p>
      <section><h2>II. If You Cancel</h2><div class="legal-item"><h3>3. Single-day</h3><p>24 hours.</p></div></section>
      <section><h2>III. If We Cancel</h2><p>Full refund or another date.</p><p>Never moved quietly.</p></section>
    </div>`);
    const p = parsePolicy($, "https://greedyadventures.com/cancellations", "cancellations");
    expect(p.summary).toBe("Intro.");
    expect(p.sections).toEqual([
      { heading: "II. If You Cancel — 3. Single-day", text: "24 hours." },
      { heading: "III. If We Cancel", text: "Full refund or another date. Never moved quietly." },
    ]);
  });
});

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

describe("videoLabel", () => {
  it("drops the CMS placeholder suffix", () => {
    expect(videoLabel("Sea View Tandem Skydive – Pattaya — hero video")).toBe("Sea View Tandem Skydive – Pattaya");
    expect(videoLabel("A tandem pair leaving the jump plane")).toBe("A tandem pair leaving the jump plane");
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
