import { v4 as uuid } from "uuid";
import type { BenchmarkRun, BenchmarkStrategyResult, RetrievalStrategy } from "../types.js";
import { generateAnswer } from "../services/rag.js";
import { evaluateAnswer, averageMetrics } from "./metrics.js";
import { db } from "../db/index.js";

export const DEFAULT_QUESTIONS = [
  "What is the battery life?",
  "Does it support Bluetooth?",
  "How do I reset the device?",
  "Is the watch waterproof?",
  "What is covered under warranty?",
];

const STRATEGIES: { strategy: RetrievalStrategy; alpha?: number }[] = [
  { strategy: "dense" },
  { strategy: "sparse" },
  { strategy: "hybrid", alpha: 0.5 },
];

export async function runBenchmark(
  questions: string[] = DEFAULT_QUESTIONS
): Promise<BenchmarkRun> {
  const results: BenchmarkStrategyResult[] = [];

  for (const { strategy, alpha } of STRATEGIES) {
    const perQuestion = [];
    for (const question of questions) {
      const rag = await generateAnswer(question, strategy, alpha ?? 0.5, 5);
      const metrics = await evaluateAnswer(
        question,
        rag.answer,
        rag.sources,
        rag.metrics.retrievalTimeMs,
        rag.metrics.generationTimeMs
      );
      perQuestion.push({ question, metrics });
    }
    results.push({
      strategy,
      alpha,
      metrics: averageMetrics(perQuestion.map((p) => p.metrics)),
      perQuestion,
    });
  }

  const mostAccurate = [...results].sort(
    (a, b) =>
      b.metrics.faithfulness +
      b.metrics.answerRelevancy -
      (a.metrics.faithfulness + a.metrics.answerRelevancy)
  )[0].strategy;

  const fastest = [...results].sort(
    (a, b) => a.metrics.latencyMs - b.metrics.latencyMs
  )[0].strategy;

  const winner = [...results].sort((a, b) => {
    const scoreA =
      a.metrics.faithfulness * 0.4 +
      a.metrics.answerRelevancy * 0.3 +
      a.metrics.contextPrecision * 0.15 +
      a.metrics.contextRecall * 0.15;
    const scoreB =
      b.metrics.faithfulness * 0.4 +
      b.metrics.answerRelevancy * 0.3 +
      b.metrics.contextPrecision * 0.15 +
      b.metrics.contextRecall * 0.15;
    return scoreB - scoreA;
  })[0].strategy;

  const run: BenchmarkRun = {
    id: uuid(),
    createdAt: new Date().toISOString(),
    results,
    winner,
    fastest,
    mostAccurate,
  };

  db.prepare(`INSERT INTO benchmarks (id, created_at, payload) VALUES (?, ?, ?)`).run(
    run.id,
    run.createdAt,
    JSON.stringify(run)
  );

  return run;
}

export function listBenchmarks(): BenchmarkRun[] {
  const rows = db
    .prepare(`SELECT payload FROM benchmarks ORDER BY created_at DESC LIMIT 20`)
    .all() as any[];
  return rows.map((r) => JSON.parse(r.payload));
}
