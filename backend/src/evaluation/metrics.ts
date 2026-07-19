import type { EvalMetrics, RetrievedChunk } from "../types.js";
import { judgeScore } from "../services/openaiClient.js";

export async function evaluateAnswer(
  question: string,
  answer: string,
  sources: RetrievedChunk[],
  retrievalTimeMs: number,
  generationTimeMs: number
): Promise<EvalMetrics> {
  const context = sources.map((s) => s.chunk.text).join("\n---\n");

  const [faithfulness, answerRelevancy, contextPrecision, contextRecall] =
    await Promise.all([
      judgeScore(
        `Question: ${question}\nAnswer: ${answer}\nContext: ${context}\n\nScore how faithful the answer is to the given context (1.0 = fully grounded, no hallucination; 0.0 = fabricated / contradicts context).`
      ),
      judgeScore(
        `Question: ${question}\nAnswer: ${answer}\n\nScore how relevant the answer is to the question asked (1.0 = directly and completely answers it; 0.0 = irrelevant).`
      ),
      judgeScore(
        `Question: ${question}\nRetrieved context chunks:\n${context}\n\nScore what fraction of the retrieved chunks are actually relevant/useful for answering the question (1.0 = all relevant; 0.0 = none relevant).`
      ),
      judgeScore(
        `Question: ${question}\nRetrieved context chunks:\n${context}\n\nScore how completely the retrieved context covers the information needed to answer the question (1.0 = fully covers it; 0.0 = missing critical info).`
      ),
    ]);

  return {
    faithfulness,
    answerRelevancy,
    contextPrecision,
    contextRecall,
    retrievalTimeMs: Math.round(retrievalTimeMs),
    generationTimeMs: Math.round(generationTimeMs),
    latencyMs: Math.round(retrievalTimeMs + generationTimeMs),
  };
}

export function averageMetrics(list: EvalMetrics[]): EvalMetrics {
  const n = list.length || 1;
  const sum = list.reduce(
    (acc, m) => ({
      faithfulness: acc.faithfulness + m.faithfulness,
      answerRelevancy: acc.answerRelevancy + m.answerRelevancy,
      contextPrecision: acc.contextPrecision + m.contextPrecision,
      contextRecall: acc.contextRecall + m.contextRecall,
      retrievalTimeMs: acc.retrievalTimeMs + m.retrievalTimeMs,
      generationTimeMs: acc.generationTimeMs + m.generationTimeMs,
      latencyMs: acc.latencyMs + m.latencyMs,
    }),
    {
      faithfulness: 0,
      answerRelevancy: 0,
      contextPrecision: 0,
      contextRecall: 0,
      retrievalTimeMs: 0,
      generationTimeMs: 0,
      latencyMs: 0,
    }
  );

  return {
    faithfulness: Number((sum.faithfulness / n).toFixed(2)),
    answerRelevancy: Number((sum.answerRelevancy / n).toFixed(2)),
    contextPrecision: Number((sum.contextPrecision / n).toFixed(2)),
    contextRecall: Number((sum.contextRecall / n).toFixed(2)),
    retrievalTimeMs: Math.round(sum.retrievalTimeMs / n),
    generationTimeMs: Math.round(sum.generationTimeMs / n),
    latencyMs: Math.round(sum.latencyMs / n),
  };
}
