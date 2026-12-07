import { describe, expect, it } from "vitest";
import { prepareBookingQuote, validDate } from "@/lib/ai/knowledge";
import { systemPrompt } from "@/lib/ai/system-prompt";
import { validateBooking } from "@/lib/booking/validate";
import { site } from "@/lib/data/site";
import { addDays, dateIn, DESTINATION_TIMEZONES, earliestBookable, formatDay, isTimeZone } from "./dates";

// 01:30 in India on 8 December 2026 is still 7 December in UTC: the bug a user hit on localhost.
const lateNightIndia = new Date("2026-12-07T20:00:00Z");

describe("dropzone dates", () => {
  it("knows the timezone of every destination that has experiences", () => {
    for (const d of site.destinations) {
      if (d.experienceSlugs.length) expect(isTimeZone(DESTINATION_TIMEZONES[d.slug]), d.slug).toBe(true);
    }
  });

  it("uses local time, not UTC", () => {
    expect(dateIn("UTC", lateNightIndia)).toBe("2026-12-07");
    expect(dateIn("Asia/Kolkata", lateNightIndia)).toBe("2026-12-08");
  });

  it("makes tomorrow, in the dropzone's timezone, the earliest bookable day", () => {
    expect(earliestBookable("mount-abu", lateNightIndia)).toBe("2026-12-09");
    expect(earliestBookable("dubai", lateNightIndia)).toBe("2026-12-09"); // 00:00 on the 8th in Dubai
    expect(earliestBookable("dubai", new Date("2026-12-07T19:00:00Z"))).toBe("2026-12-08"); // 23:00 on the 7th
  });

  it("refuses today and yesterday at the dropzone, on the card quote and on the server", () => {
    const quote = prepareBookingQuote({ experienceSlug: "mount-abu-tandem-skydiving", date: "2026-12-08" }, lateNightIndia);
    expect(quote.ok && quote.quote.minDate).toBe("2026-12-09");
    expect(quote.ok && quote.quote.date).toBeUndefined();
    const saved = validateBooking(
      { experienceSlug: "mount-abu-tandem-skydiving", optionId: "handycam-video", date: "2026-12-08", people: 1, name: "A", phone: "+919876543210" },
      lateNightIndia,
    );
    expect(saved).toMatchObject({ ok: false, field: "date" });
    expect(validDate("2026-12-07", "2026-12-09")).toMatchObject({ ok: false });
  });

  it("gives the model today and tomorrow in the user's timezone", () => {
    const prompt = systemPrompt({ now: lateNightIndia, timeZone: "Asia/Kolkata" });
    expect(prompt).toContain("today: Tuesday 8 December = 2026-12-08");
    expect(prompt).toContain("tomorrow: Wednesday 9 December = 2026-12-09");
    expect(prompt).not.toContain("Monday 7 December");
  });

  it("formats days the way people say them", () => {
    expect(formatDay("2026-12-08")).toBe("Tuesday 8 December");
    expect(formatDay("2027-01-08", "2026")).toBe("Friday 8 January 2027");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
