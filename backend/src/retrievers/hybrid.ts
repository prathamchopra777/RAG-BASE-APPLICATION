import type { RetrievedChunk } from "../types.js";
import { denseSearch } from "./dense.js";
import { sparseSearch } from "./sparse.js";
import { getAllChunks } from "../db/store.js";

/** alpha = weight on dense score; (1 - alpha) = weight on sparse score */
export function hybridSearch(
  queryEmbedding: number[],
  query: string,
  alpha: number,
  topK = 5
): RetrievedChunk[] {
  const totalChunks = getAllChunks().length;
  const poolSize = Math.min(totalChunks, Math.max(topK * 4, 20));

  const dense = denseSearch(queryEmbedding, poolSize);
  const sparse = sparseSearch(query, poolSize);

  const denseMap = new Map(dense.map((r) => [r.chunk.id, r.score]));
  const sparseMap = new Map(sparse.map((r) => [r.chunk.id, r.score]));

  const allIds = new Set([...denseMap.keys(), ...sparseMap.keys()]);
  const combined: RetrievedChunk[] = [];

  for (const id of allIds) {
    const chunk =
      dense.find((r) => r.chunk.id === id)?.chunk ??
      sparse.find((r) => r.chunk.id === id)?.chunk;
    if (!chunk) continue;
    const denseScore = denseMap.get(id) ?? 0;
    const sparseScore = sparseMap.get(id) ?? 0;
    const score = alpha * denseScore + (1 - alpha) * sparseScore;
    combined.push({ chunk, score, denseScore, sparseScore });
  }

  combined.sort((a, b) => b.score - a.score);
  return combined.slice(0, topK);
}
