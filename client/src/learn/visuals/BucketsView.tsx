import { AnimatePresence, motion } from "framer-motion";
import type { BucketsVisual } from "../types";
import { markClasses } from "./tones";

export default function BucketsView({ visual }: { visual: BucketsVisual }) {
  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-4">
      {visual.incoming && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="rounded-md border-2 border-primary bg-primary/15 px-2 py-0.5 font-mono font-bold">
            {visual.incoming.key}
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            {visual.incoming.detail}
          </span>
        </div>
      )}
      {visual.bits && (
        <div className="flex w-full justify-center gap-1">
          {visual.bits.bits.map((b, i) => (
            <div
              key={i}
              className="flex min-w-0 max-w-[2.5rem] flex-1 flex-col items-center"
            >
              <div
                className={`flex aspect-square w-full items-center justify-center rounded-md border-2 font-mono text-sm font-bold ${
                  visual.bits!.marks?.[i]
                    ? markClasses[visual.bits!.marks[i]]
                    : b
                      ? "border-primary/60 bg-primary/10"
                      : "border-border bg-card text-muted-foreground"
                }`}
              >
                {b}
              </div>
              <span className="text-[9px] text-muted-foreground">{i}</span>
            </div>
          ))}
        </div>
      )}
      {visual.buckets.length > 0 && (
        <div className="w-full space-y-1.5">
          {visual.buckets.map((bucket, i) => (
            <div key={i} className="flex items-center gap-2">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 font-mono text-xs font-bold ${
                  visual.marks?.[i]
                    ? markClasses[visual.marks[i]]
                    : "border-border bg-muted/60"
                }`}
              >
                {i}
              </span>
              <div className="flex min-h-[2.25rem] flex-1 flex-wrap items-center gap-1 rounded-md border border-dashed px-1.5 py-1">
                <AnimatePresence initial={false}>
                  {bucket.map((item) => (
                    <motion.span
                      key={item}
                      layout
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className={`rounded-md border-2 px-2 py-0.5 font-mono text-xs font-bold ${
                        visual.itemMarks?.[item]
                          ? markClasses[visual.itemMarks[item]]
                          : "border-border bg-card"
                      }`}
                    >
                      {item}
                    </motion.span>
                  ))}
                </AnimatePresence>
                {bucket.length === 0 && (
                  <span className="text-[11px] text-muted-foreground/60">
                    empty
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
