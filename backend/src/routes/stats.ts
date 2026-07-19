import { Router } from "express";
import { db } from "../db/index.js";
import { countChunks, listDocuments } from "../db/store.js";

export const statsRouter = Router();

statsRouter.get("/", (_req, res) => {
  const chats = db.prepare(`SELECT question, strategy, metrics FROM chats`).all() as any[];
  const documents = listDocuments();

  const avgLatency =
    chats.length > 0
      ? Math.round(
          chats.reduce((sum, c) => sum + (JSON.parse(c.metrics).totalTimeMs ?? 0), 0) /
            chats.length
        )
      : 0;

  const strategyUsage: Record<string, number> = {};
  for (const c of chats) {
    strategyUsage[c.strategy] = (strategyUsage[c.strategy] ?? 0) + 1;
  }

  const questionCounts = new Map<string, number>();
  for (const c of chats) {
    questionCounts.set(c.question, (questionCounts.get(c.question) ?? 0) + 1);
  }
  const topQuestions = [...questionCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([question, count]) => ({ question, count }));

  const benchmarkRuns = (
    db.prepare(`SELECT COUNT(*) as c FROM benchmarks`).get() as any
  ).c;

  res.json({
    totalDocuments: documents.length,
    totalChunks: countChunks(),
    totalChats: chats.length,
    avgLatencyMs: avgLatency,
    strategyUsage,
    topQuestions,
    benchmarkRuns,
  });
});
