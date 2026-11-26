import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { type G, gv, P } from "./graph-utils";

const grid: G = {
  nodes: [
    { id: "A", x: 12, y: 16 },
    { id: "B", x: 50, y: 16 },
    { id: "C", x: 88, y: 16 },
    { id: "D", x: 12, y: 52 },
    { id: "E", x: 50, y: 52 },
    { id: "F", x: 88, y: 52 },
  ],
  edges: [
    ["A", "B"],
    ["B", "C"],
    ["A", "D"],
    ["B", "E"],
    ["C", "F"],
    ["D", "E"],
    ["E", "F"],
  ],
  w: [3, 1, 4, 2, 5, 6, 2],
};

const lesson: Lesson<G> = {
  slug: "kruskal",
  chapter: "graphs",
  title: "Minimum spanning tree: Kruskal",
  tagline:
    "Take the cheapest edges first, skipping any that would close a loop.",
  minutes: 7,
  level: "Advanced",
  complexity: {
    time: "O(E log E)",
    space: "O(V)",
    note: "Sorting the edges dominates; union-find makes loop checks nearly free.",
  },
  input: presetInput("Graph", "Connect every node as cheaply as possible.", [
    { label: "Road map", value: P.roads },
    { label: "Grid", value: grid },
  ]),
  code: {
    python: `
{sort}edges.sort(key=lambda e: e.w)          # cheapest first
{init}uf, tree = UnionFind(nodes), []
{loop}for a, b, w in edges:
{take}    if uf.union(a, b):                 # different groups: no loop
{take}        tree.append((a, b, w))
{skip}    # same group: this edge would close a cycle, skip
{done}return tree                            # V-1 edges`,
    javascript: `
{sort}edges.sort((x, y) => x.w - y.w);
{init}const uf = new UnionFind(nodes), tree = [];
{loop}for (const { a, b, w } of edges) {
{take}  if (uf.union(a, b)) tree.push({ a, b, w });
{skip}  // same group: would close a cycle
{loop}}
{done}return tree;`,
    java: `
{sort}edges.sort(Comparator.comparingInt(e -> e.w));
{init}UnionFind uf = new UnionFind(n); List<Edge> tree = new ArrayList<>();
{loop}for (Edge e : edges) {
{take}    if (uf.union(e.a, e.b)) tree.add(e);
{skip}    // same group: would close a cycle
{loop}}
{done}return tree;`,
    cpp: `
{sort}sort(edges.begin(), edges.end(), [](auto& x, auto& y) { return x.w < y.w; });
{init}UnionFind uf(n); vector<Edge> tree;
{loop}for (auto& e : edges) {
{take}    if (uf.unite(e.a, e.b)) tree.push_back(e);
{skip}    // same group: would close a cycle
{loop}}
{done}return tree;`,
  },
  trace: (g) => {
    const r = new Recorder();
    const parent: Record<string, string> = Object.fromEntries(
      g.nodes.map((n) => [n.id, n.id]),
    );
    const find = (x: string): string =>
      parent[x] === x ? x : (parent[x] = find(parent[x]));
    const E = g.edges
      .map(([a, b], i) => ({ a, b, w: g.w![i] }))
      .sort((x, y) => x.w - y.w || x.a.localeCompare(y.a));
    const tree: [string, string][] = [];
    let cost = 0;
    const view = (active: [string, string][] = []) => {
      const roots = [...new Set(g.nodes.map((n) => find(n.id)))].filter(
        (rt) => g.nodes.filter((n) => find(n.id) === rt).length > 1,
      );
      return gv(g, {
        tree: [...tree],
        active,
        groups: Object.fromEntries(
          g.nodes
            .filter((n) => roots.includes(find(n.id)))
            .map((n) => [n.id, roots.indexOf(find(n.id))]),
        ),
        side: [
          { label: "cost", value: `${cost}` },
          { label: "edges", value: `${tree.length}/${g.nodes.length - 1}` },
        ],
      });
    };
    r.push({
      title: "Cheapest edges first",
      kind: "idea",
      line: "sort",
      text: `Goal: connect all ${g.nodes.length} nodes with the smallest total weight. Sorted edges: ${E.map((e) => `${e.a}${e.b}(${e.w})`).join(", ")}. Nodes that are already connected share a colour; uncoloured nodes are still on their own.`,
      visual: view(),
    });
    let askedSkip = false;
    for (const { a, b, w } of E) {
      if (tree.length === g.nodes.length - 1) break;
      const ok = find(a) !== find(b);
      const predict =
        (!ok && !askedSkip) || (ok && tree.length === 2)
          ? r.maybeAsk(
              2,
              () => (
                (askedSkip = askedSkip || !ok),
                ask(
                  `Next cheapest is ${a}–${b} (${w}). Take it?`,
                  ok ? "Yes" : "No, it makes a loop",
                  [ok ? "No, it makes a loop" : "Yes"],
                  ok
                    ? `${a} and ${b} are in different groups (not the same colour), so the edge joins two pieces.`
                    : `${a} and ${b} are already connected (same colour). Adding ${a}–${b} would close a cycle.`,
                )
              ),
            )
          : undefined;
      r.push({
        title: `Consider ${a}–${b} (${w})`,
        kind: "step",
        line: "loop",
        text: `Are ${a} and ${b} already connected?`,
        visual: view([[a, b]]),
        predict,
      });
      if (ok) {
        parent[find(a)] = find(b);
        tree.push([a, b]);
        cost += w;
        r.push({
          title: `Take ${a}–${b}`,
          kind: "step",
          line: "take",
          text: `Different groups, so ${a}–${b} joins them. Total cost ${cost}.`,
          visual: view(),
        });
      } else
        r.push({
          title: `Skip ${a}–${b}`,
          kind: "step",
          line: "skip",
          text: `${a} and ${b} already share a colour. This edge would make a loop.`,
          visual: view(),
        });
    }
    r.push({
      title: `Spanning tree cost ${cost}`,
      kind: "result",
      line: "done",
      text: `${tree.length} edges connect all ${g.nodes.length} nodes. No cheaper set of edges can do it.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "Sort edges by weight; take each one that joins two different groups.",
    "Union-Find answers 'same group?' fast.",
    "A spanning tree of V nodes has exactly V−1 edges.",
  ],
  practice: ["Min Cost to Connect All Points"],
};
export default lesson;
