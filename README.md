# ContextFlow AI

An AI-powered product knowledge platform: upload manuals/FAQs/spec sheets, chat against them with cited sources, compare dense vs. sparse vs. hybrid retrieval live, and evaluate answer quality (faithfulness, relevancy, precision, recall) with a one-click benchmark.

Runs entirely on **free-tier APIs** — no credit card required.

## Stack

**Frontend** — React + TypeScript, Vite, Tailwind CSS v4, Framer Motion, Recharts, React Markdown, React Router
**Backend** — Node.js + Express + TypeScript, SQLite (`node:sqlite`, no native deps)
**LLM providers** — Groq (chat generation + eval judging, free) + Google Gemini (embeddings, free)
**Retrieval** — in-memory cosine similarity (dense) + hand-rolled BM25 (sparse) + weighted hybrid blend

> **Note on architecture:** the original plan was Python/FastAPI/LangChain/FAISS, but this machine has no Python and no Xcode Command Line Tools (needed to compile native Node modules), so the backend was rebuilt in Node/TypeScript with the same module layout (`retrievers/`, `services/`, `evaluation/`, `routes/`). There's no dedicated vector database — dense search is a brute-force cosine scan over in-memory embeddings, which is fast enough at hundreds–low thousands of chunks but wouldn't scale to a large production corpus without swapping in a real ANN index (e.g. a hosted vector DB over HTTP).

## Setup

### 1. Get two free API keys (no card required)

| Provider | Used for | Get a key at |
|---|---|---|
| Groq | Chat generation + LLM-judge eval scoring | https://console.groq.com/keys |
| Google Gemini | Embeddings | https://aistudio.google.com/apikey |

### 2. Configure the backend

```bash
cd backend
cp .env.example .env
# edit .env and paste your keys into GROQ_API_KEY and GEMINI_API_KEY
```

### 3. Install and run

```bash
# backend (port 8000)
cd backend
npm install
npm run dev

# frontend (port 5173), in a separate terminal
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Features

- **Upload** — drag-and-drop PDF, chunked (~800 chars, 150 overlap), embedded, indexed; shows pages/chunks/indexing time
- **Chat** — dense / sparse / hybrid retrieval toggle with a live alpha slider, source citations (document + page + expandable chunk text + match score), confidence score, retrieval/generation/total latency, token usage, "why this answer" insight, copy/regenerate/thumbs feedback
- **Evaluation dashboard** — radar chart (faithfulness/relevancy/precision/recall) and latency bar chart comparing strategies, leaderboard with winner/fastest/most-accurate
- **Run Benchmark** — answers a fixed question set across all three strategies and scores each with an LLM judge
- **Admin analytics** — document/chunk counts, retrieval strategy usage, most-asked questions, average latency
- **Chat history persists server-side** (SQLite) and rehydrates on page load, so it survives navigating between tabs or refreshing

## Known limitations (free tier)

- **Groq**: ~30 requests/minute on the free tier. The backend queues and paces every chat/judge call (`backend/src/services/openaiClient.ts`) to stay under this, with retry-on-429 — so a full benchmark run (3 strategies × 5 questions × several LLM calls each) takes a couple of minutes rather than failing.
- **Gemini embeddings**: capped at 100 items per batch request *and* a rate quota on top of that; large PDF uploads are automatically split into batches and retried with backoff, so big documents work but indexing can take longer than a small one.
- **No vector DB**: fine for demo-scale corpora; would need a real ANN index (e.g. a hosted vector DB) for large-scale production use.

## Project structure

```
backend/src/
  config.ts           # env vars, provider/model selection
  server.ts            # express app, route mounting
  db/                   # sqlite schema + chunk store
  services/
    ingestion.ts        # PDF text extraction + chunking
    openaiClient.ts      # Groq/Gemini clients, rate limiting, retry
    rag.ts               # retrieval + generation orchestration
  retrievers/
    dense.ts, sparse.ts, hybrid.ts
  evaluation/
    metrics.ts           # LLM-judge scoring (faithfulness, relevancy, precision, recall)
    benchmark.ts          # runs all strategies across a question set
  routes/
    documents.ts, chat.ts, benchmark.ts, stats.ts

frontend/src/
  pages/                # Landing, Chat, Documents, Evaluation, Admin
  components/           # Sidebar, Toast, ui primitives
  lib/                   # api client, utils
```

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | provider/key status |
| GET / POST | `/api/documents`, `/api/documents/upload` | list / upload docs |
| POST | `/api/chat` | ask a question |
| POST | `/api/chat/:id/feedback` | thumbs up/down |
| GET | `/api/chat/history` | persisted chat history |
| POST | `/api/benchmark/run` | run the strategy comparison |
| GET | `/api/benchmark/history` | past benchmark runs |
| GET | `/api/stats` | admin analytics |

## Not built (cut for time)

Docker/docker-compose, architecture/sequence diagrams, a dedicated vector database, full RAGAS integration (replaced with lightweight LLM-judge scoring since RAGAS is Python-only).
