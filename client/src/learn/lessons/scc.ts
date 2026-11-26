import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { adjacency, type G, gv, list } from "./graph-utils";

const city: G = {
  directed: true,
  nodes: [
    { id: "A", x: 10, y: 16 },
    { id: "B", x: 30, y: 46 },
    { id: "C", x: 10, y: 52 },
    { id: "D", x: 52, y: 22 },
    { id: "E", x: 72, y: 50 },
    { id: "F", x: 90, y: 20 },
    { id: "G", x: 46, y: 58 },
  ],
  edges: [
    ["A", "B"],
    ["B", "C"],
    ["C", "A"],
    ["B", "D"],
    ["D", "E"],
    ["E", "F"],
    ["F", "D"],
    ["E", "G"],
  ],
};

const lesson: Lesson<G> = {
  slug: "scc",
  chapter: "graphs",
  title: "Strongly connected components",
  tagline:
    "Groups where every node can reach every other, found with two DFS passes.",
  minutes: 8,
  level: "Advanced",
  complexity: {
    time: "O(V + E)",
    space: "O(V + E)",
    note: "Kosaraju's algorithm.",
  },
  input: presetInput("Graph", "One-way streets in a city.", [
    { label: "One-way streets", value: city },
  ]),
  code: {
    python: `
{pass1}order, seen = [], set()
{pass1}def dfs1(u):                       # record finish order
{pass1}    seen.add(u)
{pass1}    for v in adj[u]:
{pass1}        if v not in seen: dfs1(v)
{finish}    order.append(u)
{rev}radj = reverse_all_edges(adj)
{pass2}for u in reversed(order):           # latest finisher first
{pass2}    if u not in assigned:
{grab}        dfs2(u, radj, comp=u)       # everything reached = one SCC`,
    javascript: `
{pass1}const order = [], seen = new Set();
{pass1}function dfs1(u) {
{pass1}  seen.add(u);
{pass1}  for (const v of adj[u]) if (!seen.has(v)) dfs1(v);
{finish}  order.push(u);
{pass1}}
{rev}const radj = reverseAllEdges(adj);
{pass2}for (const u of order.reverse())
{grab}  if (!assigned.has(u)) dfs2(u, radj, u);`,
    java: `
{pass1}List<String> order = new ArrayList<>(); Set<String> seen = new HashSet<>();
{pass1}void dfs1(String u) {
{pass1}    seen.add(u);
{pass1}    for (String v : adj.get(u)) if (!seen.contains(v)) dfs1(v);
{finish}    order.add(u);
{pass1}}
{rev}Map<String, List<String>> radj = reverseAllEdges(adj);
{pass2}for (int i = order.size() - 1; i >= 0; i--)
{grab}    if (!assigned.contains(order.get(i))) dfs2(order.get(i), radj, order.get(i));`,
    cpp: `
{pass1}vector<char> order; set<char> seen;
{pass1}void dfs1(char u) {
{pass1}    seen.insert(u);
{pass1}    for (char v : adj[u]) if (!seen.count(v)) dfs1(v);
{finish}    order.push_back(u);
{pass1}}
{rev}auto radj = reverseAllEdges(adj);
{pass2}for (auto it = order.rbegin(); it != order.rend(); ++it)
{grab}    if (!assigned.count(*it)) dfs2(*it, radj, *it);`,
  },
  trace: (g) => {
    const r = new Recorder();
    const adj = adjacency(g);
    const seen = new Set<string>();
    const order: string[] = [];
    r.push({
      title: "Mutual reachability",
      kind: "idea",
      line: "pass1",
      text: "A strongly connected component is a group where you can drive from any node to any other and back. Kosaraju finds them with two DFS passes and one trick: reversing every edge.",
      visual: gv(g),
    });
    const dfs1 = (u: string) => {
      seen.add(u);
      for (const { to } of adj[u]) if (!seen.has(to)) dfs1(to);
      order.push(u);
      r.push({
        title: `${u} finishes (#${order.length})`,
        kind: "step",
        line: "finish",
        text: `All of ${u}'s outgoing streets are explored. Record it in the finish order.`,
        visual: gv(g, {
          state: Object.fromEntries(
            [...seen].map((s) => [s, order.includes(s) ? "done" : "queued"]),
          ),
          badges: Object.fromEntries(order.map((o, i) => [o, `${i + 1}`])),
          side: [{ label: "finish order", value: list(order) }],
        }),
      });
    };
    for (const n of g.nodes) if (!seen.has(n.id)) dfs1(n.id);
    const rg: G = {
      ...g,
      edges: g.edges.map(([a, b]) => [b, a] as [string, string]),
    };
    const radj = adjacency(rg);
    r.push({
      title: "Reverse every edge",
      kind: "step",
      line: "rev",
      text: "Flip all arrows. Within an SCC, reversing changes nothing about who can reach whom. Between SCCs, it blocks the escape routes we would otherwise leak through.",
      visual: gv(rg, {
        badges: Object.fromEntries(order.map((o, i) => [o, `${i + 1}`])),
        side: [{ label: "finish order", value: list(order) }],
      }),
    });
    const groups: Record<string, number> = {};
    let c = 0;
    const comps: string[][] = [];
    const sorted = [...order].reverse();
    sorted.forEach((u, k) => {
      if (groups[u] !== undefined) return;
      const comp: string[] = [];
      const st = [u];
      while (st.length) {
        const x = st.pop()!;
        if (groups[x] !== undefined) continue;
        groups[x] = c;
        comp.push(x);
        radj[x].forEach(({ to }) => groups[to] === undefined && st.push(to));
      }
      comps.push(comp.sort());
      const predict =
        k === 0
          ? r.maybeAsk(1, () =>
              ask(
                `On the reversed graph, DFS from ${u} (the last to finish). Which nodes does it reach?`,
                comp.join(", "),
                [
                  g.nodes
                    .map((n) => n.id)
                    .filter((x) => x !== u)
                    .slice(0, comp.length - 1)
                    .concat(u)
                    .sort()
                    .join(", "),
                  sorted
                    .slice(0, comp.length + 2)
                    .sort()
                    .join(", "),
                ],
                `Exactly its component: ${comp.join(", ")}. The reversed edges stop it from leaking into other groups.`,
              ),
            )
          : undefined;
      if (predict)
        r.push({
          title: `Start from ${u}`,
          kind: "step",
          line: "pass2",
          text: `${u} finished last in pass 1, so start the second pass there.`,
          visual: gv(rg, {
            groups: Object.fromEntries(
              Object.entries(groups).filter(([x]) => !comp.includes(x)),
            ),
            state: { [u]: "current" },
          }),
          predict,
        });
      r.push({
        title: `SCC ${c + 1}: ${comp.join(", ")}`,
        kind: "step",
        line: "grab",
        text: `DFS on the reversed graph from ${u} reaches ${comp.join(", ")} and nothing already assigned. That is one strongly connected component.`,
        visual: gv(rg, { groups: { ...groups } }),
      });
      c++;
    });
    r.push({
      title: `${comps.length} components`,
      kind: "result",
      line: "grab",
      text: `${comps.map((x) => `{${x.join(", ")}}`).join(", ")}. Inside each colour, every node reaches every other. Two DFS passes: O(V + E).`,
      visual: gv(g, { groups }),
    });
    return r.frames;
  },
  takeaways: [
    "SCC: every node reaches every other node in the group.",
    "Pass 1: DFS and record finish order.",
    "Pass 2: on the reversed graph, DFS in reverse finish order; each search is one SCC.",
  ],
  practice: ["Critical Connections in a Network"],
};
export default lesson;
