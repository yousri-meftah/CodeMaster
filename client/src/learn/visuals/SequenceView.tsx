import { AnimatePresence, motion } from "framer-motion";
import type { SequenceVisual } from "../types";
import { markClasses } from "./tones";

const spring = { type: "spring", stiffness: 380, damping: 30 } as const;

function Box({
  label,
  mark,
}: {
  label: string;
  mark?: keyof typeof markClasses;
}) {
  return (
    <div
      className={`flex h-10 min-w-[2.5rem] items-center justify-center rounded-md border-2 px-2 font-mono text-sm font-bold transition-colors duration-300 sm:h-11 ${
        mark ? markClasses[mark] : "border-border bg-card"
      }`}
    >
      {label}
    </div>
  );
}

export default function SequenceView({ visual }: { visual: SequenceVisual }) {
  const { items, mode } = visual;

  const chips = (
    <div className="flex min-h-[1.75rem] flex-wrap justify-center gap-2 text-xs">
      {visual.incoming && (
        <span className="rounded-full bg-primary/15 px-3 py-1 font-semibold text-primary">
          in: {visual.incoming}
        </span>
      )}
      {visual.outgoing && (
        <span className="rounded-full bg-amber-500/15 px-3 py-1 font-semibold text-amber-700 dark:text-amber-300">
          out: {visual.outgoing}
        </span>
      )}
    </div>
  );

  let body: JSX.Element;
  if (mode === "stack") {
    body = (
      <div className="flex flex-col items-center gap-2">
        <div className="flex min-h-[14rem] w-28 flex-col-reverse items-stretch gap-1.5 rounded-b-xl border-2 border-t-0 border-foreground/30 p-2">
          <AnimatePresence initial={false}>
            {items.map((it, i) => (
              <motion.div
                key={it.id}
                layout
                initial={{ opacity: 0, y: -30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={spring}
              >
                <Box
                  label={it.label}
                  mark={
                    visual.marks?.[i] ??
                    (i === items.length - 1 ? "active" : undefined)
                  }
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <span className="text-[11px] text-muted-foreground">top ↑</span>
      </div>
    );
  } else if (mode === "ring") {
    const cap = visual.capacity ?? items.length;
    const r = 34;
    body = (
      <svg
        viewBox="0 0 100 100"
        className="h-64 w-64"
        role="img"
        aria-label="Circular buffer"
      >
        {Array.from({ length: cap }).map((_, i) => {
          const a = (i / cap) * Math.PI * 2 - Math.PI / 2;
          const x = 50 + r * Math.cos(a);
          const y = 50 + r * Math.sin(a);
          const it = items[i];
          const mark = visual.marks?.[i];
          return (
            <g key={i}>
              <rect
                x={x - 7}
                y={y - 7}
                width={14}
                height={14}
                rx={2.5}
                strokeWidth={0.8}
                className={
                  mark === "active"
                    ? "fill-primary/20 stroke-primary"
                    : mark === "compare"
                      ? "fill-amber-500/20 stroke-amber-500"
                      : it && it.label
                        ? "fill-card stroke-foreground/40"
                        : "fill-muted stroke-border"
                }
              />
              <text
                x={x}
                y={y + 1.8}
                textAnchor="middle"
                className="fill-foreground text-[5px] font-bold"
              >
                {it?.label ?? ""}
              </text>
              <text
                x={50 + (r - 14) * Math.cos(a)}
                y={50 + (r - 14) * Math.sin(a) + 1.2}
                textAnchor="middle"
                className="fill-muted-foreground text-[3.4px]"
              >
                {i}
              </text>
              {visual.head === i && (
                <text
                  x={50 + (r + 13) * Math.cos(a)}
                  y={50 + (r + 13) * Math.sin(a) + 1.2}
                  textAnchor="middle"
                  className="fill-primary text-[4px] font-bold"
                >
                  head
                </text>
              )}
              {visual.tail === i && (
                <text
                  x={50 + (r + 13) * Math.cos(a)}
                  y={
                    50 + (r + 13) * Math.sin(a) + (visual.head === i ? 6 : 1.2)
                  }
                  textAnchor="middle"
                  className="fill-amber-600 text-[4px] font-bold"
                >
                  tail
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  } else {
    body = (
      <div className="flex w-full items-center justify-center gap-2">
        <span className="shrink-0 text-[11px] font-semibold text-muted-foreground">
          {mode === "queue" ? "front ←" : "⇆ front"}
        </span>
        <div className="flex min-h-[3rem] min-w-[6rem] max-w-full flex-wrap items-center justify-center gap-1.5 rounded-xl border-2 border-x-0 border-foreground/30 px-2 py-2">
          <AnimatePresence initial={false}>
            {items.map((it, i) => (
              <motion.div
                key={it.id}
                layout
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={spring}
              >
                <Box label={it.label} mark={visual.marks?.[i]} />
              </motion.div>
            ))}
          </AnimatePresence>
          {items.length === 0 && (
            <span className="text-xs text-muted-foreground">empty</span>
          )}
        </div>
        <span className="shrink-0 text-[11px] font-semibold text-muted-foreground">
          {mode === "queue" ? "← back" : "back ⇆"}
        </span>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-4">
      {chips}
      {body}
      {visual.extra && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {visual.extra.label}
          </span>
          {visual.extra.items.length === 0 && (
            <span className="text-xs text-muted-foreground">(none yet)</span>
          )}
          {visual.extra.items.map((v, i) => (
            <span
              key={i}
              className="rounded-md border-2 border-emerald-500 bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold"
            >
              {v}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
