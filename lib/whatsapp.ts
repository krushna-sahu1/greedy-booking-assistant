/**
 * "Message us on WhatsApp" links. Format from WhatsApp's help page "How to use click to chat"
 * (faq.whatsapp.com/5913398998672934, read 2026-12-08): https://wa.me/<number>?text=<urlencoded>,
 * the number in full international format without "+", zeros, brackets or dashes.
 *
 * The site does not publish its WhatsApp number, so it is configuration, not data:
 * NEXT_PUBLIC_WHATSAPP_NUMBER. With no number set, the button is not shown at all.
 */

/** Digits only, or undefined if the configured value cannot be a phone number. */
export function normalizeWhatsAppNumber(raw: string | undefined): string | undefined {
  const digits = (raw ?? "").replace(/\D/g, "").replace(/^00/, "");
  return digits.length >= 8 && digits.length <= 15 ? digits : undefined;
}

export function whatsAppLink(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function bookingRequestMessage(b: { reference: string; experience: string; option: string; date: string; people: number }): string {
  const who = `${b.people} ${b.people === 1 ? "person" : "people"}`;
  return `Hi Greedy Adventures, I sent booking request ${b.reference}: ${b.experience} (${b.option}) on ${b.date} for ${who}. Can you confirm it?`;
}
