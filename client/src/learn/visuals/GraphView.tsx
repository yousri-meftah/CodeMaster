import { motion } from "framer-motion";
import type { GraphNodeState, GraphVisual } from "../types";

const nodeFill: Record<GraphNodeState, string> = {
  unseen: "fill-card stroke-border",
  queued: "fill-amber-500/20 stroke-amber-500",
  current: "fill-primary/25 stroke-primary",
  done: "fill-emerald-500/20 stroke-emerald-500",
};

const edgeKey = (a: string, b: string) => [a, b].sort().join("-");

export default function GraphView({ visual }: { visual: GraphVisual }) {
  const pos = Object.fromEntries(visual.nodes.map((node) => [node.id, node]));
  const active = new Set(visual.activeEdges ?? []);
  const tree = new Set(visual.treeEdges ?? []);

  return (
    <svg viewBox="0 0 100 64" className="h-auto w-full max-w-2xl" role="img" aria-label="Graph">
      {visual.edges.map(([a, b]) => {
        const key = edgeKey(a, b);
        const isActive = active.has(key);
        const isTree = tree.has(key);
        return (
          <line
            key={key}
            x1={pos[a].x}
            y1={pos[a].y}
            x2={pos[b].x}
            y2={pos[b].y}
            className={`transition-all duration-300 ${
              isActive ? "stroke-amber-500" : isTree ? "stroke-primary" : "stroke-border"
            }`}
            strokeWidth={isActive ? 1.1 : isTree ? 0.9 : 0.5}
            strokeDasharray={isActive ? "2 1.2" : undefined}
            strokeLinecap="round"
          />
        );
      })}
      {visual.nodes.map((node) => {
        const state = visual.nodeState[node.id] ?? "unseen";
        const badge = visual.badges?.[node.id];
        return (
          <g key={node.id}>
            <circle cx={node.x} cy={node.y} r={4.6} className="fill-card" />
            <motion.circle
              cx={node.x}
              cy={node.y}
              r={4.6}
              strokeWidth={0.7}
              className={`transition-colors duration-300 ${nodeFill[state]}`}
              initial={false}
              animate={{ scale: state === "current" ? 1.15 : 1 }}
              style={{ transformOrigin: `${node.x}px ${node.y}px` }}
            />
            <text x={node.x} y={node.y + 1.2} textAnchor="middle" className="fill-foreground text-[3.4px] font-bold">
              {node.id}
            </text>
            {badge !== undefined && (
              <g>
                <rect x={node.x + 3} y={node.y - 8.4} width={6.4} height={4.2} rx={2.1} className="fill-primary" />
                <text x={node.x + 6.2} y={node.y - 5.4} textAnchor="middle" className="fill-primary-foreground text-[2.8px] font-bold">
                  {badge}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
