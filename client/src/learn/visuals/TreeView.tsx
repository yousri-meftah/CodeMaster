import { motion } from "framer-motion";
import type { CellMark, TreeVisual } from "../types";

const fill: Record<CellMark | "none", string> = {
  none: "fill-card stroke-border",
  active: "fill-primary/25 stroke-primary",
  compare: "fill-amber-500/25 stroke-amber-500",
  found: "fill-emerald-500/30 stroke-emerald-500",
  sorted: "fill-emerald-500/15 stroke-emerald-500/60",
  pivot: "fill-violet-500/25 stroke-violet-500",
  swap: "fill-rose-500/25 stroke-rose-500",
  dim: "fill-muted stroke-border opacity-40",
};

const chip: Record<CellMark | "none", string> = {
  none: "border-border bg-card",
  active: "border-primary bg-primary/15",
  compare: "border-amber-500 bg-amber-500/15",
  found: "border-emerald-500 bg-emerald-500/20",
  sorted: "border-emerald-500/50 bg-emerald-500/10",
  pivot: "border-violet-500 bg-violet-500/15",
  swap: "border-rose-500 bg-rose-500/15",
  dim: "border-border opacity-40",
};

export default function TreeView({ visual }: { visual: TreeVisual }) {
  const h = visual.height ?? 64;
  const pos = Object.fromEntries(visual.nodes.map((n) => [n.id, n]));
  return (
    <div className="flex w-full flex-col items-center gap-4">
      {visual.nodes.length > 0 && (
        <svg
          viewBox={`0 0 100 ${h}`}
          className="h-auto w-full max-w-2xl"
          role="img"
          aria-label="Tree"
        >
          {visual.edges.map(([a, b]) => {
            const p = pos[a];
            const q = pos[b];
            if (!p || !q) return null;
            const mark = visual.edgeMarks?.[`${a}-${b}`];
            return (
              <line
                key={`${a}-${b}`}
                x1={p.x}
                y1={p.y}
                x2={q.x}
                y2={q.y}
                className={
                  mark === "active"
                    ? "stroke-amber-500"
                    : mark === "path"
                      ? "stroke-primary"
                      : "stroke-border"
                }
                strokeWidth={mark ? 1 : 0.6}
                strokeDasharray={mark === "active" ? "2 1.2" : undefined}
              />
            );
          })}
          {visual.nodes.map((n) => {
            const m = visual.marks?.[n.id];
            return (
              <motion.g key={n.id} initial={false} animate={{ x: 0, y: 0 }}>
                <circle cx={n.x} cy={n.y} r={4.4} className="fill-card" />
                <motion.circle
                  initial={false}
                  animate={{ cx: n.x, cy: n.y }}
                  transition={{ type: "spring", stiffness: 260, damping: 28 }}
                  r={4.4}
                  strokeWidth={0.7}
                  className={`transition-colors duration-300 ${fill[m ?? "none"]}`}
                />
                <motion.text
                  initial={false}
                  animate={{ x: n.x, y: n.y + 1.2 }}
                  transition={{ type: "spring", stiffness: 260, damping: 28 }}
                  textAnchor="middle"
                  className="fill-foreground text-[3.2px] font-bold"
                >
                  {n.label}
                </motion.text>
                {n.sub && (
                  <text
                    x={n.x}
                    y={n.y + 8.2}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[2.4px] font-semibold"
                  >
                    {n.sub}
                  </text>
                )}
              </motion.g>
            );
          })}
        </svg>
      )}
      {visual.array && (
        <div className="w-full">
          <p className="mb-1 text-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {visual.array.label}
          </p>
          <div className="flex w-full justify-center gap-1">
            {visual.array.items.map((v, i) => (
              <div
                key={i}
                className="flex min-w-0 max-w-[2.75rem] flex-1 flex-col items-center"
              >
                <div
                  className={`flex aspect-square w-full items-center justify-center rounded-md border-2 text-xs font-bold tabular-nums ${chip[visual.array!.marks?.[i] ?? "none"]}`}
                >
                  {v}
                </div>
                <span className="text-[9px] text-muted-foreground">{i}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {visual.output && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {visual.output.label}
          </span>
          {visual.output.items.length === 0 && (
            <span className="text-xs text-muted-foreground">(nothing yet)</span>
          )}
          {visual.output.items.map((v, i) => (
            <motion.span
              key={`${i}-${v}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-md border-2 border-emerald-500 bg-emerald-500/15 px-2 py-0.5 text-xs font-bold"
            >
              {v}
            </motion.span>
          ))}
        </div>
      )}
    </div>
  );
}
