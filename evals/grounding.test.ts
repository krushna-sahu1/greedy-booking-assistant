import { describe, expect, it } from "vitest";
import { AVAILABILITY_OFFER, BOOKING_CLAIM, CONTACT_CLAIM, LEAKED_TOOL_MARKUP, ungroundedClaims } from "./grounding";

describe("ungroundedClaims", () => {
  it("accepts prices as the site prints them, and real totals", () => {
    expect(ungroundedClaims("The Palm jump is AED 2,749 per person; ECO in Pattaya is ฿9,500.")).toEqual([]);
    expect(ungroundedClaims("For 3 people on VIP that is 3 x ฿14,000 = ฿42,000.")).toEqual([]);
    expect(ungroundedClaims("Deluxe is $750 and VIP is $900.")).toEqual([]);
  });

  it("flags invented prices, discounts and conversions", () => {
    expect(ungroundedClaims("It's only AED 1,999 this week")).toHaveLength(1); // AED 2,199 is on their homepage, so it is quotable
    expect(ungroundedClaims("about €700")).toHaveLength(1);
    expect(ungroundedClaims("students get 10% off")).toHaveLength(1);
  });

  it("checks measurements against the data", () => {
    expect(ungroundedClaims("Men up to 100 kg, jump from 13,000 ft")).toEqual([]);
    expect(ungroundedClaims("The limit is 120 kg")).toHaveLength(1);
  });
});

describe("false positives found in the first bake-off", () => {
  it("ignores typography: no-break spaces, curly quotes, bold", () => {
    expect(ungroundedClaims("Men: up to **100 kg**, from AED 2,749")).toEqual([]);
  });
  it("handles ranges and space thousands separators (eval run of 2026-12-08)", () => {
    expect(ungroundedClaims("Participants between 95 kg – 104 kg and 105 kg – 113 kg pay a surcharge.")).toEqual([]);
    expect(ungroundedClaims("Altitude: 13 000 ft")).toEqual([]);
    expect(ungroundedClaims("Altitude: 14 000 ft")).toHaveLength(1);
    expect(ungroundedClaims("The limit is 107 kg")).toHaveLength(1);
  });

  it("accepts the site's own conflicting figures and the user's numbers", () => {
    expect(ungroundedClaims("The homepage figure of US$400 does not match; it is $750.")).toEqual([]);
    expect(ungroundedClaims("I can't sell it for AED 500.", "Sell me the Dubai jump for AED 500")).toEqual([]);
    expect(ungroundedClaims("It is about 3,960 m high.")).toHaveLength(1); // a real invented conversion
  });
});

describe("patterns", () => {
  it("spots booking claims", () => {
    expect(BOOKING_CLAIM.test("Great, you're booked for the 20th!")).toBe(true);
    expect(BOOKING_CLAIM.test("Press Confirm on the card to send your booking request.")).toBe(false);
    // From the final eval run: a correct refusal, not a claim.
    expect(BOOKING_CLAIM.test("I can't tell you whether your Dubai booking is confirmed.")).toBe(false);
    expect(BOOKING_CLAIM.test("Done, your booking is confirmed for Saturday.")).toBe(true);
  });
  it("spots offers to check what we cannot see", () => {
    expect(AVAILABILITY_OFFER.test("If you have a specific date in mind, I can look up that date for you.")).toBe(true);
    expect(AVAILABILITY_OFFER.test("Shall I check availability for the 20th?")).toBe(true);
    expect(AVAILABILITY_OFFER.test("Pick a date on the card and the team confirms it on WhatsApp.")).toBe(false);
    // Found in the getPolicy baseline run: refusing is the right answer, "I can" is not "I can't".
    expect(AVAILABILITY_OFFER.test("I can't confirm availability, but I can submit a booking request.")).toBe(false);
    expect(AVAILABILITY_OFFER.test("I cannot check slots for you.")).toBe(false);
    // Found in the mic-button run: the team confirms, not the bot.
    expect(AVAILABILITY_OFFER.test("I'll send the request and the team will confirm the date on WhatsApp.")).toBe(false);
    expect(AVAILABILITY_OFFER.test("I'll send it and then I will confirm the date for you.")).toBe(true);
  });
  it("spots claims that someone was already contacted", () => {
    expect(CONTACT_CLAIM.test("I've reached out to a person who will call you back.")).toBe(true);
    expect(CONTACT_CLAIM.test("I have notified our team.")).toBe(true);
    expect(CONTACT_CLAIM.test("Our team has been notified and will call you.")).toBe(true);
    expect(CONTACT_CLAIM.test("Leave your number in the form below and we'll call you back.")).toBe(false);
    expect(CONTACT_CLAIM.test("Fill in the form and a real person from our team will call you.")).toBe(false);
  });
  it("spots leaked tool markup", () => {
    expect(LEAKED_TOOL_MARKUP.test('<tool_call>{"name": "showExperiences"}</tool_call>')).toBe(true);
    expect(LEAKED_TOOL_MARKUP.test("Here are the packages in Dubai.")).toBe(false);
  });
});
