import { describe, expect, it } from "vitest";
import { CALL_BACK_LINE, CONTACT_CLAIM, promisesPerson, withoutContactClaims } from "./handoff";

describe("CONTACT_CLAIM", () => {
  it.each([
    "I'm calling a team member now, the call back form will appear below.",
    "I’m connecting you with our team.",
    "I've reached out to a person who will call you back.",
    "I have notified our team.",
    "Our team has been notified and will call you.",
    "Someone is on their way to help.",
    "Because these two numbers disagree, I’ve brought a person into the conversation to confirm the exact rule.",
    "I've looped in our team.",
    "I'm arranging a call with a team member.",
  ])("flags %s", (s) => expect(CONTACT_CLAIM.test(s.replace(/’/g, "'"))).toBe(true));

  it.each([
    "Leave your number in the form below and we'll call you back.",
    "Fill in the form and a real person from our team will call you.",
    "The team confirms your date on WhatsApp.",
    "I've sent the booking request card above; the team confirms it on WhatsApp.",
    "I've shown the Pattaya jumps. Want to talk to someone from our team?",
  ])("leaves %s alone", (s) => expect(CONTACT_CLAIM.test(s)).toBe(false));
});

describe("withoutContactClaims", () => {
  it("swaps the false claim for the call-back line and keeps the rest", () => {
    const text = "Mount Abu allows up to 113 kg. I'm calling a team member now, the call back form will appear below.";
    expect(withoutContactClaims(text)).toBe(`Mount Abu allows up to 113 kg. ${CALL_BACK_LINE}`);
  });

  it("says the call-back line once", () => {
    const text = `I've contacted our team. ${CALL_BACK_LINE}`;
    expect(withoutContactClaims(text)).toBe(CALL_BACK_LINE);
  });

  it("says it once even when the model's copy has a curly apostrophe (seen live)", () => {
    const text = "There is a discrepancy. I'm calling a team member now.\n\nLeave your number in the form below and we’ll call you back.";
    expect(withoutContactClaims(text)).toBe(`There is a discrepancy. ${CALL_BACK_LINE}`);
  });

  it("does not touch a reply without a claim", () => {
    const text = "Your son can jump at 14 with a parent or guardian's consent.";
    expect(withoutContactClaims(text)).toBe(text);
  });
});

describe("promisesPerson", () => {
  it.each([
    "I'm calling a team member now, the call back form will appear below.",
    "A person will confirm your weight.",
    "Want to talk to someone from our team? I can arrange a call-back.",
    // A reply cut off mid-sentence on the live site, before the requestHuman call.
    "Because the weight-limit information differs, I need a person from the",
  ])("true for %s", (s) => expect(promisesPerson(s)).toBe(true));

  it.each([
    "Here are the jumps in Pattaya. Want to see the photos, or book one?",
    "This is a request; the team confirms your date on WhatsApp.",
  ])("false for %s", (s) => expect(promisesPerson(s)).toBe(false));
});
