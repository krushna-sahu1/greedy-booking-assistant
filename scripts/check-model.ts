/**
 * Quick check that NVIDIA model ids answer and can call a tool, with the provider's real error
 * when they don't (streamText hides it behind "No output generated").
 * Usage: npm run check:model -- <model id> [<model id> ...]
 */
import { APICallError, generateText, tool } from "ai";
import { z } from "zod";
import { CANDIDATE_MODELS, chatModel, NIM_BASE_URL, providerOptions } from "@/lib/ai/provider";

for (const f of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(f);
  } catch {}
}

async function check(model: string) {
  const started = Date.now();
  try {
    const r = await generateText({
      model: chatModel(model),
      prompt: "What is the price of the Dubai jump? Use the tool.",
      tools: {
        getPrice: tool({
          description: "Get the price of a jump by city.",
          inputSchema: z.object({ city: z.string() }),
          execute: async ({ city }) => ({ city, price: "AED 2,749 per person" }),
        }),
      },
      maxOutputTokens: 400,
      maxRetries: 0,
      timeout: 90_000,
      providerOptions,
    });
    const calls = r.steps.flatMap((s) => s.toolCalls.map((t) => t.toolName));
    console.log(`OK    ${model}  ${Date.now() - started}ms  tool calls: ${calls.join(", ") || "none"}  text: ${JSON.stringify(r.text.slice(0, 80))}`);
  } catch (e) {
    const err = (e as { lastError?: unknown }).lastError ?? e;
    if (APICallError.isInstance(err)) console.log(`HTTP  ${model}  ${err.statusCode}  ${String(err.responseBody ?? err.message).slice(0, 300)}`);
    else console.log(`ERR   ${model}  ${(err as Error).name}: ${(err as Error).message.slice(0, 300)}`);
  }
}

/** The live catalogue: docs pages lag behind retirements (we found two retired candidates). */
async function list(filter?: string) {
  const res = await fetch(`${NIM_BASE_URL}/models`, { headers: { Authorization: `Bearer ${process.env.NVIDIA_API_KEY}` } });
  const body = (await res.json()) as { data?: Array<{ id: string }> };
  const ids = (body.data ?? []).map((m) => m.id).filter((id) => !filter || id.includes(filter)).sort();
  console.log(ids.join("\n"));
  console.log(`\n${ids.length} models`);
}

async function main() {
  if (process.argv.includes("--list")) return list(process.argv[process.argv.indexOf("--list") + 1]);
  const models = process.argv.slice(2).filter((a) => a !== "--");
  for (const m of models.length ? models : CANDIDATE_MODELS) await check(m);
}

main();
