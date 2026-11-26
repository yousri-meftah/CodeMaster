import type { GraphNodeState, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { adjacency, type G, gv, P } from "./graph-utils";

const detour: G = {
  nodes: [
    { id: "A", x: 10, y: 34 },
    { id: "B", x: 36, y: 14 },
    { id: "C", x: 36, y: 54 },
    { id: "D", x: 64, y: 34 },
    { id: "E", x: 90, y: 34 },
  ],
  edges: [
    ["A", "B"],
    ["A", "C"],
    ["B", "D"],
    ["C", "D"],
    ["D", "E"],
    ["B", "C"],
  ],
  w: [7, 2, 1, 6, 3, 3],
};

const lesson: Lesson<G> = {
  slug: "dijkstra",
  chapter: "graphs",
  title: "Dijkstra's shortest paths",
  tagline:
    "Always settle the closest unsettled node; its distance can never improve again.",
  minutes: 8,
  level: "Advanced",
  complexity: {
    time: "O((V + E) log V)",
    space: "O(V)",
    note: "Needs non-negative edge weights.",
  },
  input: presetInput("Graph", "Shortest paths from A.", [
    { label: "Road map", value: P.roads },
    { label: "Detour is shorter", value: detour },
  ]),
  code: {
    python: `
{init}dist = {v: inf for v in nodes}; dist[src] = 0
{init}pq = [(0, src)]
{loop}while pq:
{pop}    d, u = heapq.heappop(pq)
{stale}    if d > dist[u]: continue            # outdated entry
{relax}    for v, w in adj[u]:
{relax}        if d + w < dist[v]:             # found a shorter way to v
{update}            dist[v] = d + w
{update}            heapq.heappush(pq, (dist[v], v))
{done}return dist`,
    javascript: `
{init}const dist = Object.fromEntries(nodes.map((v) => [v, Infinity])); dist[src] = 0;
{init}const pq = new MinHeap([[0, src]]);
{loop}while (pq.size) {
{pop}  const [d, u] = pq.pop();
{stale}  if (d > dist[u]) continue;
{relax}  for (const [v, w] of adj[u]) {
{relax}    if (d + w < dist[v]) {
{update}      dist[v] = d + w; pq.push([dist[v], v]);
{relax}    }
{relax}  }
{loop}}
{done}return dist;`,
    java: `
{init}Map<String, Integer> dist = new HashMap<>(); dist.put(src, 0);
{init}PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[0] - b[0]); pq.add(new int[]{0, id(src)});
{loop}while (!pq.isEmpty()) {
{pop}    int[] top = pq.poll(); int d = top[0]; String u = name(top[1]);
{stale}    if (d > dist.get(u)) continue;
{relax}    for (Edge e : adj.get(u)) {
{relax}        if (d + e.w < dist.getOrDefault(e.to, Integer.MAX_VALUE)) {
{update}            dist.put(e.to, d + e.w); pq.add(new int[]{d + e.w, id(e.to)});
{relax}        }
{relax}    }
{loop}}
{done}return dist;`,
    cpp: `
{init}map<char, int> dist; for (char v : nodes) dist[v] = INT_MAX; dist[src] = 0;
{init}priority_queue<pair<int,char>, vector<pair<int,char>>, greater<>> pq; pq.push({0, src});
{loop}while (!pq.empty()) {
{pop}    auto [d, u] = pq.top(); pq.pop();
{stale}    if (d > dist[u]) continue;
{relax}    for (auto [v, w] : adj[u]) {
{relax}        if (d + w < dist[v]) {
{update}            dist[v] = d + w; pq.push({dist[v], v});
{relax}        }
{relax}    }
{loop}}
{done}return dist;`,
  },
  trace: (g) => {
    const r = new Recorder();
    const adj = adjacency(g);
    const dist: Record<string, number> = Object.fromEntries(
      g.nodes.map((n) => [n.id, Infinity]),
    );
    const prev: Record<string, string> = {};
    const state: Record<string, GraphNodeState> = {};
    let pq: [number, string][] = [[0, "A"]];
    dist.A = 0;
    state.A = "queued";
    const tree = () =>
      Object.entries(prev).map(([v, u]) => [u, v] as [string, string]);
    const view = (active: [string, string][] = []) =>
      gv(g, {
        state: { ...state },
        badges: Object.fromEntries(
          Object.entries(dist).map(([k, v]) => [
            k,
            v === Infinity ? "∞" : `${v}`,
          ]),
        ),
        tree: tree(),
        active,
        side: [
          {
            label: "queue",
            value: pq.length
              ? [...pq]
                  .sort((a, b) => a[0] - b[0])
                  .map(([d, v]) => `${v}:${d}`)
                  .join(" ")
              : "empty",
          },
        ],
      });
    r.push({
      title: "Distances start at ∞",
      kind: "idea",
      line: "init",
      text: "Badges show the best known distance from A. Only A is known (0). The priority queue always hands us the closest node not yet settled.",
      visual: view(),
    });
    let asked = 0;
    while (pq.length) {
      pq.sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
      const [d, u] = pq.shift()!;
      if (d > dist[u] || state[u] === "done") {
        r.push({
          title: `Skip stale ${u}:${d}`,
          kind: "step",
          line: "stale",
          text: `${u} was already settled at ${dist[u]}. This older queue entry (${d}) is out of date.`,
          visual: view(),
        });
        continue;
      }
      state[u] = "current";
      r.push({
        title: `Settle ${u} at ${d}`,
        kind: "step",
        line: "pop",
        text: `${u} is the closest unsettled node. Every other route to it would go through something at least as far, so ${d} is final.`,
        visual: view(),
      });
      for (const { to: v, w } of adj[u]) {
        if (state[v] === "done") continue;
        const nd = d + w;
        const better = nd < dist[v];
        const predict =
          asked < 2 && dist[v] !== Infinity
            ? (asked++,
              ask(
                `Going ${u} → ${v} costs ${d} + ${w} = ${nd}. ${v} currently has ${dist[v]}. Update it?`,
                better ? `Yes, to ${nd}` : `No, keep ${dist[v]}`,
                [better ? `No, keep ${dist[v]}` : `Yes, to ${nd}`],
                better
                  ? `${nd} < ${dist[v]}: a shorter route was found.`
                  : `${nd} is not shorter than ${dist[v]}.`,
                asked,
              ))
            : undefined;
        if (better) {
          dist[v] = nd;
          prev[v] = u;
          pq.push([nd, v]);
          state[v] = "queued";
        }
        r.push({
          title: better ? `${v}: ${nd}` : `${v} stays ${dist[v]}`,
          kind: "step",
          line: better ? "update" : "relax",
          text: better
            ? `${d} + ${w} = ${nd} is better than before. Record it and queue ${v}.`
            : `${d} + ${w} = ${nd} is not shorter than ${dist[v]}. No change.`,
          visual: view([[u, v]]),
          predict,
        });
      }
      state[u] = "done";
    }
    r.push({
      title: "All shortest distances",
      kind: "result",
      line: "done",
      text: `${g.nodes.map((n) => `${n.id}=${dist[n.id]}`).join(", ")}. The highlighted edges form the shortest-path tree from A.`,
      visual: view(),
    });
    return r.frames;
  },
  verify: (g, frames) => {
    const adj = adjacency(g);
    const d: Record<string, number> = Object.fromEntries(
      g.nodes.map((n) => [n.id, Infinity]),
    );
    d.A = 0;
    for (let i = 0; i < g.nodes.length; i++)
      for (const u in adj)
        for (const { to, w } of adj[u]) if (d[u] + w < d[to]) d[to] = d[u] + w;
    return frames[frames.length - 1].text.startsWith(
      g.nodes.map((n) => `${n.id}=${d[n.id]}`).join(", "),
    )
      ? null
      : "wrong distances";
  },
  takeaways: [
    "Settle the closest unsettled node; its distance is final.",
    "Relax its edges: keep any shorter route found.",
    "Fails with negative edges; use Bellman-Ford there.",
  ],
  practice: ["Network Delay Time", "Path With Minimum Effort"],
};
export default lesson;
