/**
 * The assistant's tools. All read-only: they look things up in site.json and return data that the
 * chat renders as cards. Nothing here writes to the database; bookings and call-backs are saved
 * by /api/bookings and /api/callbacks when the user presses a button.
 *
 * Each tool returns full data for the UI (images, every option) and, through toModelOutput, a
 * compact JSON for the model: fewer tokens and no media URLs to copy into replies.
 */
import { tool } from "ai";
import { z } from "zod";
import { site } from "@/lib/data/site";
import {
  type ExperienceCardData,
  experienceDetails,
  experienceMedia,
  findExperiences,
  listDestinations,
  getPolicy,
  POLICY_NAMES,
  prepareBookingQuote,
} from "./knowledge";
import { formatDay } from "@/lib/dates";

const experienceSlugs = site.experiences.map((e) => e.slug) as [string, ...string[]];
const ExperienceSlug = z.enum(experienceSlugs).describe("Experience id from the catalogue in your instructions.");

const json = (value: unknown) => ({ type: "json" as const, value: JSON.parse(JSON.stringify(value)) });

/** What the model needs to talk about an experience: no images, prices as printed. */
function brief(e: ExperienceCardData) {
  return {
    id: e.slug,
    title: e.title,
    destination: e.destination,
    location: e.location,
    duration: e.duration,
    level: e.level,
    facts: e.facts,
    options: e.options.map((o) => ({
      optionId: o.id,
      name: o.name,
      badge: o.badge,
      price: `${o.price.display} per person`,
      includes: o.inclusions,
    })),
    ...(e.options.length === 1 ? { note: "This is the only package: do not ask the user to choose one." } : {}),
  };
}

export function createTools(now = new Date()) {
  return {
    listDestinations: tool({
      description:
        "List every destination and which experiences each one has (some have none). Use when the user asks where they can jump or names a place.",
      inputSchema: z.object({}),
      execute: async () => ({ destinations: listDestinations() }),
    }),

    showExperiences: tool({
      description:
        "Find experiences and SHOW them to the user as package cards (photo, price, what's included). Use whenever you suggest or compare packages. Filter by destination (name of a place or country), by kind, or by exact ids. Show only what answers the question: for 'the cheapest' set cheapestOnly; for one named package pass its id.",
      inputSchema: z.object({
        destination: z.string().optional().describe("A place or country the user named, e.g. 'Dubai', 'Thailand'."),
        kind: z.enum(["tandem", "course"]).optional().describe("tandem = first jump with an instructor; course = learn to jump solo."),
        ids: z.array(ExperienceSlug).optional().describe("Show exactly these experiences."),
        cheapestOnly: z
          .boolean()
          .optional()
          .describe("true when the user asks for the cheapest: shows only the lowest-priced experience (one per currency)."),
      }),
      execute: async ({ destination, kind, ids, cheapestOnly }) => findExperiences({ destination, kind, slugs: ids, cheapestOnly }),
      toModelOutput: ({ output }) =>
        json({
          shownToUserAsCards: output.experiences.length,
          replyRule:
            "The user can see every option, price and inclusion on the cards. Reply with one short sentence and ask what they want next. Do not list prices or inclusions. If the user asked for a price, copy the price string exactly as given (e.g. '฿9,500', never '9,500 THB' or '$9,500').",
          experiences: output.experiences.map(brief),
          note: output.note,
        }),
    }),

    getExperienceDetails: tool({
      description:
        "Full details of one experience: options and prices, what's included, itinerary, and its FAQs. Use before answering any specific question about an experience.",
      inputSchema: z.object({ id: ExperienceSlug }),
      execute: async ({ id }) => experienceDetails(id),
      toModelOutput: ({ output }) =>
        json(
          output.found
            ? { ...brief(output), intro: output.intro, included: output.included, itinerary: output.itinerary, faqs: output.faqs, ageLimit: output.ageLimit, weightLimit: output.weightLimit, siteRules: output.siteRules, siteRulesNote: "Terms that apply to every jump. For age use ageLimit and for weight use weightLimit (they already account for the Terms). For anything else where the Terms and this package's FAQs differ, say both and call requestHuman." }
            : output,
        ),
    }),

    showMedia: tool({
      description: "SHOW photos and/or videos of an experience inside the chat. Use when the user wants to see what it looks like.",
      inputSchema: z.object({
        id: ExperienceSlug,
        kind: z.enum(["photos", "videos", "all"]).default("all"),
      }),
      execute: async ({ id, kind }) => experienceMedia(id, kind),
      toModelOutput: ({ output }) =>
        json(
          output.found
            ? { shownToUser: output.items.map((i) => `${i.kind}: ${i.caption ?? i.alt}`), totals: output.totals }
            : output,
        ),
    }),

    getPolicy: tool({
      description:
        "Read a whole policy page, plus the site's four promises. 'cancellations': weather, rescheduling, refunds, cancelling, no-shows, how refunds are paid. 'terms': who can take part (age, ID, weight, medical), bookings and payment, safety, photos and video. For questions about one package (what to wear, what to bring there), use getExperienceDetails, which includes that package's FAQs.",
      inputSchema: z.object({ name: z.enum(POLICY_NAMES) }),
      execute: async ({ name }) => {
        const page = getPolicy(name);
        return page
          ? { found: true as const, ...page }
          : { found: false as const, note: "That policy is not on the site. Offer a human (requestHuman)." };
      },
      toModelOutput: ({ output }) =>
        json(
          output.found
            ? {
                title: output.title,
                summary: output.summary,
                sections: output.sections,
                promises: output.promises,
                note: "Answer only from this page. If it does not cover the question, say so and call requestHuman.",
              }
            : output,
        ),
    }),

    proposeBooking: tool({
      description:
        "Show the booking request card so the user can choose option, date and number of people, add their WhatsApp number and send the request. This does NOT book anything: it is a request, the team confirms it on WhatsApp, and nothing is saved until the user presses Send on the card. Use when the user wants to book.",
      inputSchema: z.object({
        id: ExperienceSlug,
        optionId: z.string().optional().describe("optionId from showExperiences/getExperienceDetails, if the user chose one."),
        date: z.string().optional().describe("Requested jump date as YYYY-MM-DD from the date table in your instructions, if the user gave one."),
        people: z.number().int().min(1).optional(),
      }),
      execute: async ({ id, optionId, date, people }) => prepareBookingQuote({ experienceSlug: id, optionId, date, people }, now),
      toModelOutput: ({ output }) =>
        json(
          output.ok
            ? {
                bookingCardShown: true,
                saved: false,
                experience: output.quote.experience.title,
                selectedOptionId: output.quote.selectedOptionId ?? "user chooses on the card",
                date: output.quote.date ? formatDay(output.quote.date) : "user chooses on the card",
                earliestBookableDay: formatDay(output.quote.minDate),
                people: output.quote.people,
                warnings: output.warnings,
                nextStep: "Tell the user to check the card, add their WhatsApp number and press Send booking request. It is a request the team confirms on WhatsApp. Do not say it is booked.",
              }
            : output,
        ),
    }),

    requestHuman: tool({
      description:
        "Offer a call back from a real person. Use when you don't know the answer, the user asks for a person, the question is medical or about their safety, or the request is outside what you can do.",
      inputSchema: z.object({
        reason: z.enum(["unknown_answer", "user_request", "medical_or_safety", "group_or_special_request"]),
        topic: z.string().max(300).describe("One line on what the user needs help with, for the person calling back."),
      }),
      execute: async ({ reason, topic }) => ({ shown: true, reason, topic }),
      toModelOutput: () =>
        json({
          callBackFormShown: true,
          sent: false,
          nobodyContactedYet: true,
          nextStep:
            "Nothing has been sent. Tell the user to leave their number in the form below and press Call me back, and we'll call them. Never say you contacted, reached out to or notified anyone. Don't ask for the number in chat.",
        }),
    }),
  };
}

export type ChatTools = ReturnType<typeof createTools>;
