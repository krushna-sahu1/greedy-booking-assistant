import "server-only";
import type { ConfirmedBooking } from "@/lib/ai/system-prompt";
import { bookingReference, type BookingRow } from "@/lib/booking/validate";
import { getExperience } from "@/lib/data/site";
import { db } from "./supabase";

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("SUPABASE_URL / SUPABASE_SECRET_KEY are not set");
    this.name = "DatabaseNotConfiguredError";
  }
}

export async function insertBooking(row: BookingRow): Promise<{ id: string; reference: string }> {
  const client = db();
  if (!client) throw new DatabaseNotConfiguredError();
  const { data, error } = await client.from("bookings").insert(row).select("id").single();
  if (error) throw error;
  return { id: data.id, reference: bookingReference(data.id) };
}

export async function insertCallback(row: {
  name: string;
  phone: string;
  topic: string | null;
  reason: string;
  experience_slug: string | null;
  chat_id: string | null;
}): Promise<{ id: string }> {
  const client = db();
  if (!client) throw new DatabaseNotConfiguredError();
  const { data, error } = await client.from("callback_requests").insert(row).select("id").single();
  if (error) throw error;
  return { id: data.id };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Look up bookings the browser says were confirmed in this chat. Only rows that exist are
 * returned, so the model is told about real bookings and nothing else.
 */
export async function confirmedBookings(ids: string[]): Promise<ConfirmedBooking[]> {
  const valid = ids.filter((id) => UUID.test(id));
  const client = db();
  if (!client || valid.length === 0) return [];
  const { data, error } = await client
    .from("bookings")
    .select("id, experience_slug, option_name, jump_date, people")
    .in("id", valid);
  if (error) throw error;
  return data.map((b) => ({
    reference: bookingReference(b.id),
    experience: getExperience(b.experience_slug)?.title ?? b.experience_slug,
    option: b.option_name,
    date: b.jump_date,
    people: b.people,
  }));
}

/** Tiny read used by the keep-alive cron so the free Supabase project is not paused. */
export async function ping(): Promise<boolean> {
  const client = db();
  if (!client) return false;
  const { error } = await client.from("bookings").select("id", { head: true, count: "exact" }).limit(1);
  return !error;
}
