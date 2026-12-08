/**
 * Guards for "talk to a person". requestHuman only shows the call-back form; nobody is contacted
 * until the user presses "Call me back". The model sometimes forgets both halves: it says "I'm
 * calling a team member now" (false) and skips the tool (so no form). These run on every reply in
 * the chat and in the evals, so the fix does not depend on the model following the prompt.
 */

/** The line the bot should say instead of any "I'm calling / I've contacted someone" claim. */
export const CALL_BACK_LINE = "Leave your number in the form below and we'll call you back.";

/**
 * Claims that someone is being or has been contacted. Curly apostrophes are normalised first.
 * "Fill in the form and we'll call you back" is fine: it is what happens after the user acts.
 */
export const CONTACT_CLAIM = new RegExp(
  [
    // I've reached out / we have notified / I've passed it on
    String.raw`\b(i('ve| have)|we('ve| have))\s+(already\s+|just\s+)?(reached out|contacted|notified|alerted|informed|called|messaged|passed (this|it|your \w+) (on|along)|forwarded|let (the|our) team know|asked (someone|a person|the team|our team)|connected you)`,
    // I'm calling a team member now / I'm connecting you / I'm reaching out / I am notifying
    String.raw`\b(i('m| am)|we('re| are))\s+(now\s+)?(calling|contacting|connecting you|reaching out|notifying|alerting|getting (someone|a person|a team member))`,
    // I've brought a person into the conversation / looped in our team / arranged a call (seen live)
    String.raw`\b(i('ve| have)|we('ve| have))\s+(already\s+|just\s+)?(brought|looped|pulled|arranged|scheduled|escalated|flagged|handed|alerted|told|requested|booked)\b[^.!?]{0,40}\b(person|someone|team|call|human|agent|staff|colleague)`,
    String.raw`\b(i('m| am)|we('re| are))\s+(now\s+)?(bringing|looping|pulling|arranging|scheduling|escalating|handing)\b[^.!?]{0,40}\b(person|someone|team|call|human|agent|staff|colleague)`,
    // The team has been notified / someone is on their way
    String.raw`\b(team|team member|person|someone|they) (has|have) been (notified|contacted|informed|alerted|called)`,
    String.raw`\b(someone|a person|a team member|our team) is (now )?(calling|contacting|on (the|their) way)`,
  ].join("|"),
  "i",
);

/**
 * The reply promises a person or a call back. Used to show the form when the model talked about
 * one without calling requestHuman.
 */
// Narrow on purpose: "the team confirms your date on WhatsApp" (every booking reply) must not match.
export const PROMISES_PERSON =
  /\b(call[ -]?back|call you|calling (a|our|the|someone)|real person|(speak|talk) (to|with) (a person|someone|a human|a team member|our team)|connect(ing)? you (to|with)|a (person|team member|human) (will|can|is going to|from|on|to)|(need|get|ask|have) (a person|someone from|a team member|one of our team))\b/i;

const normalise = (s: string) => s.replace(/[‘’ʼ]/g, "'");

/**
 * Replaces every sentence that claims someone was contacted with CALL_BACK_LINE (once). Keeps the
 * rest of the reply as written.
 */
export function withoutContactClaims(text: string): string {
  if (!CONTACT_CLAIM.test(normalise(text))) return text;
  let replaced = false;
  const out = text
    .split("\n")
    .map((line) =>
      line
        .split(/(?<=[.!?])\s+/)
        .map((sentence) => {
          if (!CONTACT_CLAIM.test(normalise(sentence))) return sentence;
          if (replaced) return "";
          replaced = true;
          return CALL_BACK_LINE;
        })
        .filter(Boolean)
        .join(" "),
    )
    .join("\n");
  // Don't say the call-back line twice if the model already wrote it (with either apostrophe).
  let seen = false;
  const once = out.replace(/Leave your number in the form below and we['’]ll call you back\./g, (m) => {
    if (seen) return "";
    seen = true;
    return m;
  });
  return once
    .split("\n")
    .map((l) => l.replace(/[ \t]{2,}/g, " ").trim())
    .join("\n")
    .trim();
}

export function promisesPerson(text: string): boolean {
  return PROMISES_PERSON.test(normalise(text));
}
