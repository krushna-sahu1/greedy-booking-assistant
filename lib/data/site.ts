import conflictsRaw from "./conflicts.json";
import { Conflict, type Destination, type Experience, type Media, SiteData } from "./schema";
import raw from "./site.json";

/** The scraped site, validated once at module load. The only source of facts in the app. */
export const site: SiteData = SiteData.parse(raw);
export const conflicts: Conflict[] = conflictsRaw.map((c) => Conflict.parse(c));

export function getExperience(slug: string): Experience | undefined {
  return site.experiences.find((e) => e.slug === slug);
}

export function getDestination(slug: string): Destination | undefined {
  return site.destinations.find((d) => d.slug === slug);
}

export function experiencesIn(destinationSlug: string): Experience[] {
  return site.experiences.filter((e) => e.destinationSlug === destinationSlug);
}

/** The photo that represents an experience on cards: hero video poster, else first photo. */
export function coverImage(e: Experience): Media | undefined {
  if (e.heroVideo?.poster) return { kind: "image", url: e.heroVideo.poster, alt: e.heroVideo.alt || e.title };
  return e.gallery[0] ?? e.options.find((o) => o.image)?.image;
}

/**
 * Altitude and "from" price for a homepage destination card. Where the homepage card disagrees
 * with the package pages we show the package-page value, so the page and the bot never
 * contradict each other (see docs/DECISIONS.md).
 */
export function destinationCard(d: Destination): { altitude?: string; from?: string } {
  const exps = experiencesIn(d.slug);
  if (!exps.length) return {};
  const where = `homepage destination card "${d.name}"`;
  const fixed = (field: string) => conflicts.find((c) => c.where === where && c.field === field)?.trustedValue;
  const cheapest = exps
    .flatMap((e) => e.options.map((o) => o.price))
    .reduce((a, b) => (b.amount < a.amount ? b : a));
  return {
    altitude: fixed("altitude") ?? d.cardAltitude,
    from: fixed("fromPrice") ?? cheapest.display,
  };
}
