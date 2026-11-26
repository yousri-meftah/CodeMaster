import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { type G, gv } from "./graph-utils";

const neg: G = {
  directed: true,
  nodes: [
    { id: "A", x: 10, y: 34 },
    { id: "B", x: 38, y: 14 },
    { id: "C", x: 38, y: 54 },
    { id: "D", x: 66, y: 34 },
    { id: "E", x: 90, y: 34 },
  ],
  edges: [
    ["A", "B"],
    ["A", "C"],
    ["B", "C"],
    ["C", "D"],
    ["B", "D"],
    ["D", "E"],
  ],
  w: [4, 5, -3, 2, 6, 1],
};
const negCycle: G = {
  directed: true,
  nodes: [
    { id: "A", x: 10, y: 34 },
    { id: "B", x: 40, y: 14 },
    { id: "C", x: 70, y: 34 },
    { id: "D", x: 40, y: 54 },
  ],
  edges: [
    ["A", "B"],
    ["B", "C"],
    ["C", "D"],
    ["D", "B"],
  ],
  w: [1, 2, -4, 1],
};

const lesson: Lesson<G> = {
  slug: "bellman-ford",
  chapter: "graphs",
  title: "Bellman-Ford",
  tagline:
    "Relax every edge V−1 times; it copes with negative weights and spots negative loops.",
  minutes: 8,
  level: "Advanced",
  complexity: { time: "O(V · E)", space: "O(V)" },
  input: presetInput("Graph", "Shortest paths from A.", [
    { label: "Negative edge", value: neg },
    { label: "Negative cycle", value: negCycle },
  ]),
  code: {
    python: `
{init}dist = {v: inf for v in nodes}; dist[src] = 0
{round}for _ in range(len(nodes) - 1):         # V-1 rounds
{edge}    for a, b, w in edges:
{relax}        if dist[a] + w < dist[b]:
{relax}            dist[b] = dist[a] + w
{check}for a, b, w in edges:                    # one extra round
{neg}    if dist[a] + w < dist[b]: raise ValueError("negative cycle")
{done}return dist`,
    javascript: `
{init}const dist = Object.fromEntries(nodes.map((v) => [v, Infinity])); dist[src] = 0;
{round}for (let i = 0; i < nodes.length - 1; i++)
{edge}  for (const [a, b, w] of edges)
{relax}    if (dist[a] + w < dist[b]) dist[b] = dist[a] + w;
{check}for (const [a, b, w] of edges)
{neg}  if (dist[a] + w < dist[b]) throw new Error("negative cycle");
{done}return dist;`,
    java: `
{init}Map<String, Long> dist = initInfinity(nodes); dist.put(src, 0L);
{round}for (int i = 0; i < nodes.size() - 1; i++)
{edge}    for (Edge e : edges)
{relax}        if (dist.get(e.a) + e.w < dist.get(e.b)) dist.put(e.b, dist.get(e.a) + e.w);
{check}for (Edge e : edges)
{neg}    if (dist.get(e.a) + e.w < dist.get(e.b)) throw new IllegalStateException("negative cycle");
{done}return dist;`,
    cpp: `
{init}map<char, long long> dist; for (char v : nodes) dist[v] = INF; dist[src] = 0;
{round}for (size_t i = 0; i + 1 < nodes.size(); i++)
{edge}    for (auto [a, b, w] : edges)
{relax}        if (dist[a] != INF && dist[a] + w < dist[b]) dist[b] = dist[a] + w;
{check}for (auto [a, b, w] : edges)
{neg}    if (dist[a] != INF && dist[a] + w < dist[b]) throw runtime_error("negative cycle");
{done}return dist;`,
  },
  trace: (g) => {
    const r = new Recorder();
    const dist: Record<string, number> = Object.fromEntries(
      g.nodes.map((n) => [n.id, Infinity]),
    );
    dist.A = 0;
    const fmt = (x: number) => (x === Infinity ? "∞" : `${x}`);
    const view = (active: [string, string][] = [], round = "") =>
      gv(g, {
        badges: Object.fromEntries(
          Object.entries(dist).map(([k, v]) => [k, fmt(v)]),
        ),
        active,
        side: round ? [{ label: "round", value: round }] : [],
      });
    const E = g.edges.map(([a, b], i) => ({ a, b, w: g.w![i] }));
    r.push({
      title: "Relax everything, repeatedly",
      kind: "idea",
      line: "init",
      text: `No greedy choice here. Each round tries every edge once. A shortest path uses at most ${g.nodes.length - 1} edges, so ${g.nodes.length - 1} rounds are enough, even with negative weights.`,
      visual: view(),
    });
    let asked = false;
    for (let round = 1; round < g.nodes.length; round++) {
      const changed: string[] = [];
      const act: [string, string][] = [];
      for (const { a, b, w } of E) {
        if (dist[a] === Infinity || dist[a] + w >= dist[b]) continue;
        const before = dist[b];
        const nd = dist[a] + w;
        if (!asked && w < 0 && before !== Infinity) {
          asked = true;
          r.push({
            title: `Edge ${a} → ${b} (${w})`,
            kind: "step",
            line: "relax",
            text: `${a} is at ${dist[a]}, the edge costs ${w}.`,
            visual: view([[a, b]], `${round}`),
            predict: ask(
              `${b} is at ${fmt(before)}. Going through ${a} costs ${dist[a]} + (${w}) = ${nd}. New value for ${b}?`,
              `${nd}`,
              [fmt(before), `${dist[a] - w}`],
              `A negative edge makes the path cheaper: ${nd} < ${fmt(before)}. Dijkstra might have settled ${b} too early; Bellman-Ford keeps checking.`,
            ),
          });
        }
        dist[b] = nd;
        changed.push(`${b}: ${fmt(before)}→${nd}`);
        act.push([a, b]);
      }
      r.push({
        title: `Round ${round}: ${changed.length ? `${changed.length} update${changed.length === 1 ? "" : "s"}` : "no change"}`,
        kind: "step",
        line: changed.length ? "relax" : "round",
        text: changed.length
          ? `Tried all ${E.length} edges. Improved ${changed.join(", ")}.`
          : "Nothing improved, so the distances are final. Real code can stop early here.",
        visual: view(act, `${round} of ${g.nodes.length - 1}`),
      });
      if (!changed.length) break;
    }
    const bad = E.find(
      ({ a, b, w }) => dist[a] !== Infinity && dist[a] + w < dist[b],
    );
    if (bad) {
      r.push({
        title: "Extra round still improves",
        kind: "step",
        line: "neg",
        text: `After ${g.nodes.length - 1} rounds, ${bad.a} → ${bad.b} can still lower ${bad.b}. That only happens if a loop has negative total weight: you could go round it forever.`,
        visual: view([[bad.a, bad.b]], "check"),
      });
      r.push({
        title: "Negative cycle",
        kind: "result",
        line: "neg",
        text: "There is no shortest path: every lap around the loop makes the path cheaper. Bellman-Ford reports this instead of a wrong answer.",
        visual: view([[bad.a, bad.b]]),
      });
    } else
      r.push({
        title: "Distances are final",
        kind: "result",
        line: "done",
        text: `${g.nodes.map((n) => `${n.id}=${fmt(dist[n.id])}`).join(", ")}. The check round found nothing to improve, so there is no negative cycle.`,
        visual: view(),
      });
    return r.frames;
  },
  takeaways: [
    "Relax all edges V−1 times.",
    "Handles negative weights, unlike Dijkstra.",
    "If a V-th round still improves something, there is a negative cycle.",
  ],
  practice: ["Cheapest Flights Within K Stops"],
};
export default lesson;
