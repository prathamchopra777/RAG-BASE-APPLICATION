import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import { Trophy, Zap, Target, Play, Sparkles } from "lucide-react";
import { api } from "../lib/api";
import { Badge, Button, Card, Skeleton } from "../components/ui";
import { useToast } from "../components/Toast";
import { formatMs, formatPct, cn } from "../lib/utils";
import type { BenchmarkRun } from "../types";

const COLORS: Record<string, string> = {
  dense: "#6d3bff",
  sparse: "#06b6d4",
  hybrid: "#f59e0b",
};

function buildRadarData(run: BenchmarkRun) {
  const metrics = ["faithfulness", "answerRelevancy", "contextPrecision", "contextRecall"] as const;
  const labels: Record<string, string> = {
    faithfulness: "Faithfulness",
    answerRelevancy: "Relevancy",
    contextPrecision: "Precision",
    contextRecall: "Recall",
  };
  return metrics.map((m) => {
    const row: Record<string, any> = { metric: labels[m] };
    for (const r of run.results) row[r.strategy] = r.metrics[m];
    return row;
  });
}

function buildLatencyData(run: BenchmarkRun) {
  return run.results.map((r) => ({
    strategy: r.strategy,
    retrieval: r.metrics.retrievalTimeMs,
    generation: r.metrics.generationTimeMs,
  }));
}

export function Evaluation() {
  const [run, setRun] = useState<BenchmarkRun | null>(null);
  const [history, setHistory] = useState<BenchmarkRun[]>([]);
  const [running, setRunning] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api
      .benchmarkHistory()
      .then((res) => {
        setHistory(res.runs);
        if (res.runs.length > 0) setRun(res.runs[0]);
      })
      .finally(() => setLoadingHistory(false));
  }, []);

  async function handleRunBenchmark() {
    setRunning(true);
    try {
      const res = await api.runBenchmark();
      setRun(res.run);
      setHistory((h) => [res.run, ...h]);
      toast(`Benchmark complete — ${res.run.winner} wins`, "success");
    } catch (err: any) {
      toast(err.message ?? "Benchmark failed. Upload a document first.", "error");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="h-screen overflow-y-auto px-8 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-black/90 dark:text-white">
              Evaluation Dashboard
            </h1>
            <p className="mt-1 text-sm text-black/40 dark:text-white/40">
              Compare dense, sparse, and hybrid retrieval on faithfulness, relevancy & latency
            </p>
          </div>
          <Button onClick={handleRunBenchmark} disabled={running}>
            {running ? (
              <>
                <Sparkles className="size-4 animate-pulse" /> Running benchmark…
              </>
            ) : (
              <>
                <Play className="size-4" /> Run Benchmark
              </>
            )}
          </Button>
        </div>

        {loadingHistory && (
          <div className="mt-8 grid grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        )}

        {!loadingHistory && !run && (
          <Card className="mt-10 flex flex-col items-center gap-2 p-12 text-center">
            <Target className="size-8 text-black/20 dark:text-white/20" />
            <p className="text-sm text-black/50 dark:text-white/40">
              No benchmark runs yet. Upload a document, then click "Run Benchmark" to compare
              retrieval strategies.
            </p>
          </Card>
        )}

        {run && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Card className="flex items-center gap-3 p-5">
                <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/10">
                  <Trophy className="size-5 text-amber-500" />
                </div>
                <div>
                  <p className="text-xs text-black/40 dark:text-white/40">Overall Winner</p>
                  <p className="text-base font-semibold capitalize text-black/85 dark:text-white/85">
                    {run.winner} ⭐
                  </p>
                </div>
              </Card>
              <Card className="flex items-center gap-3 p-5">
                <div className="flex size-10 items-center justify-center rounded-xl bg-cyan-500/10">
                  <Zap className="size-5 text-cyan-500" />
                </div>
                <div>
                  <p className="text-xs text-black/40 dark:text-white/40">Fastest Strategy</p>
                  <p className="text-base font-semibold capitalize text-black/85 dark:text-white/85">
                    {run.fastest}
                  </p>
                </div>
              </Card>
              <Card className="flex items-center gap-3 p-5">
                <div className="flex size-10 items-center justify-center rounded-xl bg-brand-500/10">
                  <Target className="size-5 text-brand-500" />
                </div>
                <div>
                  <p className="text-xs text-black/40 dark:text-white/40">Most Accurate</p>
                  <p className="text-base font-semibold capitalize text-black/85 dark:text-white/85">
                    {run.mostAccurate}
                  </p>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card className="p-5">
                <p className="mb-2 text-sm font-medium text-black/70 dark:text-white/70">
                  Strategy Comparison — Quality Metrics
                </p>
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={buildRadarData(run)}>
                    <PolarGrid stroke="currentColor" className="opacity-10" />
                    <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: "currentColor", opacity: 0.5 }} />
                    <PolarRadiusAxis domain={[0, 1]} tick={{ fontSize: 9, opacity: 0.4 }} />
                    {run.results.map((r) => (
                      <Radar
                        key={r.strategy}
                        name={r.strategy}
                        dataKey={r.strategy}
                        stroke={COLORS[r.strategy]}
                        fill={COLORS[r.strategy]}
                        fillOpacity={0.15}
                      />
                    ))}
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </Card>

              <Card className="p-5">
                <p className="mb-2 text-sm font-medium text-black/70 dark:text-white/70">
                  Retrieval vs Generation Latency
                </p>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={buildLatencyData(run)}>
                    <CartesianGrid strokeOpacity={0.08} vertical={false} />
                    <XAxis dataKey="strategy" tick={{ fontSize: 12, fill: "currentColor", opacity: 0.5 }} />
                    <YAxis tick={{ fontSize: 11, fill: "currentColor", opacity: 0.4 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="retrieval" stackId="a" fill="#6d3bff" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="generation" stackId="a" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </div>

            <Card className="p-5">
              <p className="mb-3 text-sm font-medium text-black/70 dark:text-white/70">Leaderboard</p>
              <div className="space-y-2">
                {[...run.results]
                  .sort((a, b) => b.metrics.faithfulness - a.metrics.faithfulness)
                  .map((r, i) => (
                    <div
                      key={r.strategy}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-4 py-3",
                        i === 0
                          ? "bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-500/20"
                          : "bg-black/[0.02] dark:bg-white/[0.03]"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-black/40 dark:text-white/30">
                          #{i + 1}
                        </span>
                        <span className="text-sm font-medium capitalize text-black/85 dark:text-white/85">
                          {r.strategy}
                        </span>
                        {i === 0 && <Badge tone="amber">Winner ⭐</Badge>}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-black/50 dark:text-white/40">
                        <span>Faithfulness {formatPct(r.metrics.faithfulness)}</span>
                        <span>Relevancy {formatPct(r.metrics.answerRelevancy)}</span>
                        <span>{formatMs(r.metrics.latencyMs)}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}
