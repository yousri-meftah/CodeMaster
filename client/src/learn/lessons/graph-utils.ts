import type { GraphNodeState, GraphVisual } from "../types";
import { edgeKey } from "../visuals/GraphView";

export type G = {
  nodes: { id: string; x: number; y: number }[];
  edges: [string, string][];
  directed?: boolean;
  /** weights parallel to edges */
  w?: number[];
};

export const ek = (g: G, a: string, b: string) => edgeKey(a, b, g.directed);

export const adjacency = (g: G) => {
  const adj: Record<string, { to: string; w: number }[]> = Object.fromEntries(
    g.nodes.map((n) => [n.id, []]),
  );
  g.edges.forEach(([a, b], i) => {
    const w = g.w?.[i] ?? 1;
    adj[a].push({ to: b, w });
    if (!g.directed) adj[b].push({ to: a, w });
  });
  Object.values(adj).forEach((l) => l.sort((p, q) => p.to.localeCompare(q.to)));
  return adj;
};

export const gv = (
  g: G,
  o: {
    state?: Record<string, GraphNodeState>;
    badges?: Record<string, string>;
    active?: [string, string][];
    tree?: [string, string][];
    groups?: Record<string, number>;
    side?: { label: string; value: string }[];
    hideWeights?: boolean;
  } = {},
): GraphVisual => ({
  kind: "graph",
  nodes: g.nodes,
  edges: g.edges,
  directed: g.directed,
  weights:
    g.w && !o.hideWeights
      ? Object.fromEntries(g.edges.map(([a, b], i) => [ek(g, a, b), g.w![i]]))
      : undefined,
  nodeState: { ...(o.state ?? {}) },
  badges: o.badges ? { ...o.badges } : undefined,
  activeEdges: (o.active ?? []).map(([a, b]) => ek(g, a, b)),
  treeEdges: (o.tree ?? []).map(([a, b]) => ek(g, a, b)),
  groups: o.groups ? { ...o.groups } : undefined,
  side: o.side,
});

export const list = (xs: string[]) => (xs.length ? xs.join(" ") : "empty");

/** Preset graphs, laid out inside a 100 x 64 box (keep y >= 12 for badges). */
export const P = {
  // undirected
  village: {
    nodes: [
      { id: "A", x: 12, y: 20 },
      { id: "B", x: 34, y: 14 },
      { id: "C", x: 30, y: 46 },
      { id: "D", x: 56, y: 30 },
      { id: "E", x: 56, y: 56 },
      { id: "F", x: 80, y: 16 },
      { id: "G", x: 88, y: 46 },
    ],
    edges: [
      ["A", "B"],
      ["A", "C"],
      ["B", "D"],
      ["C", "D"],
      ["C", "E"],
      ["D", "F"],
      ["F", "G"],
      ["E", "G"],
    ],
  } as G,
  islands: {
    nodes: [
      { id: "A", x: 10, y: 18 },
      { id: "B", x: 28, y: 14 },
      { id: "C", x: 18, y: 42 },
      { id: "D", x: 50, y: 22 },
      { id: "E", x: 62, y: 46 },
      { id: "F", x: 80, y: 16 },
      { id: "G", x: 90, y: 40 },
      { id: "H", x: 40, y: 54 },
    ],
    edges: [
      ["A", "B"],
      ["A", "C"],
      ["B", "C"],
      ["D", "E"],
      ["E", "H"],
      ["F", "G"],
    ],
  } as G,
  // directed acyclic (course prerequisites)
  courses: {
    directed: true,
    nodes: [
      { id: "A", x: 10, y: 18 },
      { id: "B", x: 10, y: 48 },
      { id: "C", x: 36, y: 30 },
      { id: "D", x: 60, y: 14 },
      { id: "E", x: 60, y: 48 },
      { id: "F", x: 86, y: 30 },
    ],
    edges: [
      ["A", "C"],
      ["B", "C"],
      ["C", "D"],
      ["C", "E"],
      ["B", "E"],
      ["D", "F"],
      ["E", "F"],
    ],
  } as G,
  // directed with a cycle
  loopy: {
    directed: true,
    nodes: [
      { id: "A", x: 12, y: 32 },
      { id: "B", x: 36, y: 14 },
      { id: "C", x: 62, y: 14 },
      { id: "D", x: 50, y: 50 },
      { id: "E", x: 86, y: 32 },
    ],
    edges: [
      ["A", "B"],
      ["B", "C"],
      ["C", "D"],
      ["D", "B"],
      ["C", "E"],
    ],
  } as G,
  // weighted undirected
  roads: {
    nodes: [
      { id: "A", x: 10, y: 34 },
      { id: "B", x: 32, y: 14 },
      { id: "C", x: 32, y: 54 },
      { id: "D", x: 58, y: 34 },
      { id: "E", x: 80, y: 14 },
      { id: "F", x: 88, y: 50 },
    ],
    edges: [
      ["A", "B"],
      ["A", "C"],
      ["B", "C"],
      ["B", "D"],
      ["C", "D"],
      ["B", "E"],
      ["D", "E"],
      ["D", "F"],
      ["E", "F"],
    ],
    w: [4, 2, 1, 5, 8, 10, 2, 6, 3],
  } as G,
};
