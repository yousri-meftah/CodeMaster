import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { adjacency, type G, gv, P } from "./graph-utils";

const lesson: Lesson<G> = {
  slug: "connected-components",
  chapter: "graphs",
  title: "Connected components",
  tagline: "Flood-fill from every unvisited node; each flood is one island.",
  minutes: 5,
  level: "Intermediate",
  complexity: { time: "O(V + E)", space: "O(V)" },
  input: presetInput("Graph", "Pick a graph.", [
    { label: "Islands", value: P.islands },
    { label: "Village (one piece)", value: P.village },
  ]),
  code: {
    python: `
{def}def count_components(nodes):
{init}    seen, count = set(), 0
{loop}    for v in nodes:
{skip}        if v in seen: continue
{new}        count += 1                     # v starts a new component
{fill}        flood(v, seen)                 # DFS/BFS marks the whole piece
{done}    return count`,
    javascript: `
{def}function countComponents(nodes) {
{init}  const seen = new Set(); let count = 0;
{loop}  for (const v of nodes) {
{skip}    if (seen.has(v)) continue;
{new}    count++;
{fill}    flood(v, seen);
{loop}  }
{done}  return count;
{def}}`,
    java: `
{def}int countComponents(List<String> nodes) {
{init}    Set<String> seen = new HashSet<>(); int count = 0;
{loop}    for (String v : nodes) {
{skip}        if (seen.contains(v)) continue;
{new}        count++;
{fill}        flood(v, seen);
{loop}    }
{done}    return count;
{def}}`,
    cpp: `
{def}int countComponents(const vector<char>& nodes) {
{init}    set<char> seen; int count = 0;
{loop}    for (char v : nodes) {
{skip}        if (seen.count(v)) continue;
{new}        count++;
{fill}        flood(v, seen);
{loop}    }
{done}    return count;
{def}}`,
  },
  trace: (g) => {
    const r = new Recorder();
    const adj = adjacency(g);
    const groups: Record<string, number> = {};
    let count = 0;
    const view = (current?: string) =>
      gv(g, {
        groups: { ...groups },
        state: current ? { [current]: "current" } : {},
        side: [{ label: "components", value: `${count}` }],
      });
    r.push({
      title: "How many pieces?",
      kind: "idea",
      line: "init",
      text: "Walk through the nodes in order. Whenever you meet one that is not coloured yet, it starts a new component: flood-fill everything reachable from it with a new colour.",
      visual: view(),
    });
    const truth = (() => {
      const seen = new Set<string>();
      let c = 0;
      for (const n of g.nodes) {
        if (seen.has(n.id)) continue;
        c++;
        const st = [n.id];
        while (st.length) {
          const u = st.pop()!;
          if (seen.has(u)) continue;
          seen.add(u);
          adj[u].forEach((x) => st.push(x.to));
        }
      }
      return c;
    })();
    g.nodes.forEach((n, k) => {
      if (groups[n.id] !== undefined) {
        r.push({
          title: `${n.id}: already coloured`,
          kind: "step",
          line: "skip",
          text: `${n.id} was reached by an earlier flood. Skip.`,
          visual: view(n.id),
        });
        return;
      }
      count++;
      const st = [n.id];
      const filled: string[] = [];
      while (st.length) {
        const u = st.pop()!;
        if (groups[u] !== undefined) continue;
        groups[u] = count - 1;
        filled.push(u);
        adj[u].forEach((x) => st.push(x.to));
      }
      r.push({
        title: `Component ${count}: ${filled.sort().join(", ")}`,
        kind: "step",
        line: "fill",
        text: `${n.id} is uncoloured, so it starts component ${count}. The flood reaches ${filled.length === 1 ? "nothing else" : filled.filter((x) => x !== n.id).join(", ")}.`,
        visual: view(n.id),
        predict:
          k === 0
            ? r.maybeAsk(1, () =>
                ask(
                  "Before we finish: how many components does this graph have?",
                  `${truth}`,
                  [
                    `${truth + 1}`,
                    `${Math.max(truth - 1, 1) === truth ? truth + 2 : truth - 1}`,
                    `${g.nodes.length}`,
                  ],
                  `Count the separate pieces: there are ${truth}. The loop will discover them one flood at a time.`,
                ),
              )
            : undefined,
      });
    });
    r.push({
      title: `${count} component${count === 1 ? "" : "s"}`,
      kind: "result",
      line: "done",
      text: `Each colour is one connected piece. Every node and edge was touched once, so this is O(V + E).`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "Start a flood at every node that is not visited yet.",
    "Each flood marks exactly one component.",
    "Same idea counts islands in a grid.",
  ],
  practice: ["Number of Islands", "Number of Provinces"],
};
export default lesson;
