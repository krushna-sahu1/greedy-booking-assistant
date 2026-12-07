/**
 * Validates a booking or call-back the user confirmed, and works out the price from site.json.
 * Pure: no database. The server never trusts a price, total or option name from the browser.
 */
import { z } from "zod";
import { MAX_PEOPLE, validDate } from "@/lib/ai/knowledge";
import { getExperience } from "@/lib/data/site";
import { earliestBookable } from "@/lib/dates";

const Phone = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s().-]/g, ""))
  .pipe(z.string().regex(/^\+?\d{6,20}$/, "Enter a phone number with country code, e.g. +971 50 123 4567"));

export const BookingRequest = z.object({
  experienceSlug: z.string().min(1).max(120),
  optionId: z.string().min(1).max(120),
  date: z.string(),
  people: z.number().int().min(1).max(MAX_PEOPLE),
  name: z.string().trim().min(1, "Enter your name").max(120),
  phone: Phone,
  email: z.union([z.email("Enter a valid email").max(200), z.literal("")]).optional(),
  notes: z.string().trim().max(1000).optional(),
  chatId: z.string().max(120).optional(),
});
export type BookingRequest = z.input<typeof BookingRequest>;

export type BookingRow = {
  experience_slug: string;
  option_id: string;
  option_name: string;
  jump_date: string;
  people: number;
  unit_price: number;
  total_price: number;
  currency: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  notes: string | null;
  chat_id: string | null;
};

export type Invalid = { ok: false; field?: string; message: string };

export function validateBooking(input: unknown, now = new Date()): { ok: true; row: BookingRow; display: { unit: string; total: string } } | Invalid {
  const parsed = BookingRequest.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, field: issue.path.join("."), message: issue.message };
  }
  const b = parsed.data;
  const experience = getExperience(b.experienceSlug);
  if (!experience) return { ok: false, field: "experienceSlug", message: "That experience is not available." };
  const option = experience.options.find((o) => o.id === b.optionId);
  if (!option) return { ok: false, field: "optionId", message: "Choose a package." };
  // Earliest bookable day is tomorrow in the dropzone's own timezone (same rule as the calendar).
  const date = validDate(b.date, earliestBookable(experience.destinationSlug, now));
  if (!date.ok || !date.date) return { ok: false, field: "date", message: date.ok ? "Choose a date." : date.reason };

  const unit = option.price.amount;
  const total = unit * b.people;
  return {
    ok: true,
    row: {
      experience_slug: experience.slug,
      option_id: option.id,
      option_name: `${experience.title}: ${option.name}`,
      jump_date: date.date,
      people: b.people,
      unit_price: unit,
      total_price: total,
      currency: option.price.currency,
      customer_name: b.name,
      customer_phone: b.phone,
      customer_email: b.email || null,
      notes: b.notes || null,
      chat_id: b.chatId ?? null,
    },
    display: { unit: option.price.display, total: formatLike(option.price.display, total) },
  };
}

/** Format an amount the way the site formats this currency: "AED 2,749" -> "AED 5,498". */
export function formatLike(display: string, amount: number): string {
  return display.replace(/[\d,.]+/, amount.toLocaleString("en-US"));
}

export const CallbackRequest = z.object({
  name: z.string().trim().min(1, "Enter your name").max(120),
  phone: Phone,
  topic: z.string().trim().max(1000).optional(),
  reason: z.enum(["user_request", "unknown_answer", "model_error"]).default("user_request"),
  experienceSlug: z.string().max(120).optional(),
  chatId: z.string().max(120).optional(),
});

export function validateCallback(input: unknown) {
  const parsed = CallbackRequest.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false as const, field: issue.path.join("."), message: issue.message };
  }
  const c = parsed.data;
  return {
    ok: true as const,
    row: {
      name: c.name,
      phone: c.phone,
      topic: c.topic || null,
      reason: c.reason,
      experience_slug: c.experienceSlug && getExperience(c.experienceSlug) ? c.experienceSlug : null,
      chat_id: c.chatId ?? null,
    },
  };
}

/** Short, readable reference for a booking id: "GA-3F9K2Q7B". */
export function bookingReference(id: string): string {
  return `GA-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}
