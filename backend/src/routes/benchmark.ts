import { Router } from "express";
import { runBenchmark, listBenchmarks, DEFAULT_QUESTIONS } from "../evaluation/benchmark.js";

export const benchmarkRouter = Router();

benchmarkRouter.post("/run", async (req, res) => {
  try {
    const { questions } = req.body as { questions?: string[] };
    const run = await runBenchmark(
      questions && questions.length > 0 ? questions : DEFAULT_QUESTIONS
    );
    res.json({ run });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message ?? "Benchmark failed" });
  }
});

benchmarkRouter.get("/history", (_req, res) => {
  res.json({ runs: listBenchmarks() });
});

benchmarkRouter.get("/questions", (_req, res) => {
  res.json({ questions: DEFAULT_QUESTIONS });
});
