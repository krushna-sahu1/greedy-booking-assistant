import { describe, expect, it } from "vitest";
import { bookingReference, formatLike, validateBooking, validateCallback } from "./validate";

const now = new Date("2026-12-07T06:00:00Z");
const good = {
  experienceSlug: "sea-view-tandem-skydive-pattaya",
  optionId: "deluxe",
  date: "2026-12-20",
  people: 2,
  name: "Asha",
  phone: "+66 81 234 5678",
};

describe("validateBooking", () => {
  it("prices the booking from site.json", () => {
    const r = validateBooking(good, now);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.row).toMatchObject({ unit_price: 12500, total_price: 25000, currency: "THB", customer_phone: "+66812345678" });
    expect(r.display).toEqual({ unit: "฿12,500", total: "฿25,000" });
  });

  it("ignores any price the browser sends", () => {
    const r = validateBooking({ ...good, unit_price: 1, total_price: 2, currency: "USD" }, now);
    expect(r.ok && r.row.total_price).toBe(25000);
  });

  it.each([
    [{ optionId: "platinum" }, "optionId"],
    [{ experienceSlug: "bali" }, "experienceSlug"],
    [{ date: "2026-12-01" }, "date"],
    [{ people: 0 }, "people"],
    [{ people: 21 }, "people"],
    [{ phone: "call me" }, "phone"],
    [{ name: " " }, "name"],
    [{ email: "nope" }, "email"],
  ])("rejects %o", (patch, field) => {
    expect(validateBooking({ ...good, ...patch }, now)).toMatchObject({ ok: false, field });
  });
});

describe("validateCallback", () => {
  it("accepts a name and number and drops unknown experiences", () => {
    const r = validateCallback({ name: "Asha", phone: "+971 50 123 4567", experienceSlug: "nope", reason: "unknown_answer" });
    expect(r).toMatchObject({ ok: true, row: { phone: "+971501234567", experience_slug: null, reason: "unknown_answer" } });
  });
});

describe("helpers", () => {
  it("formats totals like the site", () => {
    expect(formatLike("AED 2,749", 5498)).toBe("AED 5,498");
    expect(formatLike("$750", 1500)).toBe("$1,500");
  });
  it("makes short references", () => {
    expect(bookingReference("3f9k2q7b-0000-4000-8000-000000000000")).toBe("GA-3F9K2Q7B");
  });
});
