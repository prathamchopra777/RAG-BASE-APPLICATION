import { db } from "./index.js";
import type { ChunkRecord, DocumentRecord } from "../types.js";

let chunkCache: ChunkRecord[] | null = null;

export function invalidateCache() {
  chunkCache = null;
}

export function getAllChunks(): ChunkRecord[] {
  if (chunkCache) return chunkCache;
  const rows = db
    .prepare(
      `SELECT id, document_id as documentId, document_name as documentName, page, chunk_index as chunkIndex, text, embedding FROM chunks`
    )
    .all() as any[];
  chunkCache = rows.map((r) => ({
    ...r,
    embedding: JSON.parse(r.embedding),
  }));
  return chunkCache;
}

export function insertDocument(doc: DocumentRecord) {
  db.prepare(
    `INSERT INTO documents (id, name, pages, chunks, size_bytes, indexing_time_ms, embedding_status, uploaded_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    doc.id,
    doc.name,
    doc.pages,
    doc.chunks,
    doc.sizeBytes,
    doc.indexingTimeMs,
    doc.embeddingStatus,
    doc.uploadedAt
  );
}

export function updateDocumentStatus(id: string, status: string) {
  db.prepare(`UPDATE documents SET embedding_status = ? WHERE id = ?`).run(status, id);
}

export function insertChunks(chunks: ChunkRecord[]) {
  const stmt = db.prepare(
    `INSERT INTO chunks (id, document_id, document_name, page, chunk_index, text, embedding)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  for (const c of chunks) {
    stmt.run(
      c.id,
      c.documentId,
      c.documentName,
      c.page,
      c.chunkIndex,
      c.text,
      JSON.stringify(c.embedding)
    );
  }
  invalidateCache();
}

export function listDocuments(): DocumentRecord[] {
  const rows = db
    .prepare(
      `SELECT id, name, pages, chunks, size_bytes as sizeBytes, indexing_time_ms as indexingTimeMs,
              embedding_status as embeddingStatus, uploaded_at as uploadedAt
       FROM documents ORDER BY uploaded_at DESC`
    )
    .all() as any[];
  return rows;
}

export function countChunks(): number {
  const row = db.prepare(`SELECT COUNT(*) as c FROM chunks`).get() as any;
  return row.c as number;
}

export function documentExists(id: string): boolean {
  const row = db.prepare(`SELECT 1 FROM documents WHERE id = ?`).get(id);
  return Boolean(row);
}

export function deleteDocument(id: string) {
  db.prepare(`DELETE FROM chunks WHERE document_id = ?`).run(id);
  db.prepare(`DELETE FROM documents WHERE id = ?`).run(id);
  invalidateCache();
}
