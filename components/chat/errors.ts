/**
 * The server sends errors as bare codes (see lib/ai/errors.ts). This turns them into what the
 * user reads. Every one of them is followed by the call-back card, so nobody is left stuck.
 */
const MESSAGES: Record<string, string> = {
  rate_limited: "We're getting a lot of questions right now, so I need a short break. Try again in a minute, or leave your number and a real person will call you back.",
  model_unavailable: "I can't reach my answers right now. Try again in a moment, or leave your number and a real person will call you back.",
  timeout: "That took too long, sorry. Try asking again, or leave your number and a real person will call you back.",
  not_configured: "The assistant isn't switched on yet. Leave your number and a real person will call you back.",
  too_long: "That message is a bit long for me. Could you shorten it? Or leave your number and someone will call you.",
  bad_request: "Something went wrong with that message. Try again, or leave your number and someone will call you back.",
  unknown: "Something went wrong on our side. Try again, or leave your number and a real person will call you back.",
};

export function errorCode(error: Error | undefined): string | undefined {
  if (!error) return undefined;
  const text = `${error.message ?? ""}`;
  return Object.keys(MESSAGES).find((code) => text.includes(code)) ?? "unknown";
}

export function friendlyError(code: string): string {
  return MESSAGES[code] ?? MESSAGES.unknown;
}
