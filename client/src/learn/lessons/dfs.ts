import type { GraphNodeState, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { adjacency, type G, gv, list, P } from "./graph-utils";

const lesson: Lesson<G> = {
  slug: "dfs",
  chapter: "graphs",
  title: "Depth-first search",
  tagline: "Go as deep as you can, then back up and try the next branch.",
  minutes: 6,
  level: "Intermediate",
  complexity: { time: "O(V + E)", space: "O(V)" },
  input: presetInput("Graph", "Explore from A.", [
    { label: "Village", value: P.village },
    { label: "Courses (directed)", value: P.courses },
  ]),
  code: {
    python: `
{def}def dfs(node, seen, order):
{visit}    seen.add(node); order.append(node)
{loop}    for nxt in adj[node]:
{skip}        if nxt in seen: continue
{dive}        dfs(nxt, seen, order)          # go deeper first
{back}    # all neighbours done: return to the caller (backtrack)`,
    javascript: `
{def}function dfs(node, seen, order) {
{visit}  seen.add(node); order.push(node);
{loop}  for (const nxt of adj[node]) {
{skip}    if (seen.has(nxt)) continue;
{dive}    dfs(nxt, seen, order);
{loop}  }
{back}  // all neighbours done: backtrack
{def}}`,
    java: `
{def}void dfs(String node, Set<String> seen, List<String> order) {
{visit}    seen.add(node); order.add(node);
{loop}    for (String nxt : adj.get(node)) {
{skip}        if (seen.contains(nxt)) continue;
{dive}        dfs(nxt, seen, order);
{loop}    }
{back}    // all neighbours done: backtrack
{def}}`,
    cpp: `
{def}void dfs(char node, set<char>& seen, vector<char>& order) {
{visit}    seen.insert(node); order.push_back(node);
{loop}    for (char nxt : adj[node]) {
{skip}        if (seen.count(nxt)) continue;
{dive}        dfs(nxt, seen, order);
{loop}    }
{back}    // all neighbours done: backtrack
{def}}`,
  },
  trace: (g) => {
    const r = new Recorder();
    const adj = adjacency(g);
    const state: Record<string, GraphNodeState> = {};
    const order: string[] = [];
    const stack: string[] = [];
    const tree: [string, string][] = [];
    const badges: Record<string, string> = {};
    const view = (active: [string, string][] = []) =>
      gv(g, {
        state: { ...state },
        badges,
        tree: [...tree],
        active,
        side: [
          { label: "call stack", value: list(stack) },
          { label: "order", value: list(order) },
        ],
      });
    r.push({
      title: "Dive first",
      kind: "idea",
      line: "def",
      text: "DFS follows one path as far as it goes before trying alternatives. The call stack (or an explicit stack) remembers where to come back to. Badges show the visit order.",
      visual: view(),
    });
    let asked = false;
    const go = (u: string, from?: string) => {
      state[u] = "current";
      stack.push(u);
      order.push(u);
      badges[u] = `${order.length}`;
      if (from) tree.push([from, u]);
      r.push({
        title: `Visit ${u}`,
        kind: "step",
        line: "visit",
        text: `${u} is #${order.length}. Its neighbours: ${adj[u].map((x) => x.to).join(", ") || "none"}.`,
        visual: view(),
      });
      for (const { to } of adj[u]) {
        if (state[to]) {
          if (to === from) continue;
          r.push({
            title: `${to} already seen`,
            kind: "step",
            line: "skip",
            text: `${u} → ${to}: already visited, skip it.`,
            visual: view([[u, to]]),
          });
          continue;
        }
        const predict =
          !asked && order.length >= 2
            ? ((asked = true),
              ask(
                `From ${u}, which node does DFS visit next?`,
                to,
                [
                  ...new Set([
                    ...g.nodes
                      .map((n) => n.id)
                      .filter((x) => !state[x] && x !== to),
                  ]),
                ]
                  .slice(0, 2)
                  .concat(from ? [from] : []),
                `DFS takes the first unvisited neighbour of the current node (${to}) and goes deeper right away, instead of finishing ${u}'s other neighbours first.`,
                order.length,
              ))
            : undefined;
        state[u] = "queued";
        r.push({
          title: `Go deeper: ${u} → ${to}`,
          kind: "step",
          line: "dive",
          text: `${to} is new. Pause ${u} and dive into ${to}.`,
          visual: view([[u, to]]),
          predict,
        });
        go(to, u);
        state[u] = "current";
        r.push({
          title: `Back at ${u}`,
          kind: "step",
          line: "loop",
          text: `Returned from ${to}. Continue with ${u}'s remaining neighbours.`,
          visual: view(),
        });
      }
      state[u] = "done";
      stack.pop();
      r.push({
        title: `${u} finished`,
        kind: "step",
        line: "back",
        text: `${u} has no unvisited neighbours left. Pop it and backtrack${stack.length ? ` to ${stack[stack.length - 1]}` : ""}.`,
        visual: view(),
      });
    };
    go("A");
    const unreached = g.nodes.filter((n) => !state[n.id]).map((n) => n.id);
    r.push({
      title: `Order: ${order.join(" → ")}`,
      kind: "result",
      line: "def",
      text: `The highlighted edges form the DFS tree.${unreached.length ? ` ${unreached.join(", ")} cannot be reached from A${g.directed ? " by following arrows" : ""}.` : ""} Every node and edge was handled once: O(V + E).`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "DFS goes deep before wide, using a stack (often the call stack).",
    "Mark nodes visited so cycles do not loop forever.",
    "Useful for paths, cycles, components and topological order.",
  ],
  practice: ["Number of Islands", "Clone Graph"],
};
export default lesson;
