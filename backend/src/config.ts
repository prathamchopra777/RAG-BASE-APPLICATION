import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PLACEHOLDER_KEYS = new Set([
  "sk-your-key-here",
  "your-key-here",
  "your-gemini-key-here",
  "your-groq-key-here",
  "",
]);

function isRealKey(key: string): boolean {
  return !PLACEHOLDER_KEYS.has(key);
}

// Generation (chat completions + LLM-judge eval scoring) defaults to Groq's
// free tier: fast, high rate limits, OpenAI-compatible. Groq hosts no
// embedding models, so embeddings default to Gemini's free tier instead.
// Both are swappable independently via env vars to point at real OpenAI or
// any other OpenAI-compatible provider.
const groqKey = process.env.GROQ_API_KEY ?? "";
const geminiKey = process.env.GEMINI_API_KEY ?? "";
const openaiKey = process.env.OPENAI_API_KEY ?? "";

const chatApiKey = groqKey || openaiKey;
const embeddingApiKey = geminiKey || openaiKey;

export const config = {
  port: Number(process.env.PORT ?? 8000),

  chatApiKey,
  chatBaseUrl: process.env.CHAT_BASE_URL ?? "https://api.groq.com/openai/v1",
  chatModel: process.env.CHAT_MODEL ?? "llama-3.1-8b-instant",
  hasChatKey: isRealKey(chatApiKey),

  embeddingApiKey,
  embeddingBaseUrl:
    process.env.EMBEDDING_BASE_URL ??
    "https://generativelanguage.googleapis.com/v1beta/openai/",
  embeddingModel: process.env.EMBEDDING_MODEL ?? "gemini-embedding-001",
  hasEmbeddingKey: isRealKey(embeddingApiKey),

  get hasApiKey() {
    return this.hasChatKey && this.hasEmbeddingKey;
  },

  dataDir: path.resolve(__dirname, "../data"),
  uploadsDir: path.resolve(__dirname, "../data/uploads"),
  dbPath: path.resolve(__dirname, "../data/contextflow.db"),
};
