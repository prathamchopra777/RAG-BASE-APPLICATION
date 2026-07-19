export type RetrievalStrategy = "dense" | "sparse" | "hybrid";

export interface DocumentRecord {
  id: string;
  name: string;
  pages: number;
  chunks: number;
  sizeBytes: number;
  indexingTimeMs: number;
  embeddingStatus: string;
  uploadedAt: string;
}

export interface Source {
  documentName: string;
  page: number;
  chunkIndex: number;
  text: string;
  score: number;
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

export interface ChatResponse {
  id: string;
  answer: string;
  sources: Source[];
  metrics: ChatMetrics;
  insight: string;
}

export interface ChatTurn extends ChatResponse {
  question: string;
  feedback?: "up" | "down";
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

export interface Stats {
  totalDocuments: number;
  totalChunks: number;
  totalChats: number;
  avgLatencyMs: number;
  strategyUsage: Record<string, number>;
  topQuestions: { question: string; count: number }[];
  benchmarkRuns: number;
}
