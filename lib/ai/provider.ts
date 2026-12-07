import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

/**
 * NVIDIA's hosted, OpenAI-compatible endpoint (build.nvidia.com). The model id comes from
 * NVIDIA_MODEL so the bake-off result can be changed without touching code. Swapping provider
 * means changing this file only.
 */
export const NIM_BASE_URL = "https://integrate.api.nvidia.com/v1";

/**
 * Bake-off candidates (evals/bakeoff.ts). Chosen 2026-12-08 from the live catalogue
 * (npm run check:model -- --list): the models that answered a tool call. deepseek-v4-pro and
 * gpt-oss-120b, picked from docs pages, had been retired (410 Gone). The first is the default.
 */
export const CANDIDATE_MODELS = [
  "nvidia/nemotron-3.5-lightning-30b-a3b",
  "nvidia/nemotron-3.5-super-vl-120b-a12b",
  "nvidia/nemotron-3-ultra-550b-a55b",
  "minimaxai/minimax-m3.1-flash",
  "z-ai/glm-5.3-flash",
] as const;

export class ModelNotConfiguredError extends Error {
  constructor() {
    super("NVIDIA_API_KEY is not set");
    this.name = "ModelNotConfiguredError";
  }
}

const nim = createOpenAICompatible({
  name: "nim",
  baseURL: NIM_BASE_URL,
  apiKey: () => {
    const key = process.env.NVIDIA_API_KEY;
    if (!key) throw new ModelNotConfiguredError();
    return key;
  },
  includeUsage: true,
});

export function modelId(): string {
  return process.env.NVIDIA_MODEL || CANDIDATE_MODELS[0];
}

export function chatModel(id = modelId()) {
  if (!process.env.NVIDIA_API_KEY) throw new ModelNotConfiguredError();
  return nim.chatModel(id);
}

/** Reasoning models default to long thinking; a booking chat needs fast answers. */
export const providerOptions = { nim: { reasoningEffort: "low" } };
