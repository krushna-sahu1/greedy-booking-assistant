import { convertToModelMessages, isStepCount, streamText, type UIMessage } from "ai";
import { todayISO } from "./knowledge";
import { chatModel, modelId, providerOptions } from "./provider";
import { type ConfirmedBooking, systemPrompt } from "./system-prompt";
import { createTools } from "./tools";

export type RunChatOptions = {
  messages: UIMessage[];
  confirmed?: ConfirmedBooking[];
  model?: string;
  today?: string;
  abortSignal?: AbortSignal;
  onError?: (error: unknown) => void;
};

/**
 * One assistant turn: the model may call tools up to a few times, then answers. Used by
 * /api/chat and by the evals, so both exercise exactly the same prompt, tools and limits.
 */
export async function runChat({ messages, confirmed = [], model = modelId(), today = todayISO(), abortSignal, onError }: RunChatOptions) {
  const tools = createTools(today);
  return streamText({
    model: chatModel(model),
    instructions: systemPrompt({ today, confirmed }),
    // Keep the request small: the last 24 messages are plenty for a booking chat.
    messages: await convertToModelMessages(messages.slice(-24), { tools }),
    tools,
    stopWhen: isStepCount(6),
    temperature: 0.2,
    maxOutputTokens: 1200,
    maxRetries: 1,
    timeout: { totalMs: 55_000, firstChunkMs: 25_000 },
    providerOptions,
    abortSignal,
    onError: ({ error }) => onError?.(error),
  });
}
