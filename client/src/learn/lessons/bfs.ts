import type { Frame, GraphNodeState, GraphVisual, Lesson } from "../types";

type GraphPreset = { name: string; nodes: { id: string; x: number; y: number }[]; edges: [string, string][]; start: string };

const campus: GraphPreset = {
  name: "Campus map",
  start: "A",
  nodes: [
    { id: "A", x: 10, y: 32 },
    { id: "B", x: 30, y: 12 },
    { id: "C", x: 30, y: 52 },
    { id: "D", x: 52, y: 8 },
    { id: "E", x: 52, y: 32 },
    { id: "F", x: 52, y: 56 },
    { id: "G", x: 74, y: 20 },
    { id: "H", x: 90, y: 44 },
  ],
  edges: [
    ["A", "B"], ["A", "C"], ["B", "D"], ["B", "E"], ["C", "E"],
    ["C", "F"], ["D", "G"], ["E", "G"], ["F", "H"], ["G", "H"],
  ],
};

const ring: GraphPreset = {
  name: "Ring with a shortcut",
  start: "A",
  nodes: [
    { id: "A", x: 50, y: 8 },
    { id: "B", x: 78, y: 20 },
    { id: "C", x: 86, y: 46 },
    { id: "D", x: 62, y: 58 },
    { id: "E", x: 38, y: 58 },
    { id: "F", x: 14, y: 46 },
    { id: "G", x: 22, y: 20 },
  ],
  edges: [["A", "B"], ["B", "C"], ["C", "D"], ["D", "E"], ["E", "F"], ["F", "G"], ["G", "A"], ["A", "D"]],
};

const key = (a: string, b: string) => [a, b].sort().join("-");

const lesson: Lesson<GraphPreset> = {
  slug: "bfs",
  chapter: "graphs",
  title: "Breadth-First Search",
  tagline: "Explore a graph in waves to find the fewest hops from a start node.",
  minutes: 6,
  level: "Intermediate",
  complexity: { time: "O(V + E)", space: "O(V)", note: "Gives shortest paths when every edge costs the same." },
  input: {
    label: "Graph",
    hint: "Choose a graph to explore from node A.",
    defaultValue: campus,
    presets: [
      { label: campus.name, value: campus },
      { label: ring.name, value: ring },
    ],
    format: (g) => g.name,
    parse: () => ({ error: "Pick one of the graphs above." }),
    freeText: false,
  },
  code: {
    python: `
{def}from collections import deque
{def}def bfs(graph, start):
{init}    dist = {start: 0}
{init}    queue = deque([start])
{loop}    while queue:
{pop}        node = queue.popleft()
{scan}        for nxt in graph[node]:
{skip}            if nxt in dist: continue
{push}            dist[nxt] = dist[node] + 1
{push}            queue.append(nxt)
{done}    return dist`,
    javascript: `
{def}function bfs(graph, start) {
{init}  const dist = new Map([[start, 0]]);
{init}  const queue = [start];
{loop}  while (queue.length) {
{pop}    const node = queue.shift();
{scan}    for (const nxt of graph[node]) {
{skip}      if (dist.has(nxt)) continue;
{push}      dist.set(nxt, dist.get(node) + 1);
{push}      queue.push(nxt);
{scan}    }
{loop}  }
{done}  return dist;
{def}}`,
    java: `
{def}Map<String, Integer> bfs(Map<String, List<String>> graph, String start) {
{init}    Map<String, Integer> dist = new HashMap<>(Map.of(start, 0));
{init}    ArrayDeque<String> queue = new ArrayDeque<>(List.of(start));
{loop}    while (!queue.isEmpty()) {
{pop}        String node = queue.poll();
{scan}        for (String nxt : graph.get(node)) {
{skip}            if (dist.containsKey(nxt)) continue;
{push}            dist.put(nxt, dist.get(node) + 1);
{push}            queue.add(nxt);
{scan}        }
{loop}    }
{done}    return dist;
{def}}`,
    cpp: `
{def}unordered_map<char,int> bfs(map<char, vector<char>>& graph, char start) {
{init}    unordered_map<char,int> dist{{start, 0}};
{init}    queue<char> q; q.push(start);
{loop}    while (!q.empty()) {
{pop}        char node = q.front(); q.pop();
{scan}        for (char nxt : graph[node]) {
{skip}            if (dist.count(nxt)) continue;
{push}            dist[nxt] = dist[node] + 1;
{push}            q.push(nxt);
{scan}        }
{loop}    }
{done}    return dist;
{def}}`,
  },
  trace: (g) => {
    const adj: Record<string, string[]> = Object.fromEntries(g.nodes.map((n) => [n.id, [] as string[]]));
    g.edges.forEach(([a, b]) => {
      adj[a].push(b);
      adj[b].push(a);
    });
    Object.values(adj).forEach((list) => list.sort());

    const state: Record<string, GraphNodeState> = Object.fromEntries(g.nodes.map((n) => [n.id, "unseen" as GraphNodeState]));
    const dist: Record<string, number> = {};
    const tree: string[] = [];
    const queue: string[] = [];
    const frames: Frame[] = [];
    let predicted = false;

    const visual = (active: string[] = []): GraphVisual => ({
      kind: "graph",
      nodes: g.nodes,
      edges: g.edges,
      nodeState: { ...state },
      badges: Object.fromEntries(Object.entries(dist).map(([k, v]) => [k, String(v)])),
      treeEdges: [...tree],
      activeEdges: active,
    });
    const vars = (extra: { name: string; value: string }[] = []) => [
      ...extra,
      { name: "queue (front → back)", value: queue.length ? queue.join(" ") : "empty" },
      { name: "visited", value: String(Object.keys(dist).length) },
    ];

    dist[g.start] = 0;
    state[g.start] = "queued";
    queue.push(g.start);
    frames.push({
      title: `Start at ${g.start}`,
      kind: "idea",
      line: "init",
      text: `${g.start} is 0 hops from itself. It goes into the queue, a line where the first to arrive is the first to leave. That order is what makes BFS move in waves.`,
      visual: visual(),
      vars: vars(),
      note: "The badge on each node is its distance in hops from the start.",
    });

    while (queue.length) {
      const node = queue.shift()!;
      state[node] = "current";
      frames.push({
        title: `Visit ${node}`,
        kind: "step",
        line: "pop",
        text: `${node} leaves the front of the queue (distance ${dist[node]}). Now look at each neighbour: ${adj[node].join(", ")}.`,
        visual: visual(),
        vars: vars([{ name: "node", value: node }]),
      });
      const fresh: string[] = [];
      for (const nxt of adj[node]) {
        if (nxt in dist) continue;
        dist[nxt] = dist[node] + 1;
        state[nxt] = "queued";
        tree.push(key(node, nxt));
        queue.push(nxt);
        fresh.push(nxt);
      }
      const skipped = adj[node].filter((n) => !fresh.includes(n));
      frames.push({
        title: fresh.length ? `Queue ${fresh.join(", ")}` : "Nothing new",
        kind: "step",
        line: fresh.length ? "push" : "skip",
        text: fresh.length
          ? `${fresh.join(" and ")} ${fresh.length > 1 ? "are" : "is"} seen for the first time, so ${fresh.length > 1 ? "they get" : "it gets"} distance ${dist[node] + 1} and join${fresh.length > 1 ? "" : "s"} the back of the queue.${skipped.length ? ` ${skipped.join(", ")} already ${skipped.length > 1 ? "have" : "has"} a distance, so ${skipped.length > 1 ? "they are" : "it is"} skipped.` : ""}`
          : `Every neighbour of ${node} already has a distance. A node is never queued twice.`,
        visual: visual(adj[node].map((n) => key(node, n))),
        vars: vars([{ name: "node", value: node }]),
        predict:
          !predicted && queue.length >= 2
            ? {
                question: "Which node leaves the queue next?",
                options: [queue[1], queue[0], ...queue.slice(2, 3)],
                answer: 1,
                explain: `The queue is first-in, first-out, so ${queue[0]}, at the front, goes next.`,
              }
            : undefined,
      });
      if (!predicted && queue.length >= 2) predicted = true;
      state[node] = "done";
    }

    const far = Math.max(...Object.values(dist));
    frames.push({
      title: "Every reachable node is done",
      kind: "result",
      line: "done",
      text: `The queue is empty. The badges are the fewest hops from ${g.start}; the farthest node is ${far} hops away. The highlighted edges form a shortest-path tree.`,
      visual: visual(),
      vars: vars(),
      note: "Swap the queue for a stack and you get depth-first search instead.",
    });
    return frames;
  },
  takeaways: [
    "BFS explores in rings: all nodes at distance d before any at distance d + 1.",
    "A FIFO queue plus a visited/distance map is the whole algorithm.",
    "On unweighted graphs, BFS distances are shortest paths.",
  ],
  practice: ["Reshape the Matrix", "Max Consecutive Ones"],
};

export default lesson;
