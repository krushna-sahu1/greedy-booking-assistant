import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

/**
 * NVIDIA's hosted, OpenAI-compatible endpoint (build.nvidia.com). The model id comes from
 * NVIDIA_MODEL so the bake-off result can be changed without touching code. Swapping provider
 * means changing this file only.
 */
export const NIM_BASE_URL = "https://integrate.api.nvidia.com/v1";

/** Candidates from the bake-off (evals/bakeoff.ts). The first is the default. */
export const CANDIDATE_MODELS = ["z-ai/glm-5.3-flash", "deepseek-ai/deepseek-v4-pro", "openai/gpt-oss-120b"] as const;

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
