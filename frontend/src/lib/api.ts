import type {
  BenchmarkRun,
  ChatResponse,
  ChatTurn,
  DocumentRecord,
  RetrievalStrategy,
  Stats,
} from "../types";

const BASE = "/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: options?.body instanceof FormData ? undefined : { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  health: () =>
    request<{ status: string; hasApiKey: boolean; hasChatKey: boolean; hasEmbeddingKey: boolean }>(
      "/health"
    ),

  listDocuments: () =>
    request<{ documents: DocumentRecord[]; totalChunks: number }>("/documents"),

  deleteDocument: (id: string) =>
    request<{ ok: boolean }>(`/documents/${id}`, { method: "DELETE" }),

  uploadDocument: async (file: File, onProgress?: (pct: number) => void) => {
    const formData = new FormData();
    formData.append("file", file);
    return new Promise<{ document: DocumentRecord }>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${BASE}/documents/upload`);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) onProgress((e.loaded / e.total) * 100);
      };
      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300) resolve(data);
          else reject(new Error(data.error ?? "Upload failed"));
        } catch {
          reject(new Error("Upload failed"));
        }
      };
      xhr.onerror = () => reject(new Error("Upload failed"));
      xhr.send(formData);
    });
  },

  chat: (query: string, strategy: RetrievalStrategy, alpha: number) =>
    request<ChatResponse>("/chat", {
      method: "POST",
      body: JSON.stringify({ query, strategy, alpha }),
    }),

  feedback: (id: string, feedback: "up" | "down") =>
    request<{ ok: boolean }>(`/chat/${id}/feedback`, {
      method: "POST",
      body: JSON.stringify({ feedback }),
    }),

  chatHistory: () =>
    request<{ history: (ChatTurn & { createdAt: string })[] }>("/chat/history"),

  runBenchmark: (questions?: string[]) =>
    request<{ run: BenchmarkRun }>("/benchmark/run", {
      method: "POST",
      body: JSON.stringify({ questions }),
    }),

  benchmarkHistory: () => request<{ runs: BenchmarkRun[] }>("/benchmark/history"),

  defaultQuestions: () => request<{ questions: string[] }>("/benchmark/questions"),

  stats: () => request<Stats>("/stats"),
};
