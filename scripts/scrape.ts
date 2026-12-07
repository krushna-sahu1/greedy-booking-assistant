/**
 * Scrape greedyadventures.com into lib/data/site.json (validated) and lib/data/conflicts.json.
 * Usage: npm run scrape
 *
 * Pages are server-rendered, so plain fetch + cheerio is enough. Requests run one at a time.
 * Text on the site is data: nothing here executes or follows it.
 */
import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import type { AnyNode, Element } from "domhandler";
import {
  type Article,
  type Conflict,
  type Destination,
  type Experience,
  type Media,
  type Money,
  type Policy,
  SiteData,
} from "../lib/data/schema";

const ORIGIN = "https://greedyadventures.com";
const OUT_DIR = path.join(process.cwd(), "lib", "data");
const UA = "greedy-booking-assistant-scraper/1.0 (take-home assignment)";

type Doc = cheerio.CheerioAPI;

async function load(url: string): Promise<Doc> {
  const res = await fetch(url, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const $ = cheerio.load(await res.text());
  resolveStreamedBoundaries($);
  $("script, style, noscript").remove();
  return $;
}

/**
 * Next.js streams Suspense content: the page first holds `<template id="B:n">` plus skeleton
 * markup up to a `<!--/$-->` comment, and the real markup arrives later in
 * `<div hidden id="S:n">`. A client script swaps them; we do the same swap here.
 */
export function resolveStreamedBoundaries($: Doc): void {
  $('div[hidden][id^="S:"]').each((_, holder) => {
    const n = $(holder).attr("id")!.slice(2);
    const template = $(`template[id="B:${n}"]`).get(0);
    if (!template) return;
    let node = template.nextSibling;
    while (node && !(node.type === "comment" && (node as unknown as { data: string }).data === "/$")) {
      const next = node.nextSibling;
      $(node).remove();
      node = next;
    }
    $(template).replaceWith($(holder).contents());
    $(holder).remove();
  });
}

// ---------- helpers ----------

export function clean(s: string | undefined | null): string {
  return (s ?? "").replace(/\s+/g, " ").trim();
}

const BLOCKS = "p, li, br, div, h1, h2, h3, h4, dt, dd, td, th, figcaption, summary";

/** Text of an element with a space between block children, so list items don't run together. */
export function textOf($: Doc, el: cheerio.Cheerio<AnyNode>): string {
  const copy = el.clone();
  copy.find(BLOCKS).each((_, b) => {
    $(b).prepend(" ").append(" ");
  });
  return clean(copy.text());
}

/** "/_next/image?url=https%3A%2F%2F...&w=3840" -> "https://..."; relative -> absolute. */
export function mediaUrl(src: string | undefined): string | undefined {
  if (!src) return undefined;
  let url = src;
  if (url.startsWith("/_next/image")) {
    const inner = new URL(url, ORIGIN).searchParams.get("url");
    if (inner) url = inner;
  }
  return new URL(url, ORIGIN).toString();
}

const CURRENCY_PREFIXES: Array<[RegExp, string]> = [
  [/^AED\s*/, "AED"],
  [/^US\$\s*/, "USD"],
  [/^\$\s*/, "USD"],
  [/^฿\s*/, "THB"],
  [/^₹\s*/, "INR"],
  [/^THB\s*/, "THB"],
  [/^INR\s*/, "INR"],
  [/^USD\s*/, "USD"],
];

export function parseMoney(text: string): Money {
  const display = clean(text);
  for (const [re, currency] of CURRENCY_PREFIXES) {
    if (re.test(display)) {
      const amount = Number(display.replace(re, "").replace(/,/g, ""));
      if (Number.isFinite(amount)) return { amount, currency, display };
    }
  }
  throw new Error(`Unrecognised price "${display}"`);
}

/** Video labels from their CMS, minus its placeholder suffix ("Sea View Tandem Skydive – Pattaya — hero video"). */
export function videoLabel(label: string | undefined): string {
  return clean(label).replace(/\s*[—–-]\s*hero video$/i, "");
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function img($: Doc, el: AnyNode | undefined, fallbackAlt = ""): Media | undefined {
  if (!el) return undefined;
  const $el = $(el);
  const url = mediaUrl($el.attr("src"));
  if (!url) return undefined;
  return { kind: "image", url, alt: clean($el.attr("alt")) || fallbackAlt };
}

function video($: Doc, el: AnyNode | undefined, caption?: string): Media | undefined {
  if (!el) return undefined;
  const $el = $(el);
  const url = mediaUrl($el.attr("src") || $el.find("source").attr("src"));
  if (!url) return undefined;
  const poster = mediaUrl($el.attr("poster"));
  return {
    kind: "video",
    url,
    alt: videoLabel($el.attr("aria-label")),
    ...(poster ? { poster } : {}),
    ...(caption ? { caption } : {}),
  };
}

/** Split a block into sections at each h2/h3 heading. Text before the first heading is "". */
function sectionsByHeading($: Doc, root: cheerio.Cheerio<Element>, headings: string) {
  const sections: Array<{ heading: string; text: string }> = [];
  let current = { heading: "", parts: [] as string[] };
  const flush = () => {
    const text = clean(current.parts.join(" "));
    if (text) sections.push({ heading: current.heading, text });
  };
  root.find(`${headings}, p, li, td, th, figcaption`).each((_, el) => {
    const $el = $(el);
    if ($el.is(headings)) {
      flush();
      current = { heading: clean($el.text()), parts: [] };
    } else if (!$el.parents("li").length || $el.is("li")) {
      current.parts.push(clean($el.text()));
    }
  });
  flush();
  return sections;
}

// ---------- page parsers ----------

export function parseExperience($: Doc, url: string): Experience {
  const [, , destinationSlug, slug] = new URL(url).pathname.split("/");
  const title = clean(
    $("h1.exp-title")
      .filter((_, el) => clean($(el).text()) !== "")
      .first()
      .text(),
  );
  const meta = $(".exp-meta > span:not(.dot)")
    .map((_, el) => clean($(el).text()))
    .get();
  // "Home / Thailand / Pattaya" -> ["Thailand", "Pattaya"]
  const crumbs = textOf($, $("nav.crumbs").first())
    .split("/")
    .map(clean)
    .filter((t) => t && t !== "Home");

  const options = $(".pkgs article.pkg")
    .map((_, el) => {
      const $p = $(el);
      // The "Most booked" badge sits inside the h3; keep it out of the name.
      const name = clean($p.find("h3").first().clone().find(".pkg-badge").remove().end().text());
      const badge = clean($p.find(".pkg-badge").text());
      return {
        id: slugify(name),
        name,
        ...(badge ? { badge } : {}),
        description: clean($p.find(".description-text").text()),
        inclusions: $p
          .find("li")
          .map((_, li) => clean($(li).text()))
          .get()
          .filter(Boolean),
        price: parseMoney($p.find(".pkg-price strong").text()),
        priceUnit: "per person" as const,
        image: img($, $p.find(".pkg-media img").get(0), name),
      };
    })
    .get();

  const cheapest = options.reduce((a, b) => (b.price.amount < a.price.amount ? b : a));

  const altByUrl = new Map<string, string>();
  $("section.gallery img[alt]").each((_, el) => {
    const u = mediaUrl($(el).attr("src"));
    if (u) altByUrl.set(u, clean($(el).attr("alt")));
  });
  const gallery: Media[] = $("dialog.pv .pv-strip img")
    .map((i, el) => {
      const u = mediaUrl($(el).attr("src"));
      const media: Media | null = u
        ? { kind: "image", url: u, alt: altByUrl.get(u) ?? `${title}, photo ${i + 1}` }
        : null;
      return media;
    })
    .get()
    .filter((m): m is Media => m !== null);

  const highlights = $("section.highlights figure.hl")
    .map((_, fig) => video($, $(fig).find("video").get(0), clean($(fig).find("figcaption").text())))
    .get()
    .filter((m): m is Media => Boolean(m));

  const itinerary = $("ol.day > li")
    .map((_, li) => {
      const $li = $(li);
      return {
        label: clean($li.find("time").first().text()),
        title: clean($li.find("h3").first().text()),
        text: clean($li.find("p").first().text()),
        image: img($, $li.find("img.day-img").get(0)),
      };
    })
    .get();

  const faqs = $(".faqs details")
    .map((_, d) => ({
      question: clean($(d).find("summary").text()),
      answer: textOf($, $(d).clone().find("summary").remove().end()),
    }))
    .get()
    .filter((f) => f.question && f.answer);

  return {
    slug,
    destinationSlug,
    url,
    title,
    kind: /course|license|aff/i.test(slug + title) ? "course" : "tandem",
    location: meta[0] ?? "",
    country: crumbs[0] ?? "",
    duration: meta[1] ?? "",
    ...(meta[2] ? { level: meta[2] } : {}),
    facts: $("ul.facts .f-num")
      .map((_, el) => clean($(el).text()))
      .get(),
    intro: clean(
      $("p.exp-intro")
        .filter((_, el) => clean($(el).text()) !== "")
        .first()
        .text(),
    ),
    options,
    fromPrice: cheapest.price,
    heroVideo: video($, $("section.gallery.has-video figure.g-main video").get(0)),
    highlights,
    gallery,
    included: $("ul.incl li")
      .map((_, li) => clean($(li).text()))
      .get(),
    itinerary,
    faqs,
  };
}

function parseDestination($: Doc, url: string): Omit<Destination, "cardAltitude" | "cardFromPrice"> {
  const slug = new URL(url).pathname.split("/")[2];
  return {
    slug,
    name: clean($(".dest-hero-body h1").text()),
    url,
    tagline: clean($(".dest-tagline").text()),
    flag: mediaUrl($(".dest-where img").attr("src")),
    image: img($, $("img.dest-hero-img").get(0)),
    experienceSlugs: $(".dest-first a.course")
      .map((_, a) => ($(a).attr("href") ?? "").split("/")[3])
      .get()
      .filter(Boolean),
  };
}

export function parsePolicy($: Doc, url: string, slug: Policy["slug"]): Policy {
  const body = $(".legal-body").first();
  const summary = clean(
    body
      .children("p")
      .map((_, p) => $(p).text())
      .get()
      .join(" "),
  );
  const sections: Array<{ heading: string; text: string }> = [];
  let group = "";
  // Most groups hold numbered .legal-item blocks, but some (e.g. "III. If We or the Operator
  // Cancel") are plain paragraphs under the h2. Collect both, in document order.
  body.find("h2, .legal-item, p, ul, ol").each((_, el) => {
    const $el = $(el);
    if ($el.is("h2")) {
      group = clean($el.text());
      return;
    }
    if ($el.is(".legal-item")) {
      const h = clean($el.find("h3").first().text());
      const text = textOf($, $el.clone().find("h3").first().remove().end());
      if (text) sections.push({ heading: group ? `${group} — ${h}` : h, text });
      return;
    }
    // Loose paragraph or list: skip the intro (direct children before any h2) and anything
    // already inside a .legal-item or a list we collected.
    if (!group || $el.parents(".legal-item, ul, ol").length) return;
    const text = textOf($, $el);
    if (!text) return;
    const last = sections.at(-1);
    if (last && last.heading === group) last.text = `${last.text} ${text}`;
    else sections.push({ heading: group, text });
  });
  return { slug, title: clean($("h1.legal-title").text()), url, summary, sections };
}

function parseArticle($: Doc, url: string): Article {
  const tag = clean($(".post-tag").first().text());
  return {
    slug: new URL(url).pathname.split("/")[2],
    title: clean($("h1.post-title").text()),
    url,
    lead: clean($(".post-lead").text()),
    ...(tag ? { tag } : {}),
    image: img($, $("img.post-hero-img").get(0)),
    sections: sectionsByHeading($, $(".post-flow").first(), "h2, h3"),
  };
}

function parseHome($: Doc) {
  const slugsIn = (label: string) =>
    $(`section.courses[aria-label="${label}"] a.course`)
      .map((_, a) => ($(a).attr("href") ?? "").split("/")[3])
      .get()
      .filter(Boolean);

  const cards = $("section.places a.place")
    .map((_, a) => {
      const $a = $(a);
      const spec: Record<string, string> = {};
      $a.find(".place-spec > div").each((_, d) => {
        spec[clean($(d).find("dt").text()).toLowerCase()] = clean($(d).find("dd").text());
      });
      return {
        slug: ($a.attr("href") ?? "").split("/")[2],
        image: img($, $a.find("img.place-img").get(0)),
        altitude: spec["altitude"],
        from: spec["from"],
      };
    })
    .get();

  return {
    cards,
    home: {
      hero: {
        title: clean($(".hero-content h1").text()),
        subtitle: clean($(".hero-sub").text()),
        image: img($, $("img.hero-bg").get(0))!,
      },
      logo: mediaUrl($("header.nav img").attr("src"))!,
      why: $(".why-card")
        .map((_, li) => ({ title: clean($(li).find("h3").text()), text: clean($(li).find("p").text()) }))
        .get(),
      firstJumpSlugs: slugsIn("Skydiving experiences"),
      learnSlugs: slugsIn("Skydiving courses"),
      reels: $("figure.reel-card")
        .map((_, fig) => {
          const $f = $(fig);
          const $v = $f.find("video");
          const poster = mediaUrl($v.attr("poster"));
          // The video src is set by script on their site; the file sits next to its poster.
          const src = mediaUrl($v.attr("src")) ?? poster?.replace(/\.jpg$/, ".mp4");
          return {
            country: clean($f.find(".reel-loc").contents().first().text()) || clean($f.find(".reel-loc").text()),
            flag: mediaUrl($f.find(".reel-loc img, img").first().attr("src")),
            title: clean($f.find("strong").first().text()),
            caption: clean($f.find("strong").first().next("span").text()),
            video: {
              kind: "video" as const,
              url: src!,
              alt: clean($v.attr("aria-label")),
              ...(poster ? { poster } : {}),
            },
          };
        })
        .get(),
      articleSlugs: $("ul.stories a.story-link")
        .map((_, a) => ($(a).attr("href") ?? "").split("/")[2])
        .get(),
      finaleImage: img($, $("img.finale-bg").get(0)),
    },
  };
}

// ---------- conflicts ----------

export function findConflicts(destinations: Destination[], experiences: Experience[]): Conflict[] {
  const out: Conflict[] = [];
  for (const d of destinations) {
    const exps = experiences.filter((e) => e.destinationSlug === d.slug);
    if (!exps.length) continue;
    if (d.cardFromPrice) {
      const prices = exps.flatMap((e) => e.options.map((o) => o.price));
      const cheapest = prices.reduce((a, b) => (b.amount < a.amount ? b : a));
      if (cheapest.currency !== d.cardFromPrice.currency || cheapest.amount !== d.cardFromPrice.amount) {
        out.push({
          field: "fromPrice",
          where: `homepage destination card "${d.name}"`,
          value: d.cardFromPrice.display,
          sourceOfTruth: `cheapest option on ${exps.map((e) => e.url).join(", ")}`,
          trustedValue: cheapest.display,
        });
      }
    }
    if (d.cardAltitude) {
      const digits = d.cardAltitude.replace(/[^0-9]/g, "");
      const text = exps.map((e) => [...e.facts, ...e.options.flatMap((o) => o.inclusions)].join(" ")).join(" ");
      const mentioned = [...text.matchAll(/(\d{1,2},?\d{3})\s*(ft|feet)/gi)].map((m) => m[1].replace(/,/g, ""));
      if (mentioned.length && !mentioned.includes(digits)) {
        out.push({
          field: "altitude",
          where: `homepage destination card "${d.name}"`,
          value: d.cardAltitude,
          sourceOfTruth: exps.map((e) => e.url).join(", "),
          trustedValue: [...new Set(mentioned)].map((n) => `${Number(n).toLocaleString("en-US")} ft`).join(" / "),
        });
      }
    }
  }
  return out;
}

// ---------- main ----------

async function main() {
  const sitemap = await (await fetch(`${ORIGIN}/sitemap.xml`, { headers: { "user-agent": UA } })).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const kindOf = (u: string) => {
    const parts = new URL(u).pathname.split("/").filter(Boolean);
    if (parts.length === 0) return "home";
    if (parts[0] === "destinations") return parts.length === 2 ? "destination" : "experience";
    if (parts[0] === "blog") return parts.length === 2 ? "article" : "blog-index";
    if (["cancellations", "terms", "privacy"].includes(parts[0])) return "policy";
    return "other";
  };

  let homeResult: ReturnType<typeof parseHome> | undefined;
  const destinations: Array<Omit<Destination, "cardAltitude" | "cardFromPrice">> = [];
  const experiences: Experience[] = [];
  const policies: Policy[] = [];
  const articles: Article[] = [];

  for (const url of urls) {
    const kind = kindOf(url);
    if (kind === "blog-index" || kind === "other") continue;
    process.stdout.write(`${kind.padEnd(12)} ${url}\n`);
    const $ = await load(url);
    if (kind === "home") homeResult = parseHome($);
    else if (kind === "destination") destinations.push(parseDestination($, url));
    else if (kind === "experience") experiences.push(parseExperience($, url));
    else if (kind === "policy") policies.push(parsePolicy($, url, new URL(url).pathname.slice(1) as Policy["slug"]));
    else if (kind === "article") articles.push(parseArticle($, url));
  }
  if (!homeResult) throw new Error("Homepage missing from sitemap");

  const fullDestinations: Destination[] = destinations.map((d) => {
    const card = homeResult!.cards.find((c) => c.slug === d.slug);
    return {
      ...d,
      ...(card?.altitude ? { cardAltitude: card.altitude } : {}),
      ...(card?.from ? { cardFromPrice: parseMoney(card.from) } : {}),
      image: d.image ?? card?.image,
      ...(card?.image ? { cardImage: card.image } : {}),
    };
  });

  const data = SiteData.parse({
    scrapedAt: new Date().toISOString(),
    source: ORIGIN,
    home: homeResult.home,
    destinations: fullDestinations,
    experiences,
    policies,
    articles,
  });
  const conflicts = findConflicts(data.destinations, data.experiences);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, "site.json"), JSON.stringify(data, null, 2) + "\n");
  fs.writeFileSync(path.join(OUT_DIR, "conflicts.json"), JSON.stringify(conflicts, null, 2) + "\n");

  console.log(
    `\n${data.destinations.length} destinations, ${data.experiences.length} experiences ` +
      `(${data.experiences.reduce((n, e) => n + e.options.length, 0)} options, ` +
      `${data.experiences.reduce((n, e) => n + e.faqs.length, 0)} FAQs), ` +
      `${data.policies.length} policies, ${data.articles.length} articles, ${conflicts.length} conflicts`,
  );
}

if (process.argv[1] && /scrape\.ts$/.test(process.argv[1])) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
