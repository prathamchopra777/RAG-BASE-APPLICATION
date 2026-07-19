import type { ChunkRecord, RetrievedChunk } from "../types.js";
import { getAllChunks } from "../db/store.js";

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

interface BM25Index {
  docs: { chunk: ChunkRecord; tokens: string[]; termFreq: Map<string, number> }[];
  df: Map<string, number>;
  avgDocLen: number;
  n: number;
}

let cachedIndex: BM25Index | null = null;
let cachedChunkCount = -1;

function buildIndex(): BM25Index {
  const chunks = getAllChunks();
  const docs = chunks.map((chunk) => {
    const tokens = tokenize(chunk.text);
    const termFreq = new Map<string, number>();
    for (const t of tokens) termFreq.set(t, (termFreq.get(t) ?? 0) + 1);
    return { chunk, tokens, termFreq };
  });

  const df = new Map<string, number>();
  for (const doc of docs) {
    for (const term of doc.termFreq.keys()) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const avgDocLen =
    docs.reduce((sum, d) => sum + d.tokens.length, 0) / (docs.length || 1);

  return { docs, df, avgDocLen, n: docs.length };
}

function getIndex(): BM25Index {
  const chunks = getAllChunks();
  if (!cachedIndex || cachedChunkCount !== chunks.length) {
    cachedIndex = buildIndex();
    cachedChunkCount = chunks.length;
  }
  return cachedIndex;
}

const K1 = 1.5;
const B = 0.75;

export function sparseSearch(query: string, topK = 5): RetrievedChunk[] {
  const index = getIndex();
  const queryTokens = tokenize(query);
  if (index.n === 0) return [];

  const scores = index.docs.map(({ chunk, termFreq, tokens }) => {
    let score = 0;
    for (const term of queryTokens) {
      const tf = termFreq.get(term) ?? 0;
      if (tf === 0) continue;
      const df = index.df.get(term) ?? 0;
      const idf = Math.log(1 + (index.n - df + 0.5) / (df + 0.5));
      const denom = tf + K1 * (1 - B + (B * tokens.length) / index.avgDocLen);
      score += idf * ((tf * (K1 + 1)) / denom);
    }
    return { chunk, score };
  });

  scores.sort((a, b) => b.score - a.score);
  const maxScore = scores[0]?.score || 1;
  return scores
    .slice(0, topK)
    .map((s) => ({ chunk: s.chunk, score: maxScore > 0 ? s.score / maxScore : 0 }));
}
