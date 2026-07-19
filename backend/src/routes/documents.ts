import { Router } from "express";
import multer from "multer";
import { v4 as uuid } from "uuid";
import { extractPages, chunkPages } from "../services/ingestion.js";
import { embedTexts } from "../services/openaiClient.js";
import {
  insertDocument,
  insertChunks,
  listDocuments,
  countChunks,
  deleteDocument,
  documentExists,
} from "../db/store.js";
import type { ChunkRecord, DocumentRecord } from "../types.js";

const upload = multer({ storage: multer.memoryStorage() });
export const documentsRouter = Router();

documentsRouter.get("/", (_req, res) => {
  res.json({ documents: listDocuments(), totalChunks: countChunks() });
});

documentsRouter.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const start = performance.now();
    const pages = await extractPages(file.buffer);
    const rawChunks = chunkPages(pages);

    if (rawChunks.length === 0) {
      return res.status(422).json({ error: "Could not extract any text from this PDF" });
    }

    const embeddings = await embedTexts(rawChunks.map((c) => c.text));

    const docId = uuid();
    const chunkRecords: ChunkRecord[] = rawChunks.map((c, i) => ({
      id: uuid(),
      documentId: docId,
      documentName: file.originalname,
      page: c.page,
      chunkIndex: c.chunkIndex,
      text: c.text,
      embedding: embeddings[i],
    }));

    const indexingTimeMs = Math.round(performance.now() - start);

    const doc: DocumentRecord = {
      id: docId,
      name: file.originalname,
      pages: pages.length,
      chunks: chunkRecords.length,
      sizeBytes: file.size,
      indexingTimeMs,
      embeddingStatus: "ready",
      uploadedAt: new Date().toISOString(),
    };

    insertDocument(doc);
    insertChunks(chunkRecords);

    res.json({ document: doc });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message ?? "Upload failed" });
  }
});

documentsRouter.delete("/:id", (req, res) => {
  const { id } = req.params;
  if (!documentExists(id)) {
    return res.status(404).json({ error: "Document not found" });
  }
  deleteDocument(id);
  res.json({ ok: true });
});
