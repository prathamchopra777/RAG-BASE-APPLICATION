export type RetrievalStrategy = "dense" | "sparse" | "hybrid";

export interface DocumentRecord {
  id: string;
  name: string;
  pages: number;
  chunks: number;
  sizeBytes: number;
  indexingTimeMs: number;
  embeddingStatus: "pending" | "embedding" | "ready" | "error";
  uploadedAt: string;
}

export interface ChunkRecord {
  id: string;
  documentId: string;
  documentName: string;
  page: number;
  chunkIndex: number;
  text: string;
  embedding: number[];
}

export interface RetrievedChunk {
  chunk: ChunkRecord;
  score: number;
  denseScore?: number;
  sparseScore?: number;
}

export interface ChatMetrics {
  retrievalTimeMs: number;
  generationTimeMs: number;
  totalTimeMs: number;
  chunksRetrieved: number;
  tokensUsed: number;
  confidence: number;
  strategy: RetrievalStrategy;
  alpha?: number;
}

export interface EvalMetrics {
  faithfulness: number;
  answerRelevancy: number;
  contextPrecision: number;
  contextRecall: number;
  retrievalTimeMs: number;
  generationTimeMs: number;
  latencyMs: number;
}

export interface BenchmarkStrategyResult {
  strategy: RetrievalStrategy;
  alpha?: number;
  metrics: EvalMetrics;
  perQuestion: { question: string; metrics: EvalMetrics }[];
}

export interface BenchmarkRun {
  id: string;
  createdAt: string;
  results: BenchmarkStrategyResult[];
  winner: RetrievalStrategy;
  fastest: RetrievalStrategy;
  mostAccurate: RetrievalStrategy;
}
