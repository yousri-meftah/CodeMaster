import { motion } from "framer-motion";
import type { GrowthVisual } from "../types";

export default function GrowthView({ visual }: { visual: GrowthVisual }) {
  const max = Math.max(1, ...visual.series.map((s) => s.steps));
  return (
    <div className="w-full max-w-2xl space-y-3">
      <div className="mb-2 text-center">
        <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">n = {visual.n}</span>
      </div>
      {visual.series.map((s) => (
        <div key={s.label} className={`grid grid-cols-[5.5rem_1fr_3.5rem] items-center gap-3 ${s.highlight === false ? "opacity-40" : ""}`}>
          <div className="leading-tight">
            <div className="font-mono text-sm font-bold">{s.label}</div>
            <div className="text-[11px] text-muted-foreground">{s.name}</div>
          </div>
          <div className="h-7 overflow-hidden rounded-md bg-muted">
            <motion.div
              className={`h-full rounded-md ${s.highlight ? "bg-primary" : "bg-foreground/25"}`}
              initial={false}
              animate={{ width: `${Math.max(1.5, (s.steps / max) * 100)}%` }}
              transition={{ type: "spring", stiffness: 160, damping: 24 }}
            />
          </div>
          <div className="text-right font-mono text-sm tabular-nums">{s.steps.toLocaleString()}</div>
        </div>
      ))}
      <p className="pt-1 text-center text-[11px] text-muted-foreground">bars = steps of work, to scale</p>
    </div>
  );
}
