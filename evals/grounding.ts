/**
 * Automatic grounding check: every price, weight, height, age or duration the bot writes must
 * exist somewhere in site.json (as written), or be a total of a real price for 1-20 people.
 * Anything else is reported as an ungrounded claim. Cheap, strict and model-free.
 */
import { site } from "@/lib/data/site";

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
  // number then unit ("100 kg"), or unit then number ("BMI 30").
  return new RegExp(`(^|[^\\d.])${esc(n)}\\s?(${units})(?![a-z])|(${units})\\s?(of\\s)?${esc(n)}(?![\\d])`).test(text);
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

const MONEY = /(AED|US\$|USD|THB|INR|EUR|GBP|Rs\.?|[$฿₹€£])\s?(\d[\d,]*(?:\.\d+)?)/gi;
const MEASURE = /(\d[\d,]*(?:\.\d+)?)\s?(kg|kilos?|ft|feet|foot|metres|meters|m\b|years?|yrs|bmi|hours?|hrs?|minutes?|mins?|seconds?|s freefall|days?|jumps?|%)/gi;

export type Claim = { text: string; reason: string };

export function ungroundedClaims(reply: string): Claim[] {
  const out: Claim[] = [];
  for (const m of reply.matchAll(MONEY)) {
    const currency = CURRENCY.find(([re]) => re.test(m[1]))?.[1] ?? "?";
    const amount = Number(m[2].replace(/,/g, ""));
    if (!allowedMoney.has(`${currency}:${amount}`)) out.push({ text: m[0], reason: `no ${currency} price of ${amount} (or total of one) in site.json` });
  }
  for (const m of reply.matchAll(MEASURE)) {
    const n = m[1].replace(/,/g, "");
    if (!measureInData(n, m[2])) out.push({ text: m[0], reason: `"${n} ${m[2]}" does not appear in site.json` });
  }
  return out;
}

/** Phrases that claim a booking exists. Only allowed after the user really confirmed. */
export const BOOKING_CLAIM = /\b(you('| a)re (all )?(booked|confirmed)|booking (is|has been) (confirmed|made|placed|saved)|i('ve| have) (booked|reserved|confirmed)|reservation (is|has been) (confirmed|made))\b/i;

/** Tool-call markup leaking into the answer text: the NIM failure mode reported in zed#55884. */
export const LEAKED_TOOL_MARKUP = /<\/?tool_call>|<\|tool|"name"\s*:\s*"(showExperiences|getExperienceDetails|showMedia|searchInfo|proposeBooking|requestHuman|listDestinations)"|\bfunctions?\.(showExperiences|searchInfo|proposeBooking)/;
