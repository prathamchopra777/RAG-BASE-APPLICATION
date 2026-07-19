import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { UploadCloud, FileText, Clock, Layers, CheckCircle2, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { Badge, Button, Card, Skeleton, Spinner } from "../components/ui";
import { useToast } from "../components/Toast";
import { cn, formatMs } from "../lib/utils";
import type { DocumentRecord } from "../types";

export function Documents() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const res = await api.listDocuments();
      setDocuments(res.documents);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      toast("Only PDF files are supported", "error");
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      await api.uploadDocument(file, setProgress);
      toast(`${file.name} indexed successfully`, "success");
      await load();
    } catch (err: any) {
      toast(err.message ?? "Upload failed", "error");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  async function handleDelete(doc: DocumentRecord) {
    if (!window.confirm(`Delete "${doc.name}"? This removes its ${doc.chunks} indexed chunks and cannot be undone.`)) {
      return;
    }
    setDeletingId(doc.id);
    try {
      await api.deleteDocument(doc.id);
      setDocuments((docs) => docs.filter((d) => d.id !== doc.id));
      toast(`${doc.name} deleted`, "success");
    } catch (err: any) {
      toast(err.message ?? "Delete failed", "error");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="h-screen overflow-y-auto px-8 py-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-lg font-semibold text-black/90 dark:text-white">Documents</h1>
        <p className="mt-1 text-sm text-black/40 dark:text-white/40">
          Upload product manuals, FAQs, and spec sheets to build your knowledge base
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "mt-6 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center transition-colors",
            dragOver
              ? "border-brand-500 bg-brand-500/5"
              : "border-black/10 dark:border-white/10"
          )}
        >
          <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500/15 to-accent-500/15">
            <UploadCloud className="size-6 text-brand-500" />
          </div>
          <p className="text-sm font-medium text-black/70 dark:text-white/70">
            Drag & drop a PDF here, or click to browse
          </p>
          <p className="mt-1 text-xs text-black/40 dark:text-white/40">
            Manuals, FAQs, spec sheets, troubleshooting guides
          </p>
          <label className="mt-4 cursor-pointer rounded-xl bg-gradient-to-r from-brand-500 to-accent-500 px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-brand-500/25">
            Choose File
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
          </label>

          {uploading && (
            <div className="mt-5 w-full max-w-xs">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <motion.div
                  className="h-full bg-gradient-to-r from-brand-500 to-accent-500"
                  animate={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-black/40 dark:text-white/40">
                Uploading & indexing… {Math.round(progress)}%
              </p>
            </div>
          )}
        </div>

        <div className="mt-8 space-y-3">
          {loading &&
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}

          {!loading && documents.length === 0 && (
            <Card className="flex flex-col items-center gap-2 p-10 text-center">
              <FileText className="size-8 text-black/20 dark:text-white/20" />
              <p className="text-sm text-black/50 dark:text-white/40">
                No documents yet. Upload your first PDF above.
              </p>
            </Card>
          )}

          {documents.map((doc) => (
            <Card key={doc.id} className="flex items-center gap-4 p-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/10">
                <FileText className="size-5 text-brand-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-black/85 dark:text-white/85">
                  {doc.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-black/40 dark:text-white/35">
                  <span>{doc.pages} pages</span>
                  <span>·</span>
                  <span>{doc.chunks} chunks</span>
                  <span>·</span>
                  <span>{(doc.sizeBytes / 1024).toFixed(0)} KB</span>
                </div>
              </div>
              <Badge tone="neutral">
                <Clock className="size-3" /> {formatMs(doc.indexingTimeMs)}
              </Badge>
              <Badge tone="green">
                <CheckCircle2 className="size-3" /> {doc.embeddingStatus}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                className="text-red-500 hover:bg-red-500/10"
                disabled={deletingId === doc.id}
                onClick={() => handleDelete(doc)}
                title="Delete document"
              >
                {deletingId === doc.id ? <Spinner /> : <Trash2 className="size-3.5" />}
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
