import express from "express";
import cors from "cors";
import { config } from "./config.js";
import "./db/index.js";
import { documentsRouter } from "./routes/documents.js";
import { chatRouter } from "./routes/chat.js";
import { benchmarkRouter } from "./routes/benchmark.js";
import { statsRouter } from "./routes/stats.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    hasApiKey: config.hasApiKey,
    hasChatKey: config.hasChatKey,
    hasEmbeddingKey: config.hasEmbeddingKey,
  });
});

app.use("/api/documents", documentsRouter);
app.use("/api/chat", chatRouter);
app.use("/api/benchmark", benchmarkRouter);
app.use("/api/stats", statsRouter);

app.listen(config.port, () => {
  console.log(`ContextFlow AI backend running on http://localhost:${config.port}`);
  if (!config.hasChatKey) {
    console.warn(
      "WARNING: no chat/generation key set. Add GROQ_API_KEY to backend/.env (free key: https://console.groq.com/keys)"
    );
  } else {
    console.log(`Chat: ${config.chatBaseUrl} (model=${config.chatModel})`);
  }
  if (!config.hasEmbeddingKey) {
    console.warn(
      "WARNING: no embedding key set. Add GEMINI_API_KEY to backend/.env (free key: https://aistudio.google.com/apikey)"
    );
  } else {
    console.log(`Embeddings: ${config.embeddingBaseUrl} (model=${config.embeddingModel})`);
  }
});
