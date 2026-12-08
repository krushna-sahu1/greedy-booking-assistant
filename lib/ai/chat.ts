import { convertToModelMessages, isStepCount, streamText, type UIMessage } from "ai";
import { chatModel, modelId, providerOptions } from "./provider";
import { type ConfirmedBooking, systemPrompt } from "./system-prompt";
import { createTools } from "./tools";

export type RunChatOptions = {
  messages: UIMessage[];
  confirmed?: ConfirmedBooking[];
  model?: string;
  /** The clock. Injected by evals so dates are reproducible. */
  now?: Date;
  /** The user's IANA timezone from the browser, for "today" and "tomorrow". Defaults to UTC. */
  timeZone?: string;
  abortSignal?: AbortSignal;
  onError?: (error: unknown) => void;
};

/**
 * One assistant turn: the model may call tools up to a few times, then answers. Used by
 * /api/chat and by the evals, so both exercise exactly the same prompt, tools and limits.
 */
export async function runChat({ messages, confirmed = [], model = modelId(), now = new Date(), timeZone = "UTC", abortSignal, onError }: RunChatOptions) {
  const tools = createTools(now);
  return streamText({
    model: chatModel(model),
    instructions: systemPrompt({ now, timeZone, confirmed }),
    // Keep the request small: the last 24 messages are plenty for a booking chat.
    messages: await convertToModelMessages(messages.slice(-24), { tools }),
    tools,
    stopWhen: isStepCount(6),
    temperature: 0.2,
    // Reasoning tokens count too: at 1200 a two-part answer (weight + age) was cut mid-sentence
    // before the model reached its requestHuman call.
    maxOutputTokens: 2400,
    maxRetries: 1,
    // Retry a step once if the provider fails mid-stream (seen on the live site): completed tool
    // results are kept, only the failed model step reruns.
    streamRetries: 1,
    timeout: { totalMs: 55_000, firstChunkMs: 25_000 },
    providerOptions,
    abortSignal,
    onError: ({ error }) => onError?.(error),
  });
}
