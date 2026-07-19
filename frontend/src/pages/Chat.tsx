import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import {
  Send,
  Copy,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  ChevronDown,
  FileText,
  Clock,
  Layers,
  Coins,
  Gauge,
  Lightbulb,
  MessageSquare,
} from "lucide-react";
import { api } from "../lib/api";
import { cn, formatMs, formatPct } from "../lib/utils";
import { Badge, Button, Card, Spinner } from "../components/ui";
import { useToast } from "../components/Toast";
import type { ChatTurn, RetrievalStrategy } from "../types";

const SAMPLE_QUESTIONS = [
  "What is the battery life?",
  "Does it support Bluetooth?",
  "How do I reset the device?",
  "Is the watch waterproof?",
];

const STRATEGIES: { value: RetrievalStrategy; label: string; desc: string }[] = [
  { value: "dense", label: "Dense", desc: "Dense" },
  { value: "sparse", label: "Sparse", desc: "Sparse" },
  { value: "hybrid", label: "Hybrid", desc: "Hybrid" },
];

function SourceCard({ source }: { source: ChatTurn["sources"][number] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-black/5 bg-black/[0.02] dark:border-white/10 dark:bg-white/[0.03]">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left"
      >
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="size-3.5 shrink-0 text-brand-500" />
          <span className="truncate text-xs font-medium text-black/75 dark:text-white/75">
            {source.documentName}
          </span>
          <Badge tone="neutral" className="shrink-0 py-0.5">
            p.{source.page}
          </Badge>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[11px] text-black/40 dark:text-white/35">
            {formatPct(source.score)} match
          </span>
          <ChevronDown
            className={cn("size-3.5 text-black/40 transition-transform", open && "rotate-180")}
          />
        </div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <p className="border-t border-black/5 px-3 py-2.5 text-xs leading-relaxed text-black/60 dark:border-white/10 dark:text-white/55">
              {source.text}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MetricPill({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg bg-black/[0.03] px-2.5 py-1.5 text-xs dark:bg-white/[0.05]">
      <Icon className="size-3.5 text-black/40 dark:text-white/40" />
      <span className="text-black/40 dark:text-white/40">{label}</span>
      <span className="font-medium text-black/75 dark:text-white/80">{value}</span>
    </div>
  );
}

function TurnCard({
  turn,
  onRegenerate,
  onFeedback,
}: {
  turn: ChatTurn;
  onRegenerate: () => void;
  onFeedback: (fb: "up" | "down") => void;
}) {
  const toast = useToast();
  const confidenceTone = turn.metrics.confidence > 0.7 ? "green" : turn.metrics.confidence > 0.4 ? "amber" : "red";

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <div className="max-w-xl rounded-2xl rounded-tr-sm bg-gradient-to-r from-brand-500 to-accent-500 px-4 py-2.5 text-sm text-white shadow-lg shadow-brand-500/20">
          {turn.question}
        </div>
      </div>

      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone="brand">
            <Layers className="size-3" /> {turn.metrics.strategy}
            {turn.metrics.alpha !== undefined ? ` · α=${turn.metrics.alpha.toFixed(2)}` : ""}
          </Badge>
          <Badge tone={confidenceTone as any}>
            <Gauge className="size-3" /> {formatPct(turn.metrics.confidence)} confidence
          </Badge>
        </div>

        <div className="prose prose-sm max-w-none text-[15px] leading-relaxed text-black/85 dark:text-white/90 prose-invert:dark">
          <ReactMarkdown>{turn.answer}</ReactMarkdown>
        </div>

        {turn.insight && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-brand-500/15 bg-brand-500/5 px-3 py-2.5 text-xs text-black/60 dark:text-white/60">
            <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-brand-500" />
            <span>
              <span className="font-medium text-brand-600 dark:text-brand-300">Why this answer? </span>
              {turn.insight}
            </span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <MetricPill icon={Clock} label="Total" value={formatMs(turn.metrics.totalTimeMs)} />
          <MetricPill icon={Clock} label="Retrieval" value={formatMs(turn.metrics.retrievalTimeMs)} />
          <MetricPill icon={Clock} label="Generation" value={formatMs(turn.metrics.generationTimeMs)} />
          <MetricPill icon={FileText} label="Chunks" value={String(turn.metrics.chunksRetrieved)} />
          <MetricPill icon={Coins} label="Tokens" value={String(turn.metrics.tokensUsed)} />
        </div>

        {turn.sources.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-black/40 dark:text-white/35">
              Sources ({turn.sources.length})
            </p>
            <div className="space-y-1.5">
              {turn.sources.map((s, i) => (
                <SourceCard key={i} source={s} />
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center gap-1 border-t border-black/5 pt-3 dark:border-white/10">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              navigator.clipboard.writeText(turn.answer);
              toast("Answer copied to clipboard", "success");
            }}
          >
            <Copy className="size-3.5" /> Copy
          </Button>
          <Button variant="ghost" size="sm" onClick={onRegenerate}>
            <RotateCcw className="size-3.5" /> Regenerate
          </Button>
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className={turn.feedback === "up" ? "text-emerald-500" : ""}
              onClick={() => onFeedback("up")}
            >
              <ThumbsUp className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={turn.feedback === "down" ? "text-red-500" : ""}
              onClick={() => onFeedback("down")}
            >
              <ThumbsDown className="size-3.5" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function Chat() {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [strategy, setStrategy] = useState<RetrievalStrategy>("hybrid");
  const [alpha, setAlpha] = useState(0.5);
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  useEffect(() => {
    api
      .chatHistory()
      .then((res) => setTurns(res.history))
      .catch(() => {
        /* fresh install, no history yet */
      })
      .finally(() => setHistoryLoaded(true));
  }, []);

  useEffect(() => {
    if (!historyLoaded) return;
    bottomRef.current?.scrollIntoView({ behavior: "auto" });
  }, [historyLoaded]);

  useEffect(() => {
    if (!historyLoaded) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, loading, historyLoaded]);

  async function ask(question: string) {
    if (!question.trim() || loading) return;
    setLoading(true);
    setInput("");
    try {
      const res = await api.chat(question, strategy, alpha);
      setTurns((t) => [...t, { ...res, question }]);
    } catch (err: any) {
      toast(err.message ?? "Something went wrong", "error");
    } finally {
      setLoading(false);
    }
  }

  async function regenerate(index: number) {
    const question = turns[index].question;
    setLoading(true);
    try {
      const res = await api.chat(question, strategy, alpha);
      setTurns((t) => {
        const copy = [...t];
        copy[index] = { ...res, question };
        return copy;
      });
    } catch (err: any) {
      toast(err.message ?? "Regenerate failed", "error");
    } finally {
      setLoading(false);
    }
  }

  async function feedback(index: number, fb: "up" | "down") {
    const turn = turns[index];
    setTurns((t) => {
      const copy = [...t];
      copy[index] = { ...copy[index], feedback: fb };
      return copy;
    });
    try {
      await api.feedback(turn.id, fb);
    } catch {
      /* non-critical */
    }
  }

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center justify-between border-b border-black/5 bg-white/70 px-6 py-4 backdrop-blur-xl dark:border-white/5 dark:bg-black/20">
        <div>
          <h1 className="text-lg font-semibold text-black/90 dark:text-white">Knowledge Chat</h1>
          <p className="text-xs text-black/40 dark:text-white/40">
            Ask questions across your uploaded product documents
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-xl bg-black/5 p-1 dark:bg-white/5">
            {STRATEGIES.map((s) => (
              <button
                key={s.value}
                onClick={() => setStrategy(s.value)}
                title={s.desc}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  strategy === s.value
                    ? "bg-white text-brand-600 shadow dark:bg-white/15 dark:text-brand-300"
                    : "text-black/45 dark:text-white/40"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {strategy === "hybrid" && (
        <div className="flex items-center gap-3 border-b border-black/5 bg-white/50 px-6 py-2.5 dark:border-white/5 dark:bg-black/10">
          <span className="text-xs text-black/40 dark:text-white/40">Sparse</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={alpha}
            onChange={(e) => setAlpha(Number(e.target.value))}
            className="h-1.5 flex-1 max-w-xs accent-brand-500"
          />
          <span className="text-xs text-black/40 dark:text-white/40">Dense</span>
          <Badge tone="brand" className="ml-2">α = {alpha.toFixed(2)}</Badge>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-3xl space-y-6">
          {historyLoaded && turns.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/15 to-accent-500/15">
                <MessageSquare className="size-7 text-brand-500" />
              </div>
              <p className="text-base font-medium text-black/70 dark:text-white/70">
                Ask anything about your product docs
              </p>
              <p className="mt-1 text-sm text-black/40 dark:text-white/40">
                Try one of these demo questions to get started
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {SAMPLE_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => ask(q)}
                    className="rounded-full border border-black/10 px-4 py-2 text-sm text-black/60 transition-colors hover:border-brand-500/40 hover:text-brand-600 dark:border-white/10 dark:text-white/55 dark:hover:text-brand-300"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {turns.map((turn, i) => (
            <TurnCard
              key={i}
              turn={turn}
              onRegenerate={() => regenerate(i)}
              onFeedback={(fb) => feedback(i, fb)}
            />
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-sm text-black/40 dark:text-white/40">
              <Spinner /> Retrieving context and generating answer…
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t border-black/5 bg-white/70 px-6 py-4 backdrop-blur-xl dark:border-white/5 dark:bg-black/20">
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ask(input)}
            placeholder="Ask about battery life, warranty, setup..."
            className="flex-1 rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-brand-500/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
          />
          <Button onClick={() => ask(input)} disabled={loading || !input.trim()}>
            <Send className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
