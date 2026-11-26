import type { GridVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { adjacency, type G, gv, P } from "./graph-utils";

const lesson: Lesson<G> = {
  slug: "graph-representation",
  chapter: "graphs",
  title: "Representing graphs",
  tagline:
    "Adjacency lists and matrices: two ways to write down who connects to whom.",
  minutes: 5,
  level: "Beginner",
  complexity: {
    time: "List: O(deg) to scan neighbours · Matrix: O(1) edge check",
    space: "List O(V + E) · Matrix O(V²)",
  },
  input: presetInput("Graph", "Pick a graph.", [
    { label: "Village (undirected)", value: P.village },
    { label: "Courses (directed)", value: P.courses },
  ]),
  code: {
    python: `
{list}adj = {v: [] for v in nodes}           # adjacency list
{edge}for a, b in edges:
{edge}    adj[a].append(b)
{undir}    if not directed: adj[b].append(a)   # both directions
{matrix}m = [[0] * n for _ in range(n)]          # adjacency matrix
{matrix}for a, b in edges: m[i[a]][i[b]] = 1`,
    javascript: `
{list}const adj = Object.fromEntries(nodes.map((v) => [v, []]));
{edge}for (const [a, b] of edges) {
{edge}  adj[a].push(b);
{undir}  if (!directed) adj[b].push(a);
{edge}}
{matrix}const m = nodes.map(() => Array(n).fill(0));
{matrix}for (const [a, b] of edges) m[idx[a]][idx[b]] = 1;`,
    java: `
{list}Map<String, List<String>> adj = new HashMap<>();
{edge}for (String[] e : edges) {
{edge}    adj.computeIfAbsent(e[0], k -> new ArrayList<>()).add(e[1]);
{undir}    if (!directed) adj.computeIfAbsent(e[1], k -> new ArrayList<>()).add(e[0]);
{edge}}
{matrix}int[][] m = new int[n][n];
{matrix}for (String[] e : edges) m[idx.get(e[0])][idx.get(e[1])] = 1;`,
    cpp: `
{list}unordered_map<char, vector<char>> adj;
{edge}for (auto [a, b] : edges) {
{edge}    adj[a].push_back(b);
{undir}    if (!directed) adj[b].push_back(a);
{edge}}
{matrix}vector<vector<int>> m(n, vector<int>(n));
{matrix}for (auto [a, b] : edges) m[idx[a]][idx[b]] = 1;`,
  },
  trace: (g) => {
    const r = new Recorder();
    const lists: Record<string, string[]> = Object.fromEntries(
      g.nodes.map((n) => [n.id, []]),
    );
    const side = () =>
      g.nodes.map((n) => ({
        label: n.id,
        value: lists[n.id].length ? lists[n.id].join(",") : "–",
      }));
    r.push({
      title: g.directed ? "A directed graph" : "An undirected graph",
      kind: "idea",
      line: "list",
      text: `${g.nodes.length} nodes and ${g.edges.length} edges. ${g.directed ? "Each edge is one-way, like a prerequisite: A → C means A comes before C." : "Each edge works both ways, like a road."} The adjacency list stores, for every node, who it connects to.`,
      visual: gv(g, { side: side() }),
    });
    g.edges.forEach(([a, b], k) => {
      lists[a].push(b);
      if (!g.directed) lists[b].push(a);
      if (k < 3 || k === g.edges.length - 1)
        r.push({
          title: `Edge ${a}${g.directed ? "→" : "–"}${b}`,
          kind: "step",
          line: g.directed ? "edge" : "undir",
          text: g.directed
            ? `Add ${b} to ${a}'s list. ${b}'s list does not change: the edge only goes one way.`
            : `Add ${b} to ${a}'s list and ${a} to ${b}'s list.`,
          visual: gv(g, {
            active: [[a, b]],
            state: { [a]: "current", [b]: "queued" },
            side: side(),
          }),
        });
    });
    const adj = adjacency(g);
    const busiest = g.nodes.reduce(
      (b, n) => (adj[n.id].length > adj[b.id].length ? n : b),
      g.nodes[0],
    );
    r.push({
      title: "All edges added",
      kind: "step",
      line: "edge",
      text: "Every edge is recorded. Scanning a node's neighbours now costs only as much as its list is long.",
      visual: gv(g, { side: side() }),
      predict: r.maybeAsk(1, () =>
        ask(
          `How many entries are in ${busiest.id}'s list?`,
          `${adj[busiest.id].length}`,
          [
            `${adj[busiest.id].length + 1}`,
            `${Math.max(adj[busiest.id].length - 1, 0)}`,
            `${g.edges.length}`,
          ],
          `${busiest.id} ${g.directed ? "has" : "touches"} ${adj[busiest.id].length} edge${adj[busiest.id].length === 1 ? "" : "s"}${g.directed ? " leaving it" : ""}: ${adj[busiest.id].map((x) => x.to).join(", ")}.`,
        ),
      ),
    });
    const ids = g.nodes.map((n) => n.id);
    const cells = ids.map((a) =>
      ids.map((b) => (adj[a].some((x) => x.to === b) ? 1 : 0)),
    );
    const marks: GridVisual["marks"] = {};
    cells.forEach((row, i) =>
      row.forEach((v, j) => v && (marks[`${i},${j}`] = "found")),
    );
    r.push({
      title: "The same graph as a matrix",
      kind: "step",
      line: "matrix",
      text: `Row = from, column = to. A 1 means there is an edge. ${g.directed ? "The matrix is not symmetric, because edges are one-way." : "The matrix is symmetric across the diagonal, because every edge goes both ways."}`,
      visual: {
        kind: "grid",
        cells,
        rowLabels: ids,
        colLabels: ids,
        marks,
        title: "adjacency matrix",
      },
    });
    r.push({
      title: "Which one to use?",
      kind: "result",
      line: "matrix",
      text: `The matrix uses ${ids.length}×${ids.length} = ${ids.length ** 2} cells for ${g.edges.length} edges, but answers "is there an edge?" instantly. Most real graphs are sparse, so adjacency lists are the usual choice.`,
      visual: {
        kind: "grid",
        cells,
        rowLabels: ids,
        colLabels: ids,
        marks,
        title: "adjacency matrix",
      },
    });
    return r.frames;
  },
  takeaways: [
    "Adjacency list: each node keeps its neighbours. O(V + E) memory.",
    "Adjacency matrix: V×V grid of 0/1. O(1) edge checks, O(V²) memory.",
    "Undirected edges are stored in both directions.",
  ],
  practice: ["Find if Path Exists in Graph"],
};
export default lesson;
