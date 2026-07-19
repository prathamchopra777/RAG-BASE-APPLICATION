import { useEffect, useState } from "react";
import { FileText, Layers, MessageSquare, Gauge, ListOrdered, PieChart } from "lucide-react";
import { api } from "../lib/api";
import { Card, Skeleton, StatCard } from "../components/ui";
import { formatMs } from "../lib/utils";
import type { Stats } from "../types";

export function Admin() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api.stats().then(setStats);
  }, []);

  if (!stats) {
    return (
      <div className="h-screen overflow-y-auto px-8 py-8">
        <div className="mx-auto grid max-w-5xl grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  const maxUsage = Math.max(1, ...Object.values(stats.strategyUsage));

  return (
    <div className="h-screen overflow-y-auto px-8 py-8">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-lg font-semibold text-black/90 dark:text-white">Admin Analytics</h1>
        <p className="mt-1 text-sm text-black/40 dark:text-white/40">
          Platform usage, indexing, and retrieval statistics
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Documents" value={stats.totalDocuments} icon={<FileText className="size-4 text-brand-500" />} />
          <StatCard label="Chunks Indexed" value={stats.totalChunks} icon={<Layers className="size-4 text-brand-500" />} />
          <StatCard label="Total Chats" value={stats.totalChats} icon={<MessageSquare className="size-4 text-brand-500" />} />
          <StatCard
            label="Avg Latency"
            value={formatMs(stats.avgLatencyMs)}
            icon={<Gauge className="size-4 text-brand-500" />}
          />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <p className="mb-3 flex items-center gap-2 text-sm font-medium text-black/70 dark:text-white/70">
              <PieChart className="size-4" /> Retrieval Strategy Usage
            </p>
            {Object.keys(stats.strategyUsage).length === 0 && (
              <p className="text-sm text-black/40 dark:text-white/35">No chats yet.</p>
            )}
            <div className="space-y-3">
              {Object.entries(stats.strategyUsage).map(([strategy, count]) => (
                <div key={strategy}>
                  <div className="mb-1 flex justify-between text-xs text-black/50 dark:text-white/40">
                    <span className="capitalize">{strategy}</span>
                    <span>{count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-500"
                      style={{ width: `${(count / maxUsage) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <p className="mb-3 flex items-center gap-2 text-sm font-medium text-black/70 dark:text-white/70">
              <ListOrdered className="size-4" /> Most Asked Questions
            </p>
            {stats.topQuestions.length === 0 && (
              <p className="text-sm text-black/40 dark:text-white/35">No questions yet.</p>
            )}
            <div className="space-y-2">
              {stats.topQuestions.map((q, i) => (
                <div key={q.question} className="flex items-center justify-between text-sm">
                  <span className="truncate text-black/70 dark:text-white/60">
                    {i + 1}. {q.question}
                  </span>
                  <span className="ml-3 shrink-0 text-xs text-black/40 dark:text-white/35">
                    {q.count}×
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="mt-6 p-5">
          <p className="text-sm font-medium text-black/70 dark:text-white/70">
            Benchmark Runs: <span className="font-semibold text-brand-500">{stats.benchmarkRuns}</span>
          </p>
        </Card>
      </div>
    </div>
  );
}
