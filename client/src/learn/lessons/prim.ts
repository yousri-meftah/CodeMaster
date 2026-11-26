import type { GraphNodeState, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { adjacency, type G, gv, P } from "./graph-utils";

const lesson: Lesson<G> = {
  slug: "prim",
  chapter: "graphs",
  title: "Minimum spanning tree: Prim",
  tagline:
    "Grow one tree outward, always adding the cheapest edge that reaches a new node.",
  minutes: 7,
  level: "Advanced",
  complexity: { time: "O(E log V)", space: "O(V + E)" },
  input: presetInput("Graph", "Start growing from A.", [
    { label: "Road map", value: P.roads },
  ]),
  code: {
    python: `
{init}in_tree, total = {src}, 0
{init}pq = [(w, src, v) for v, w in adj[src]]; heapq.heapify(pq)
{loop}while pq and len(in_tree) < n:
{pop}    w, a, b = heapq.heappop(pq)       # cheapest edge leaving the tree
{skip}    if b in in_tree: continue         # both ends inside: useless
{take}    in_tree.add(b); total += w
{push}    for v, w2 in adj[b]:
{push}        if v not in in_tree: heapq.heappush(pq, (w2, b, v))
{done}return total`,
    javascript: `
{init}const inTree = new Set([src]); let total = 0;
{init}const pq = new MinHeap(adj[src].map(([v, w]) => [w, src, v]));
{loop}while (pq.size && inTree.size < n) {
{pop}  const [w, a, b] = pq.pop();
{skip}  if (inTree.has(b)) continue;
{take}  inTree.add(b); total += w;
{push}  for (const [v, w2] of adj[b]) if (!inTree.has(v)) pq.push([w2, b, v]);
{loop}}
{done}return total;`,
    java: `
{init}Set<String> inTree = new HashSet<>(List.of(src)); int total = 0;
{init}PriorityQueue<Edge> pq = new PriorityQueue<>(Comparator.comparingInt(e -> e.w)); pq.addAll(adj.get(src));
{loop}while (!pq.isEmpty() && inTree.size() < n) {
{pop}    Edge e = pq.poll();
{skip}    if (inTree.contains(e.to)) continue;
{take}    inTree.add(e.to); total += e.w;
{push}    for (Edge f : adj.get(e.to)) if (!inTree.contains(f.to)) pq.add(f);
{loop}}
{done}return total;`,
    cpp: `
{init}set<char> inTree{src}; int total = 0;
{init}priority_queue<tuple<int,char,char>, vector<tuple<int,char,char>>, greater<>> pq; for (auto [v, w] : adj[src]) pq.emplace(w, src, v);
{loop}while (!pq.empty() && (int)inTree.size() < n) {
{pop}    auto [w, a, b] = pq.top(); pq.pop();
{skip}    if (inTree.count(b)) continue;
{take}    inTree.insert(b); total += w;
{push}    for (auto [v, w2] : adj[b]) if (!inTree.count(v)) pq.emplace(w2, b, v);
{loop}}
{done}return total;`,
  },
  trace: (g) => {
    const r = new Recorder();
    const adj = adjacency(g);
    const inTree = new Set(["A"]);
    const tree: [string, string][] = [];
    let total = 0;
    let pq: { w: number; a: string; b: string }[] = adj.A.map(({ to, w }) => ({
      w,
      a: "A",
      b: to,
    }));
    const state = (): Record<string, GraphNodeState> =>
      Object.fromEntries(
        g.nodes.map((n) => [
          n.id,
          inTree.has(n.id)
            ? "done"
            : pq.some((e) => e.b === n.id)
              ? "queued"
              : "unseen",
        ]),
      );
    const view = (active: [string, string][] = []) =>
      gv(g, {
        state: state(),
        tree: [...tree],
        active,
        side: [
          { label: "cost", value: `${total}` },
          {
            label: "edge queue",
            value:
              [...pq]
                .sort((x, y) => x.w - y.w)
                .map((e) => `${e.a}${e.b}:${e.w}`)
                .join(" ") || "empty",
          },
        ],
      });
    r.push({
      title: "Start the tree at A",
      kind: "idea",
      line: "init",
      text: "The tree (green) begins as just A. All edges leaving it go into a priority queue. Each step adds the cheapest edge that reaches a node outside the tree.",
      visual: view(),
    });
    while (pq.length && inTree.size < g.nodes.length) {
      pq.sort((x, y) => x.w - y.w || x.b.localeCompare(y.b));
      const fresh = pq.filter((e) => !inTree.has(e.b));
      const best = fresh[0];
      const e = pq.shift()!;
      if (inTree.has(e.b)) {
        r.push({
          title: `Skip ${e.a}${e.b} (${e.w})`,
          kind: "step",
          line: "skip",
          text: `${e.b} joined the tree already, so this edge would only make a loop.`,
          visual: view([[e.a, e.b]]),
        });
        continue;
      }
      const predict =
        inTree.size === 2 && fresh.length >= 2
          ? r.maybeAsk(1, () =>
              ask(
                `The tree holds ${[...inTree].join(", ")}. Which edge is added next?`,
                `${best.a}–${best.b} (${best.w})`,
                fresh.slice(1, 3).map((x) => `${x.a}–${x.b} (${x.w})`),
                `It is the cheapest edge with exactly one end in the tree.`,
              ),
            )
          : undefined;
      if (predict)
        r.push({
          title: "Cheapest way out?",
          kind: "step",
          line: "pop",
          text: "Look at the queue of edges leaving the tree.",
          visual: view(),
          predict,
        });
      inTree.add(e.b);
      tree.push([e.a, e.b]);
      total += e.w;
      adj[e.b].forEach(({ to, w }) => {
        if (!inTree.has(to)) pq.push({ w, a: e.b, b: to });
      });
      r.push({
        title: `Add ${e.b} via ${e.a}–${e.b} (${e.w})`,
        kind: "step",
        line: "take",
        text: `${e.b} joins the tree. Its edges to outside nodes go into the queue. Cost so far ${total}.`,
        visual: view([[e.a, e.b]]),
      });
    }
    pq = [];
    r.push({
      title: `Spanning tree cost ${total}`,
      kind: "result",
      line: "done",
      text: `Same idea as Kruskal, different order: Prim grows one connected tree, Kruskal merges many small pieces. Both find a minimum spanning tree.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "Grow one tree from a start node.",
    "Always add the cheapest edge that leaves the tree.",
    "Skip edges whose far end is already inside.",
  ],
  practice: ["Min Cost to Connect All Points"],
};
export default lesson;
