import type { ChatMetrics, RetrievalStrategy, RetrievedChunk } from "../types.js";
import { denseSearch } from "../retrievers/dense.js";
import { sparseSearch } from "../retrievers/sparse.js";
import { hybridSearch } from "../retrievers/hybrid.js";
import { chatComplete, embedQuery } from "./openaiClient.js";

export interface RagResult {
  answer: string;
  sources: RetrievedChunk[];
  metrics: ChatMetrics;
  insight: string;
}

export async function retrieve(
  query: string,
  strategy: RetrievalStrategy,
  alpha: number,
  topK = 5
): Promise<{ results: RetrievedChunk[]; retrievalTimeMs: number }> {
  const start = performance.now();
  let results: RetrievedChunk[] = [];

  if (strategy === "dense") {
    const embedding = await embedQuery(query);
    results = denseSearch(embedding, topK);
  } else if (strategy === "sparse") {
    results = sparseSearch(query, topK);
  } else {
    const embedding = await embedQuery(query);
    results = hybridSearch(embedding, query, alpha, topK);
  }

  return { results, retrievalTimeMs: performance.now() - start };
}

function buildInsight(
  strategy: RetrievalStrategy,
  results: RetrievedChunk[]
): string {
  if (results.length === 0) {
    return "No relevant chunks were found in the knowledge base for this query.";
  }
  const top = results[0];
  if (strategy === "hybrid") {
    const denseWins = (top.denseScore ?? 0) >= (top.sparseScore ?? 0);
    return denseWins
      ? `Hybrid retrieval leaned on semantic similarity — the top chunk from "${top.chunk.documentName}" (p.${top.chunk.page}) was surfaced primarily by dense embeddings, with keyword matching reinforcing the ranking.`
      : `Hybrid retrieval leaned on keyword overlap — BM25 found exact term matches in "${top.chunk.documentName}" (p.${top.chunk.page}) that dense embeddings alone would have ranked lower.`;
  }
  if (strategy === "dense") {
    return `Dense retrieval selected chunks that are semantically similar to your question, even without exact keyword overlap — top match from "${top.chunk.documentName}" (p.${top.chunk.page}).`;
  }
  return `Sparse (BM25) retrieval matched on exact keyword overlap — top match from "${top.chunk.documentName}" (p.${top.chunk.page}) contains literal terms from your query.`;
}

export async function generateAnswer(
  query: string,
  strategy: RetrievalStrategy,
  alpha = 0.5,
  topK = 5
): Promise<RagResult> {
  const totalStart = performance.now();
  const { results, retrievalTimeMs } = await retrieve(query, strategy, alpha, topK);

  const context = results
    .map(
      (r, i) =>
        `[Source ${i + 1} — ${r.chunk.documentName}, page ${r.chunk.page}]\n${r.chunk.text}`
    )
    .join("\n\n");

  const genStart = performance.now();
  const { content, tokensUsed } = await chatComplete(
    `You are a precise product knowledge assistant. Answer ONLY using the provided context sources.
If the answer isn't in the context, say you don't have that information.
Cite sources inline using [Source N] notation matching the numbered sources given.`,
    `Context:\n${context || "(no context retrieved)"}\n\nQuestion: ${query}\n\nAnswer concisely and cite sources as [Source N].`
  );
  const generationTimeMs = performance.now() - genStart;

  const avgScore =
    results.length > 0
      ? results.reduce((sum, r) => sum + r.score, 0) / results.length
      : 0;
  const confidence = Math.max(0, Math.min(1, avgScore));

  const metrics: ChatMetrics = {
    retrievalTimeMs: Math.round(retrievalTimeMs),
    generationTimeMs: Math.round(generationTimeMs),
    totalTimeMs: Math.round(performance.now() - totalStart),
    chunksRetrieved: results.length,
    tokensUsed,
    confidence: Number(confidence.toFixed(2)),
    strategy,
    alpha: strategy === "hybrid" ? alpha : undefined,
  };

  return {
    answer: content,
    sources: results,
    metrics,
    insight: buildInsight(strategy, results),
  };
}
