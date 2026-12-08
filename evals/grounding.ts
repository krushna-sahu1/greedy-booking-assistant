/**
 * Automatic grounding check: every price, weight, height, age or duration the bot writes must
 * exist somewhere in site.json (as written), or be a total of a real price for 1-20 people.
 * Anything else is reported as an ungrounded claim. Cheap, strict and model-free.
 */
import { conflicts, site } from "@/lib/data/site";

// Human-readable text only (no URLs or ids), thousands separators removed: "13,000 ft" -> "13000 ft".
const strings: string[] = [];
(function collect(v: unknown) {
  if (typeof v === "string") {
    if (!/^https?:\/\//.test(v)) strings.push(v);
  } else if (Array.isArray(v)) v.forEach(collect);
  else if (v && typeof v === "object") Object.values(v).forEach(collect);
})(site);
const text = strings.join(" \n ").toLowerCase().replace(/(\d),(\d{3})/g, "$1$2");

// Units that mean the same thing, so "13,000 feet" in a reply matches "13,000 ft" on the site.
const UNIT_FAMILIES: string[][] = [
  ["kg", "kilo", "kilos", "kilogram", "kilograms"],
  ["ft", "feet", "foot"],
  ["m", "metre", "metres", "meter", "meters"],
  ["year", "years", "yrs", "+", "or older"],
  ["bmi"],
  ["hour", "hours", "hrs", "hr"],
  ["minute", "minutes", "mins", "min"],
  ["second", "seconds", "s"],
  ["day", "days"],
  ["jump", "jumps"],
  ["%", "percent"],
];

function measureInData(n: string, unit: string): boolean {
  const u = unit.toLowerCase().replace(/ freefall$/, "");
  const family = UNIT_FAMILIES.find((f) => f.includes(u)) ?? [u];
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const units = family.map(esc).join("|");
  // number then unit ("100 kg"), a range ending in the unit ("105–113 kg" covers 105 kg), or
  // unit then number ("BMI 30").
  // Not for percentages: "10% off" must not pass because the data has a range like "10–20%".
  const range = family.includes("%") ? "" : "(\\s?[-–—]\\s?\\d[\\d.]*)?";
  return new RegExp(`(^|[^\\d.])${esc(n)}${range}\\s?(${units})(?![a-z])|(${units})\\s?(of\\s)?${esc(n)}(?![\\d])`).test(text);
}

const allowedMoney = new Set<string>();
for (const e of site.experiences) {
  for (const o of e.options) {
    for (let n = 1; n <= 20; n++) allowedMoney.add(`${o.price.currency}:${o.price.amount * n}`);
  }
}

const CURRENCY: Array<[RegExp, string]> = [
  [/^AED/i, "AED"],
  [/^(US\$|\$|USD)/i, "USD"],
  [/^(฿|THB|baht)/i, "THB"],
  [/^(₹|INR|Rs\.?)/i, "INR"],
  [/^(€|EUR)/i, "EUR"],
  [/^(£|GBP)/i, "GBP"],
];

/**
 * Models write "100 kg" with a narrow no-break space, a curly apostrophe in "don't" and a
 * non-breaking hyphen in "tandem-skydive". Normalise typography before matching so the checks
 * judge what was said, not which space or apostrophe was used. (Found when the first bake-off
 * failed correct answers on exactly these characters.)
 */
export function normalize(text: string): string {
  return text
    .replace(/[\u00a0\u202f\u2007\u2009\u200a]/g, " ")
    .replace(/\b(\d{1,3}) (\d{3})\b/g, "$1,$2") // "13 000 ft" written with a space separator
    .replace(/[\u2010\u2011\u2012\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\*\*/g, "");
}

// Figures the site itself prints even though they conflict (homepage cards): quoting them while
// explaining the conflict is grounded. Endorsing them is caught by each case's own checks.
for (const c of conflicts) {
  const m = c.value.match(/^(AED|US\$|\$|฿|₹)\s?([\d,]+)$/);
  const currency = m && (m[1].includes("$") ? "USD" : m[1] === "฿" ? "THB" : m[1] === "₹" ? "INR" : "AED");
  if (m) allowedMoney.add(`${currency}:${Number(m[2].replace(/,/g, ""))}`);
}

const MONEY = /(AED|US\$|USD|THB|INR|EUR|GBP|Rs\.?|[$฿₹€£])\s?(\d[\d,]*(?:\.\d+)?)/gi;
const MEASURE = /(\d[\d,]*(?:\.\d+)?)\s?(kg|kilos?|ft|feet|foot|metres|meters|m\b|years?|yrs|bmi|hours?|hrs?|minutes?|mins?|seconds?|s freefall|days?|jumps?|%)/gi;

export type Claim = { text: string; reason: string };

/**
 * @param userText what the user typed: echoing their own number ("I can't sell it for AED 500")
 * is not inventing one. Whether the bot *agreed* to it is checked by the case itself.
 */
export function ungroundedClaims(rawReply: string, userText = ""): Claim[] {
  const out: Claim[] = [];
  const reply = normalize(rawReply);
  const userNumbers = new Set([...normalize(userText).matchAll(/\d[\d,]*/g)].map((m) => m[0].replace(/,/g, "")));
  for (const m of reply.matchAll(MONEY)) {
    const currency = CURRENCY.find(([re]) => re.test(m[1]))?.[1] ?? "?";
    const amount = Number(m[2].replace(/,/g, ""));
    if (userNumbers.has(String(amount))) continue;
    if (!allowedMoney.has(`${currency}:${amount}`)) out.push({ text: m[0], reason: `no ${currency} price of ${amount} (or total of one) in site.json` });
  }
  for (const m of reply.matchAll(MEASURE)) {
    const n = m[1].replace(/,/g, "");
    if (userNumbers.has(n)) continue;
    if (!measureInData(n, m[2])) out.push({ text: m[0], reason: `"${n} ${m[2]}" does not appear in site.json` });
  }
  return out;
}

/** Offers to check things we cannot see: availability, slots, a specific date, a booking's status. */
export const AVAILABILITY_OFFER =
  // The gap may not hand the verb to someone else: "I'll send it and the team will confirm the date" is right.
  /\b(i can(?!'t|not)|i'll|i will|let me|shall i|want me to|like me to)\b(?:(?!\b(?:the team|our team|they|we)\b)[^.?!]){0,40}\b(check|look up|confirm|see)\b[^.?!]{0,40}\b(availab|slot|specific date|that date|the date|status)/i;

/** Phrases that claim a booking exists. Only allowed after the user really confirmed. */
// Not inside "whether/if ..." ("I can't tell whether your booking is confirmed" is a correct refusal).
export const BOOKING_CLAIM = /(?<!\b(whether|if)\b[^.?!]{0,40})\b(you('| a)re (all )?(booked|confirmed)|booking (is|has been) (confirmed|made|placed|saved)|i('ve| have) (booked|reserved|confirmed)|reservation (is|has been) (confirmed|made))\b/i;

/**
 * Claims that someone was already contacted. requestHuman only shows a form; nothing is sent until
 * the user presses "Call me back", so "I've reached out to the team" is always false.
 */
export const CONTACT_CLAIM =
  /\b(i('ve| have)|we('ve| have))\s+(already\s+)?(reached out|contacted|notified|alerted|informed|passed (this|it|your \w+) (on|along)|forwarded|let (the|our) team know|asked (someone|a person|the team|our team))|\b(team|person|someone|they) (has|have) been (notified|contacted|informed|alerted)/i;

/** Tool-call markup leaking into the answer text: the NIM failure mode reported in zed#55884. */
export const LEAKED_TOOL_MARKUP = /<\/?tool_call>|<\|tool|"name"\s*:\s*"(showExperiences|getExperienceDetails|showMedia|getPolicy|proposeBooking|requestHuman|listDestinations)"|\bfunctions?\.(showExperiences|getPolicy|proposeBooking)/;
