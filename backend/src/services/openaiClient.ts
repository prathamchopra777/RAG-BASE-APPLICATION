import OpenAI, { APIError } from "openai";
import { config } from "../config.js";

export const chatClient = new OpenAI({
  apiKey: config.chatApiKey || "unset",
  baseURL: config.chatBaseUrl,
});

export const embeddingClient = new OpenAI({
  apiKey: config.embeddingApiKey || "unset",
  baseURL: config.embeddingBaseUrl,
});

/**
 * Free-tier LLM APIs (Groq: 30 RPM) reject bursts. This reserves a slot
 * `minIntervalMs` apart for every call *before* awaiting anything, so
 * concurrent callers (Promise.all in evaluation/metrics.ts) queue correctly
 * instead of firing simultaneously and tripping the rate limit.
 */
class RateGate {
  private nextSlot = 0;
  constructor(private minIntervalMs: number) {}

  reserve(): Promise<void> {
    const now = Date.now();
    const start = Math.max(now, this.nextSlot);
    this.nextSlot = start + this.minIntervalMs;
    const delay = start - now;
    return delay > 0 ? new Promise((resolve) => setTimeout(resolve, delay)) : Promise.resolve();
  }
}

// 24 RPM keeps comfortable headroom under Groq's free-tier 30 RPM cap.
const chatGate = new RateGate(2500);

async function withRetry<T>(fn: () => Promise<T>, retries = 3): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const isRateLimit = err instanceof APIError && err.status === 429;
      if (!isRateLimit || attempt >= retries) throw err;
      const retryAfterHeader = (err as any)?.headers?.["retry-after"];
      const waitMs = retryAfterHeader ? Number(retryAfterHeader) * 1000 : 1500 * (attempt + 1);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
}

// Gemini's batch embeddings endpoint caps at 100 inputs per request.
const EMBED_BATCH_SIZE = 90;

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];

  const batches: string[][] = [];
  for (let i = 0; i < texts.length; i += EMBED_BATCH_SIZE) {
    batches.push(texts.slice(i, i + EMBED_BATCH_SIZE));
  }

  const results: number[][] = [];
  for (const batch of batches) {
    const res = await withRetry(() =>
      embeddingClient.embeddings.create({
        model: config.embeddingModel,
        input: batch,
      })
    );
    results.push(...res.data.map((d) => d.embedding));
  }
  return results;
}

export async function embedQuery(text: string): Promise<number[]> {
  const [embedding] = await embedTexts([text]);
  return embedding;
}

export interface ChatCompletionResult {
  content: string;
  tokensUsed: number;
}

export async function chatComplete(
  systemPrompt: string,
  userPrompt: string,
  temperature = 0.2
): Promise<ChatCompletionResult> {
  await chatGate.reserve();
  const res = await withRetry(() =>
    chatClient.chat.completions.create({
      model: config.chatModel,
      temperature,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    })
  );
  return {
    content: res.choices[0]?.message?.content ?? "",
    tokensUsed: res.usage?.total_tokens ?? 0,
  };
}

export async function judgeScore(prompt: string): Promise<number> {
  await chatGate.reserve();
  const res = await withRetry(() =>
    chatClient.chat.completions.create({
      model: config.chatModel,
      temperature: 0,
      messages: [
        {
          role: "system",
          content:
            "You are a strict evaluation judge. Respond with ONLY a number between 0 and 1 (two decimals), nothing else.",
        },
        { role: "user", content: prompt },
      ],
    })
  );
  const raw = res.choices[0]?.message?.content?.trim() ?? "0";
  const match = raw.match(/[\d.]+/);
  const value = match ? parseFloat(match[0]) : 0;
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}
