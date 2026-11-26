import { motion } from "framer-motion";
import type { GraphNodeState, GraphVisual } from "../types";

const nodeFill: Record<GraphNodeState, string> = {
  unseen: "fill-card stroke-border",
  queued: "fill-amber-500/20 stroke-amber-500",
  current: "fill-primary/25 stroke-primary",
  done: "fill-emerald-500/20 stroke-emerald-500",
};

const groupFill = [
  "fill-sky-500/25 stroke-sky-500",
  "fill-violet-500/25 stroke-violet-500",
  "fill-rose-500/25 stroke-rose-500",
  "fill-emerald-500/25 stroke-emerald-500",
  "fill-amber-500/25 stroke-amber-500",
  "fill-fuchsia-500/25 stroke-fuchsia-500",
];

/** Undirected edges use a sorted key ("A-B"); directed edges keep their order ("A>B"). */
export const edgeKey = (a: string, b: string, directed?: boolean) =>
  directed ? `${a}>${b}` : [a, b].sort().join("-");

const R = 4.6;

export default function GraphView({ visual }: { visual: GraphVisual }) {
  const pos = Object.fromEntries(visual.nodes.map((node) => [node.id, node]));
  const active = new Set(visual.activeEdges ?? []);
  const tree = new Set(visual.treeEdges ?? []);
  const markerId = "arrow-head";

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <svg
        viewBox="0 0 100 64"
        className="h-auto w-full max-w-2xl"
        role="img"
        aria-label="Graph"
      >
        <defs>
          {(["muted", "tree", "active"] as const).map((tone) => (
            <marker
              key={tone}
              id={`${markerId}-${tone}`}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="4"
              markerHeight="4"
              orient="auto-start-reverse"
            >
              <path
                d="M 0 0 L 10 5 L 0 10 z"
                className={
                  tone === "active"
                    ? "fill-amber-500"
                    : tone === "tree"
                      ? "fill-primary"
                      : "fill-muted-foreground/60"
                }
              />
            </marker>
          ))}
        </defs>
        {visual.edges.map(([a, b]) => {
          const key = edgeKey(a, b, visual.directed);
          const isActive = active.has(key);
          const isTree = tree.has(key);
          const p = pos[a];
          const q = pos[b];
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const x1 = p.x + ux * R;
          const y1 = p.y + uy * R;
          const x2 = q.x - ux * (R + (visual.directed ? 0.6 : 0));
          const y2 = q.y - uy * (R + (visual.directed ? 0.6 : 0));
          const weight = visual.weights?.[key];
          const tone = isActive ? "active" : isTree ? "tree" : "muted";
          return (
            <g key={key}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                className={`transition-all duration-300 ${isActive ? "stroke-amber-500" : isTree ? "stroke-primary" : "stroke-border"}`}
                strokeWidth={isActive ? 1.1 : isTree ? 0.9 : 0.5}
                strokeDasharray={isActive ? "2 1.2" : undefined}
                strokeLinecap="round"
                markerEnd={
                  visual.directed ? `url(#${markerId}-${tone})` : undefined
                }
              />
              {weight !== undefined && (
                <g>
                  <rect
                    x={(p.x + q.x) / 2 - 2.6}
                    y={(p.y + q.y) / 2 - 2.1}
                    width={5.2}
                    height={4.2}
                    rx={1}
                    className="fill-background stroke-border"
                    strokeWidth={0.2}
                  />
                  <text
                    x={(p.x + q.x) / 2}
                    y={(p.y + q.y) / 2 + 1.1}
                    textAnchor="middle"
                    className="fill-foreground text-[2.8px] font-semibold"
                  >
                    {weight}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {visual.nodes.map((node) => {
          const state = visual.nodeState[node.id] ?? "unseen";
          const group = visual.groups?.[node.id];
          const fill =
            group !== undefined && state !== "current"
              ? groupFill[group % groupFill.length]
              : nodeFill[state];
          const badge = visual.badges?.[node.id];
          return (
            <g key={node.id}>
              <circle cx={node.x} cy={node.y} r={R} className="fill-card" />
              <motion.circle
                cx={node.x}
                cy={node.y}
                r={R}
                strokeWidth={0.7}
                className={`transition-colors duration-300 ${fill}`}
                initial={false}
                animate={{ scale: state === "current" ? 1.15 : 1 }}
                style={{ transformOrigin: `${node.x}px ${node.y}px` }}
              />
              <text
                x={node.x}
                y={node.y + 1.2}
                textAnchor="middle"
                className="fill-foreground text-[3.4px] font-bold"
              >
                {node.id}
              </text>
              {badge !== undefined && (
                <g>
                  <rect
                    x={node.x + 2.6}
                    y={node.y - 8.4}
                    width={Math.max(6.4, badge.length * 2 + 2.4)}
                    height={4.2}
                    rx={2.1}
                    className="fill-primary"
                  />
                  <text
                    x={node.x + 2.6 + Math.max(6.4, badge.length * 2 + 2.4) / 2}
                    y={node.y - 5.4}
                    textAnchor="middle"
                    className="fill-primary-foreground text-[2.8px] font-bold"
                  >
                    {badge}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
      {visual.side && visual.side.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {visual.side.map((s) => (
            <span
              key={s.label}
              className="rounded-md border bg-card px-2 py-1 text-xs"
            >
              <span className="text-muted-foreground">{s.label}: </span>
              <span className="font-mono font-bold">{s.value}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
