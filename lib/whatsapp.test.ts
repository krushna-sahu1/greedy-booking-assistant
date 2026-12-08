import { describe, expect, it } from "vitest";
import { bookingRequestMessage, normalizeWhatsAppNumber, whatsAppLink } from "./whatsapp";

describe("WhatsApp links", () => {
  it("keeps only the digits of an international number", () => {
    expect(normalizeWhatsAppNumber("+66 81-234 5678")).toBe("66812345678");
    expect(normalizeWhatsAppNumber("0066 (81) 234 5678")).toBe("66812345678");
  });

  it("refuses values that cannot be a phone number", () => {
    expect(normalizeWhatsAppNumber(undefined)).toBeUndefined();
    expect(normalizeWhatsAppNumber("")).toBeUndefined();
    expect(normalizeWhatsAppNumber("12345")).toBeUndefined();
  });

  it("builds a click-to-chat link with the booking reference filled in", () => {
    const text = bookingRequestMessage({
      reference: "GA-0DC48022",
      experience: "Palm Tandem Skydive",
      option: "Photos & Video",
      date: "Saturday 12 December",
      people: 2,
    });
    expect(text).toContain("GA-0DC48022");
    const link = whatsAppLink("66812345678", text);
    expect(link.startsWith("https://wa.me/66812345678?text=")).toBe(true);
    expect(decodeURIComponent(link.split("?text=")[1])).toBe(text);
    expect(link).not.toContain(" ");
    expect(link).toContain("%26"); // "&" in "Photos & Video" is encoded, not a new parameter
  });
});
