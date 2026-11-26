import type { GraphNodeState, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { adjacency, type G, gv, list, P } from "./graph-utils";

const lesson: Lesson<G> = {
  slug: "topological-sort",
  chapter: "graphs",
  title: "Topological sort",
  tagline:
    "Order tasks so every prerequisite comes first, by peeling off nodes with no incoming edges.",
  minutes: 6,
  level: "Intermediate",
  complexity: { time: "O(V + E)", space: "O(V)" },
  input: presetInput("Graph", "A directed graph of prerequisites.", [
    { label: "Course plan", value: P.courses },
    { label: "Has a loop", value: P.loopy },
  ]),
  code: {
    python: `
{indeg}indeg = {v: 0 for v in nodes}
{indeg}for a, b in edges: indeg[b] += 1
{init}queue = deque(v for v in nodes if indeg[v] == 0)   # no prerequisites
{loop}while queue:
{take}    u = queue.popleft(); order.append(u)
{dec}    for v in adj[u]:
{dec}        indeg[v] -= 1
{ready}        if indeg[v] == 0: queue.append(v)            # now unlocked
{check}if len(order) < len(nodes): print("cycle: no valid order")`,
    javascript: `
{indeg}const indeg = Object.fromEntries(nodes.map((v) => [v, 0]));
{indeg}for (const [, b] of edges) indeg[b]++;
{init}const queue = nodes.filter((v) => indeg[v] === 0), order = [];
{loop}while (queue.length) {
{take}  const u = queue.shift(); order.push(u);
{dec}  for (const v of adj[u]) {
{ready}    if (--indeg[v] === 0) queue.push(v);
{dec}  }
{loop}}
{check}if (order.length < nodes.length) console.log("cycle: no valid order");`,
    java: `
{indeg}Map<String, Integer> indeg = new HashMap<>();
{indeg}for (String[] e : edges) indeg.merge(e[1], 1, Integer::sum);
{init}Deque<String> queue = new ArrayDeque<>(); for (String v : nodes) if (indeg.getOrDefault(v, 0) == 0) queue.add(v);
{loop}while (!queue.isEmpty()) {
{take}    String u = queue.poll(); order.add(u);
{dec}    for (String v : adj.get(u)) {
{ready}        if (indeg.merge(v, -1, Integer::sum) == 0) queue.add(v);
{dec}    }
{loop}}
{check}if (order.size() < nodes.size()) System.out.println("cycle: no valid order");`,
    cpp: `
{indeg}map<char, int> indeg;
{indeg}for (auto [a, b] : edges) indeg[b]++;
{init}deque<char> q; for (char v : nodes) if (!indeg[v]) q.push_back(v);
{loop}while (!q.empty()) {
{take}    char u = q.front(); q.pop_front(); order.push_back(u);
{dec}    for (char v : adj[u]) {
{ready}        if (--indeg[v] == 0) q.push_back(v);
{dec}    }
{loop}}
{check}if (order.size() < nodes.size()) cout << "cycle: no valid order";`,
  },
  trace: (g) => {
    const r = new Recorder();
    const adj = adjacency(g);
    const indeg: Record<string, number> = Object.fromEntries(
      g.nodes.map((n) => [n.id, 0]),
    );
    g.edges.forEach(([, b]) => indeg[b]++);
    const state: Record<string, GraphNodeState> = {};
    const order: string[] = [];
    const queue = g.nodes.filter((n) => indeg[n.id] === 0).map((n) => n.id);
    queue.forEach((q) => (state[q] = "queued"));
    const view = (active: [string, string][] = []) =>
      gv(g, {
        state: { ...state },
        badges: Object.fromEntries(
          g.nodes
            .filter((n) => !order.includes(n.id))
            .map((n) => [n.id, `${indeg[n.id]}`]),
        ),
        active,
        side: [
          { label: "ready", value: list(queue) },
          { label: "order", value: list(order) },
        ],
      });
    r.push({
      title: "Count prerequisites",
      kind: "idea",
      line: "indeg",
      text: "Each badge is a node's in-degree: how many arrows point into it, i.e. how many prerequisites it still waits for. Nodes with 0 are ready to go.",
      visual: view(),
    });
    r.push({
      title: `Ready: ${list(queue)}`,
      kind: "step",
      line: "init",
      text: queue.length
        ? `${queue.join(" and ")} ${queue.length === 1 ? "has" : "have"} no prerequisites. Put ${queue.length === 1 ? "it" : "them"} in the ready queue.`
        : "No node has in-degree 0. Every node waits on another, so there must be a loop.",
      visual: view(),
      predict: ask(
        "Which nodes can start right away?",
        queue.length ? queue.join(", ") : "None",
        [
          g.nodes[g.nodes.length - 1].id,
          g.nodes.map((n) => n.id).filter((x) => !queue.includes(x))[0] ??
            "None",
          "None",
        ].filter((x) => x !== (queue.length ? queue.join(", ") : "None")),
        "Exactly the nodes whose badge shows 0: nothing points into them.",
      ),
    });
    while (queue.length) {
      const u = queue.shift()!;
      order.push(u);
      state[u] = "done";
      const unlocked: string[] = [];
      adj[u].forEach(({ to }) => {
        indeg[to]--;
        if (indeg[to] === 0) {
          unlocked.push(to);
          queue.push(to);
          state[to] = "queued";
        }
      });
      const predict =
        adj[u].length >= 2
          ? r.maybeAsk(2, () => {
              const after = adj[u]
                .filter(({ to }) => indeg[to] === 0)
                .map((x) => x.to);
              const correct = after.length ? after.join(", ") : "None";
              const opts = [
                adj[u].map((x) => x.to).join(", "),
                "None",
                ...adj[u].map((x) => x.to),
              ].filter((o) => o !== correct);
              return ask(
                `Taking ${u} removes its arrows to ${adj[u].map((x) => x.to).join(", ")}. Which become ready?`,
                correct,
                opts,
                "A node is ready only when every arrow into it is gone (in-degree 0).",
                order.length,
              );
            })
          : undefined;
      if (predict)
        r.push({
          title: `Take ${u}`,
          kind: "step",
          line: "take",
          text: `${u} is next in line. Remove its outgoing arrows.`,
          visual: view(adj[u].map(({ to }) => [u, to] as [string, string])),
          predict,
        });
      r.push({
        title: `${u} done${unlocked.length ? `, unlocks ${unlocked.join(", ")}` : ""}`,
        kind: "step",
        line: unlocked.length ? "ready" : "dec",
        text: `${u} joins the order. Its neighbours lose one prerequisite each${adj[u].length ? ` (${adj[u].map(({ to }) => `${to}: ${indeg[to]}`).join(", ")})` : ""}.${unlocked.length ? ` ${unlocked.join(", ")} reached 0 and ${unlocked.length === 1 ? "is" : "are"} ready.` : ""}`,
        visual: view(),
      });
    }
    const ok = order.length === g.nodes.length;
    r.push({
      title: ok ? `Order: ${order.join(" → ")}` : "Stuck: a cycle",
      kind: "result",
      line: "check",
      text: ok
        ? "Every arrow points forward in this order, so every prerequisite is met in time."
        : `Only ${order.length} of ${g.nodes.length} nodes came out. The rest keep waiting on each other forever, which is the signature of a cycle.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "In-degree = number of unmet prerequisites.",
    "Repeatedly take a node with in-degree 0 (Kahn's algorithm).",
    "If some nodes never reach 0, the graph has a cycle.",
  ],
  practice: ["Course Schedule II"],
};
export default lesson;
