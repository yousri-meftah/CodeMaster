import { AnimatePresence, motion } from "framer-motion";
import type { StackVisual } from "../types";

const statusText: Record<NonNullable<StackVisual["status"]>, { label: string; cls: string }> = {
  running: { label: "Scanning", cls: "bg-muted text-muted-foreground" },
  match: { label: "Pair closed", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  mismatch: { label: "Wrong closer", cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
  valid: { label: "Balanced", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  invalid: { label: "Not balanced", cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
};

export default function StackView({ visual }: { visual: StackVisual }) {
  const status = statusText[visual.status ?? "running"];
  return (
    <div className="flex w-full flex-col items-center gap-6 sm:flex-row sm:items-end sm:justify-center sm:gap-12">
      <div className="flex flex-col items-center gap-3">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Input</span>
        <div className="flex max-w-full flex-wrap justify-center gap-1">
          {visual.input.split("").map((ch, i) => (
            <span
              key={i}
              className={`flex h-10 w-8 items-center justify-center rounded-md border-2 font-mono text-lg font-bold transition-all duration-300 ${
                i === visual.cursor
                  ? "-translate-y-1 border-primary bg-primary/15"
                  : i < visual.cursor
                    ? "border-transparent text-muted-foreground/50"
                    : "border-border bg-card"
              }`}
            >
              {ch}
            </span>
          ))}
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.cls}`}>{status.label}</span>
      </div>

      <div className="flex flex-col items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Stack</span>
        <div className="flex h-56 w-20 flex-col-reverse items-center gap-1.5 overflow-hidden rounded-b-xl border-2 border-t-0 border-foreground/30 p-2">
          <AnimatePresence initial={false}>
            {visual.stack.map((ch, i) => (
              <motion.span
                key={`${i}-${ch}`}
                initial={{ opacity: 0, y: -40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -40 }}
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className={`flex h-9 w-full shrink-0 items-center justify-center rounded-md border-2 font-mono text-lg font-bold ${
                  i === visual.stack.length - 1 ? "border-primary bg-primary/15" : "border-border bg-card"
                }`}
              >
                {ch}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
        <span className="text-[11px] text-muted-foreground">top is up</span>
      </div>
    </div>
  );
}
