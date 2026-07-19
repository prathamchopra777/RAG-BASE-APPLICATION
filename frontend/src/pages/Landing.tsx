import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, Zap, Layers, Gauge } from "lucide-react";

const features = [
  {
    icon: Layers,
    title: "Hybrid Retrieval",
    desc: "Dense embeddings + BM25 keyword search, blended live with an alpha slider.",
  },
  {
    icon: Gauge,
    title: "Live Evaluation",
    desc: "Faithfulness, relevancy, precision & recall scored on every answer.",
  },
  {
    icon: Zap,
    title: "One-Click Benchmark",
    desc: "Compare dense vs sparse vs hybrid across your knowledge base instantly.",
  },
];

export function Landing() {
  return (
    <div className="min-h-screen w-full bg-mesh bg-white text-black/90 dark:bg-[#0a0a12] dark:text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center px-6 pt-28 text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-500/20 bg-brand-500/10 px-4 py-1.5 text-xs font-medium text-brand-600 dark:text-brand-300"
        >
          <Sparkles className="size-3.5" />
          Retrieval-Augmented Generation, made transparent
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="max-w-3xl text-5xl font-semibold tracking-tight sm:text-6xl"
        >
          Chat with your product knowledge.
          <br />
          <span className="bg-gradient-to-r from-brand-500 to-accent-500 bg-clip-text text-transparent">
            See exactly why.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-6 max-w-xl text-base text-black/55 dark:text-white/50"
        >
          Upload manuals, FAQs, and spec sheets. ContextFlow AI answers with cited sources,
          live retrieval strategy comparison, and RAG evaluation metrics — in real time.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mt-10 flex items-center gap-3"
        >
          <Link
            to="/chat"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-accent-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/30 transition-transform hover:scale-[1.02]"
          >
            Launch Demo <ArrowRight className="size-4" />
          </Link>
          <Link
            to="/evaluation"
            className="inline-flex items-center gap-2 rounded-xl border border-black/10 px-6 py-3 text-sm font-semibold text-black/70 transition-colors hover:bg-black/5 dark:border-white/15 dark:text-white/70 dark:hover:bg-white/5"
          >
            View Evaluation Dashboard
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mt-20 grid w-full grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {features.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="glass rounded-2xl p-6 text-left shadow-xl shadow-black/5 dark:shadow-black/30"
            >
              <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500/15 to-accent-500/15">
                <Icon className="size-5 text-brand-500" />
              </div>
              <p className="text-sm font-semibold">{title}</p>
              <p className="mt-1 text-sm text-black/50 dark:text-white/45">{desc}</p>
            </div>
          ))}
        </motion.div>

        <div className="h-24" />
      </div>
    </div>
  );
}
