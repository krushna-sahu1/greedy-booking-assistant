import { z } from "zod";

/** Every fact the assistant can state lives in one of these shapes. Built by scripts/scrape.ts. */

export const Money = z.object({
  amount: z.number().nonnegative(),
  /** ISO 4217 code, e.g. "AED", "THB", "INR", "USD". */
  currency: z.string().length(3),
  /** Exactly as the site prints it, e.g. "AED 2,749", "฿9,500", "$750". Quote this to users. */
  display: z.string().min(1),
});
export type Money = z.infer<typeof Money>;

export const Media = z.object({
  kind: z.enum(["image", "video"]),
  url: z.url(),
  alt: z.string(),
  poster: z.url().optional(),
  caption: z.string().optional(),
});
export type Media = z.infer<typeof Media>;

export const ExperienceOption = z.object({
  /** Stable id within the experience, derived from the name ("photos-video", "vip"). */
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  badge: z.string().optional(),
  description: z.string(),
  inclusions: z.array(z.string()).min(1),
  price: Money,
  priceUnit: z.literal("per person"),
  image: Media.optional(),
});
export type ExperienceOption = z.infer<typeof ExperienceOption>;

export const Faq = z.object({ question: z.string().min(1), answer: z.string().min(1) });
export type Faq = z.infer<typeof Faq>;

export const ItineraryStep = z.object({
  label: z.string(),
  title: z.string(),
  text: z.string(),
  image: Media.optional(),
});

export const Experience = z.object({
  slug: z.string(),
  destinationSlug: z.string(),
  url: z.url(),
  title: z.string().min(1),
  kind: z.enum(["tandem", "course"]),
  /** "Dubai, United Arab Emirates" */
  location: z.string(),
  country: z.string(),
  duration: z.string(),
  /** Difficulty as the site shows it, e.g. "Easy". */
  level: z.string().optional(),
  /** The "at a glance" facts as written, e.g. "Palm Dropzone, Dubai", "13,000 ft". */
  facts: z.array(z.string()),
  intro: z.string(),
  options: z.array(ExperienceOption).min(1),
  fromPrice: Money,
  heroVideo: Media.optional(),
  highlights: z.array(Media),
  gallery: z.array(Media),
  included: z.array(z.string()),
  itinerary: z.array(ItineraryStep),
  faqs: z.array(Faq),
});
export type Experience = z.infer<typeof Experience>;

export const Destination = z.object({
  slug: z.string(),
  name: z.string(),
  url: z.url(),
  tagline: z.string(),
  flag: z.url().optional(),
  image: Media.optional(),
  /** Photo used on the homepage destination card. */
  cardImage: Media.optional(),
  /** As shown on the homepage card. May disagree with package pages: see conflicts. */
  cardAltitude: z.string().optional(),
  cardFromPrice: Money.optional(),
  experienceSlugs: z.array(z.string()),
});
export type Destination = z.infer<typeof Destination>;

export const Section = z.object({ heading: z.string(), text: z.string() });

export const Policy = z.object({
  slug: z.enum(["cancellations", "terms", "privacy"]),
  title: z.string(),
  url: z.url(),
  summary: z.string(),
  sections: z.array(Section),
});
export type Policy = z.infer<typeof Policy>;

export const Article = z.object({
  slug: z.string(),
  title: z.string(),
  url: z.url(),
  lead: z.string(),
  tag: z.string().optional(),
  image: Media.optional(),
  sections: z.array(Section),
});
export type Article = z.infer<typeof Article>;

export const Reel = z.object({
  country: z.string(),
  flag: z.url().optional(),
  title: z.string(),
  caption: z.string(),
  video: Media,
});

export const Home = z.object({
  hero: z.object({ title: z.string(), subtitle: z.string(), image: Media }),
  logo: z.url(),
  why: z.array(z.object({ title: z.string(), text: z.string() })).length(4),
  firstJumpSlugs: z.array(z.string()),
  learnSlugs: z.array(z.string()),
  reels: z.array(Reel),
  articleSlugs: z.array(z.string()),
  finaleImage: Media.optional(),
});

export const Conflict = z.object({
  field: z.string(),
  where: z.string(),
  value: z.string(),
  sourceOfTruth: z.string(),
  trustedValue: z.string(),
});
export type Conflict = z.infer<typeof Conflict>;

export const SiteData = z.object({
  scrapedAt: z.iso.datetime(),
  source: z.literal("https://greedyadventures.com"),
  home: Home,
  destinations: z.array(Destination).min(1),
  experiences: z.array(Experience).min(1),
  policies: z.array(Policy),
  articles: z.array(Article),
});
export type SiteData = z.infer<typeof SiteData>;
