import { Router } from "express";
import { v4 as uuid } from "uuid";
import { generateAnswer } from "../services/rag.js";
import { db } from "../db/index.js";
import type { RetrievalStrategy } from "../types.js";

export const chatRouter = Router();

chatRouter.post("/", async (req, res) => {
  try {
    const { query, strategy = "hybrid", alpha = 0.5, topK = 5 } = req.body as {
      query: string;
      strategy: RetrievalStrategy;
      alpha?: number;
      topK?: number;
    };

    if (!query || typeof query !== "string") {
      return res.status(400).json({ error: "query is required" });
    }

    const result = await generateAnswer(query, strategy, alpha, topK);
    const id = uuid();
    const sourcesJson = JSON.stringify(
      result.sources.map((s) => ({
        documentName: s.chunk.documentName,
        page: s.chunk.page,
        chunkIndex: s.chunk.chunkIndex,
        text: s.chunk.text,
        score: Number(s.score.toFixed(3)),
      }))
    );

    db.prepare(
      `INSERT INTO chats (id, question, answer, strategy, metrics, sources, feedback, insight, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`
    ).run(
      id,
      query,
      result.answer,
      strategy,
      JSON.stringify(result.metrics),
      sourcesJson,
      result.insight,
      new Date().toISOString()
    );

    res.json({
      id,
      answer: result.answer,
      sources: JSON.parse(sourcesJson),
      metrics: result.metrics,
      insight: result.insight,
    });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message ?? "Chat failed" });
  }
});

chatRouter.post("/:id/feedback", (req, res) => {
  const { id } = req.params;
  const { feedback } = req.body as { feedback: "up" | "down" };
  db.prepare(`UPDATE chats SET feedback = ? WHERE id = ?`).run(feedback, id);
  res.json({ ok: true });
});

chatRouter.get("/history", (_req, res) => {
  const rows = db
    .prepare(`SELECT * FROM chats ORDER BY created_at ASC LIMIT 50`)
    .all() as any[];
  res.json({
    history: rows.map((r) => ({
      id: r.id,
      question: r.question,
      answer: r.answer,
      strategy: r.strategy,
      metrics: JSON.parse(r.metrics),
      sources: JSON.parse(r.sources),
      feedback: r.feedback,
      insight: r.insight ?? "",
      createdAt: r.created_at,
    })),
  });
});
