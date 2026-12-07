/**
 * All date logic in one place. Dates are plain YYYY-MM-DD strings in a named timezone, never the
 * server's or browser's clock as-is: at 01:30 in India the UTC date is still yesterday.
 */

/** Where each destination's dropzone is. Not on the site as data; set from the city names. */
export const DESTINATION_TIMEZONES: Record<string, string> = {
  pattaya: "Asia/Bangkok",
  nepal: "Asia/Kathmandu",
  "mount-abu": "Asia/Kolkata",
  dubai: "Asia/Dubai",
  indonesia: "Asia/Makassar",
  russia: "Europe/Moscow",
};

export function isTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** The calendar date it is right now in `tz`, as YYYY-MM-DD. */
export function dateIn(tz: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Earliest bookable day at a dropzone: tomorrow in its local time. Same-day jumps go to a person. */
export function earliestBookable(destinationSlug: string, now = new Date()): string {
  return addDays(dateIn(DESTINATION_TIMEZONES[destinationSlug] ?? "UTC", now), 1);
}

/** "Tuesday 8 December", with the year only when it is not the current one ("Friday 8 January 2027"). */
export function formatDay(iso: string, currentYear?: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const withYear = currentYear !== undefined && iso.slice(0, 4) !== currentYear;
  return d
    .toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC" })
    .replace(",", "");
}
