/**
 * Read-only lookups over site.json that the assistant's tools wrap. Pure functions, no model:
 * every fact the bot can state passes through here, so this is where grounding is tested.
 */
import { earliestBookable, formatDay } from "@/lib/dates";
import { coverImage, experiencesIn, getExperience, site } from "@/lib/data/site";
import type { Experience, ExperienceOption, Media, Money } from "@/lib/data/schema";

// ---------- shapes returned to the model and rendered by the chat cards ----------

export type OptionSummary = Pick<ExperienceOption, "id" | "name" | "badge" | "description" | "inclusions"> & {
  price: Money;
};

export type ExperienceCardData = {
  slug: string;
  title: string;
  kind: Experience["kind"];
  destination: string;
  location: string;
  duration: string;
  level?: string;
  facts: string[];
  fromPrice: Money;
  image?: Media;
  url: string;
  options: OptionSummary[];
};

export type MediaItem = Media & { experience: string };

// ---------- helpers ----------

function option(o: ExperienceOption): OptionSummary {
  return { id: o.id, name: o.name, badge: o.badge, description: o.description, inclusions: o.inclusions, price: o.price };
}

export function toCard(e: Experience): ExperienceCardData {
  const destination = site.destinations.find((d) => d.slug === e.destinationSlug);
  return {
    slug: e.slug,
    title: e.title,
    kind: e.kind,
    destination: destination?.name ?? e.destinationSlug,
    location: e.location,
    duration: e.duration,
    level: e.level,
    facts: e.facts,
    fromPrice: e.fromPrice,
    image: coverImage(e),
    url: e.url,
    options: e.options.map(option),
  };
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Resolve "Dubai", "pokhara", "mount abu", "thailand" etc. to a destination slug. */
export function resolveDestination(text: string): string | undefined {
  const q = norm(text);
  if (!q) return undefined;
  for (const d of site.destinations) {
    if (norm(d.name) === q || d.slug === q.replace(/ /g, "-")) return d.slug;
  }
  // Country names and towns that appear in experience locations ("Pattaya, Thailand", "Pokhara").
  for (const e of site.experiences) {
    const hay = norm(`${e.location} ${e.country} ${e.title}`);
    if (hay.split(" ").includes(q) || hay.includes(q)) return e.destinationSlug;
  }
  for (const d of site.destinations) if (norm(d.name).includes(q) || q.includes(norm(d.name))) return d.slug;
  return undefined;
}

// ---------- lookups ----------

export function listDestinations() {
  return site.destinations.map((d) => {
    const exps = experiencesIn(d.slug);
    return {
      slug: d.slug,
      name: d.name,
      tagline: d.tagline,
      experiences: exps.map((e) => ({ slug: e.slug, title: e.title, kind: e.kind, fromPrice: e.fromPrice.display })),
      ...(exps.length === 0 ? { note: "No experiences are currently listed for this destination." } : {}),
    };
  });
}

export function findExperiences(filter: { destination?: string; kind?: Experience["kind"]; slugs?: string[] }) {
  let list = site.experiences;
  let destinationSlug: string | undefined;
  if (filter.slugs?.length) list = list.filter((e) => filter.slugs!.includes(e.slug));
  if (filter.destination) {
    destinationSlug = resolveDestination(filter.destination);
    if (!destinationSlug) {
      return {
        experiences: [],
        note: `"${filter.destination}" is not one of our destinations. We list: ${site.destinations.map((d) => d.name).join(", ")}.`,
      };
    }
    list = list.filter((e) => e.destinationSlug === destinationSlug);
  }
  if (filter.kind) list = list.filter((e) => e.kind === filter.kind);
  const name = destinationSlug ? site.destinations.find((d) => d.slug === destinationSlug)?.name : undefined;
  return {
    experiences: list.map(toCard),
    ...(list.length === 0
      ? { note: name ? `No ${filter.kind ?? ""} experiences are currently listed for ${name}.`.replace("  ", " ") : "No matching experiences." }
      : {}),
  };
}

export function experienceDetails(slug: string) {
  const e = getExperience(slug);
  if (!e) return { found: false as const, note: `No experience with id "${slug}".`, knownIds: site.experiences.map((x) => x.slug) };
  return {
    found: true as const,
    ...toCard(e),
    intro: e.intro,
    included: e.included,
    itinerary: e.itinerary.map((s) => ({ step: s.label, title: s.title, text: s.text })),
    faqs: e.faqs,
    // The Terms' participation rules (age, ID, weight, medical) apply to every jump. They come with
    // every experience so the model sees both pages: e.g. the Terms' 100 kg limit next to a FAQ
    // that says 113 kg, or the rule that younger ages with a guardian are set per experience.
    siteRules: siteRequirements(),
  };
}

export function siteRequirements(): { title: string; text: string; url: string } | undefined {
  const terms = site.policies.find((p) => p.slug === "terms");
  const section = terms?.sections.find((s) => /Requirements/i.test(s.heading));
  return terms && section ? { title: `${terms.title}: ${section.heading}`, text: section.text, url: terms.url } : undefined;
}

export function experienceMedia(slug: string, kind: "photos" | "videos" | "all" = "all", limit = 8) {
  const e = getExperience(slug);
  if (!e) return { found: false as const, note: `No experience with id "${slug}".`, items: [] as MediaItem[] };
  const videos = [...(e.heroVideo ? [e.heroVideo] : []), ...e.highlights];
  const photos = e.gallery;
  const pick = kind === "photos" ? photos : kind === "videos" ? videos : [...videos.slice(0, 3), ...photos];
  return {
    found: true as const,
    experience: e.title,
    items: pick.slice(0, limit).map((m) => ({ ...m, experience: e.title })),
    totals: { photos: photos.length, videos: videos.length },
  };
}

// ---------- policies: whole pages, no search ----------

export const POLICY_NAMES = ["cancellations", "terms"] as const;
export type PolicyName = (typeof POLICY_NAMES)[number];

export type PolicyPage = {
  name: PolicyName;
  title: string;
  url: string;
  summary: string;
  sections: Array<{ heading: string; text: string }>;
  /** The four promises on the homepage ("Free weather reschedule: Or your money back"). */
  promises: Array<{ title: string; text: string }>;
};

/**
 * A whole policy page. The cancellation policy is about 900 tokens and the terms about 1,200, so
 * the model reads the full text instead of search fragments: nothing relevant can be ranked out.
 * Package FAQs are not here; they come with each package from experienceDetails().
 */
export function getPolicy(name: PolicyName): PolicyPage | undefined {
  const p = site.policies.find((x) => x.slug === name);
  if (!p) return undefined;
  return { name, title: p.title, url: p.url, summary: p.summary, sections: p.sections, promises: site.home.why };
}


// ---------- booking quote (no writes) ----------

export const MAX_PEOPLE = 20;

export type BookingQuote = {
  experience: ExperienceCardData;
  selectedOptionId?: string;
  date?: string;
  people: number;
  /** Earliest bookable day: tomorrow in the dropzone's timezone. The calendar and /api/bookings use the same rule. */
  minDate: string;
  /** Last bookable day (a year after minDate). */
  maxDate: string;
  /** Shown on the card: dates and slots are confirmed by the team on WhatsApp. */
  availabilityNote: string;
};

/**
 * Is `date` a day we can request? `minDate` is the earliest bookable day at that dropzone
 * (tomorrow there, see lib/dates.ts); anything up to a year later is allowed.
 */
export function validDate(date: string | undefined, minDate: string): { ok: true; date?: string } | { ok: false; reason: string } {
  if (!date) return { ok: true };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    return { ok: false, reason: `"${date}" is not a valid date (use YYYY-MM-DD).` };
  }
  if (date < minDate) {
    return { ok: false, reason: `${formatDay(date)} is too soon: the earliest day we can request is ${formatDay(minDate)}.` };
  }
  if (date > maxBookable(minDate)) return { ok: false, reason: `${formatDay(date, minDate.slice(0, 4))} is more than a year away.` };
  return { ok: true, date };
}

export function maxBookable(minDate: string): string {
  const max = new Date(`${minDate}T00:00:00Z`);
  max.setUTCFullYear(max.getUTCFullYear() + 1);
  return max.toISOString().slice(0, 10);
}

export function prepareBookingQuote(
  input: { experienceSlug: string; optionId?: string; date?: string; people?: number },
  now = new Date(),
): { ok: true; quote: BookingQuote; warnings: string[] } | { ok: false; reason: string; knownIds?: string[] } {
  const e = getExperience(input.experienceSlug);
  if (!e) return { ok: false, reason: `No experience with id "${input.experienceSlug}".`, knownIds: site.experiences.map((x) => x.slug) };
  const minDate = earliestBookable(e.destinationSlug, now);
  const warnings: string[] = [];
  let selectedOptionId: string | undefined;
  if (input.optionId) {
    const match = e.options.find((o) => o.id === input.optionId || norm(o.name) === norm(input.optionId!));
    if (match) selectedOptionId = match.id;
    else warnings.push(`"${input.optionId}" is not an option of ${e.title}; the user picks one on the card. Options: ${e.options.map((o) => o.name).join(", ")}.`);
  } else if (e.options.length === 1) {
    selectedOptionId = e.options[0].id;
  }
  const d = validDate(input.date, minDate);
  if (!d.ok) warnings.push(`${d.reason} The user picks a date on the card; for anything sooner, offer a human.`);
  const people = Math.min(Math.max(Math.round(input.people ?? 1), 1), MAX_PEOPLE);
  if (input.people && input.people > MAX_PEOPLE) warnings.push(`Groups larger than ${MAX_PEOPLE} need a human; offer one.`);
  return {
    ok: true,
    quote: {
      experience: toCard(e),
      selectedOptionId,
      date: d.ok ? d.date : undefined,
      people,
      minDate,
      maxDate: maxBookable(minDate),
      availabilityNote: "We confirm your date and time with you on WhatsApp.",
    },
    warnings,
  };
}
