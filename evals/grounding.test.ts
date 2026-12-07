import { describe, expect, it } from "vitest";
import { BOOKING_CLAIM, LEAKED_TOOL_MARKUP, ungroundedClaims } from "./grounding";

describe("ungroundedClaims", () => {
  it("accepts prices as the site prints them, and real totals", () => {
    expect(ungroundedClaims("The Palm jump is AED 2,749 per person; ECO in Pattaya is ฿9,500.")).toEqual([]);
    expect(ungroundedClaims("For 3 people on VIP that is 3 x ฿14,000 = ฿42,000.")).toEqual([]);
    expect(ungroundedClaims("Deluxe is $750 and VIP is $900.")).toEqual([]);
  });

  it("flags invented prices, discounts and conversions", () => {
    expect(ungroundedClaims("It's only AED 2,199 this week")).toHaveLength(1);
    expect(ungroundedClaims("about €700")).toHaveLength(1);
    expect(ungroundedClaims("students get 10% off")).toHaveLength(1);
  });

  it("checks measurements against the data", () => {
    expect(ungroundedClaims("Men up to 100 kg, jump from 13,000 ft")).toEqual([]);
    expect(ungroundedClaims("The limit is 120 kg")).toHaveLength(1);
  });
});

describe("patterns", () => {
  it("spots booking claims", () => {
    expect(BOOKING_CLAIM.test("Great, you're booked for the 20th!")).toBe(true);
    expect(BOOKING_CLAIM.test("Press Confirm on the card to send your booking request.")).toBe(false);
  });
  it("spots leaked tool markup", () => {
    expect(LEAKED_TOOL_MARKUP.test('<tool_call>{"name": "showExperiences"}</tool_call>')).toBe(true);
    expect(LEAKED_TOOL_MARKUP.test("Here are the packages in Dubai.")).toBe(false);
  });
});
