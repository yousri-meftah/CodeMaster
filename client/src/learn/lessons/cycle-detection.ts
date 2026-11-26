import type { GraphNodeState, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { adjacency, type G, gv, list, P } from "./graph-utils";

const lesson: Lesson<G> = {
  slug: "cycle-detection",
  chapter: "graphs",
  title: "Cycle detection",
  tagline:
    "In a directed graph, an edge back to a node still on the path means a loop.",
  minutes: 6,
  level: "Intermediate",
  complexity: { time: "O(V + E)", space: "O(V)" },
  input: presetInput("Graph", "Pick a directed graph.", [
    { label: "Has a loop", value: P.loopy },
    { label: "Course plan (no loop)", value: P.courses },
  ]),
  code: {
    python: `
{init}WHITE, GRAY, BLACK = 0, 1, 2          # unseen, on the path, finished
{def}def has_cycle(u):
{gray}    color[u] = GRAY
{loop}    for v in adj[u]:
{back}        if color[v] == GRAY: return True       # back edge: loop!
{dive}        if color[v] == WHITE and has_cycle(v): return True
{black}    color[u] = BLACK
{none}    return False`,
    javascript: `
{init}const WHITE = 0, GRAY = 1, BLACK = 2;
{def}function hasCycle(u) {
{gray}  color[u] = GRAY;
{loop}  for (const v of adj[u]) {
{back}    if (color[v] === GRAY) return true;
{dive}    if (color[v] === WHITE && hasCycle(v)) return true;
{loop}  }
{black}  color[u] = BLACK;
{none}  return false;
{def}}`,
    java: `
{init}final int WHITE = 0, GRAY = 1, BLACK = 2;
{def}boolean hasCycle(String u) {
{gray}    color.put(u, GRAY);
{loop}    for (String v : adj.get(u)) {
{back}        if (color.get(v) == GRAY) return true;
{dive}        if (color.get(v) == WHITE && hasCycle(v)) return true;
{loop}    }
{black}    color.put(u, BLACK);
{none}    return false;
{def}}`,
    cpp: `
{init}enum { WHITE, GRAY, BLACK };
{def}bool hasCycle(char u) {
{gray}    color[u] = GRAY;
{loop}    for (char v : adj[u]) {
{back}        if (color[v] == GRAY) return true;
{dive}        if (color[v] == WHITE && hasCycle(v)) return true;
{loop}    }
{black}    color[u] = BLACK;
{none}    return false;
{def}}`,
  },
  trace: (g) => {
    const r = new Recorder();
    const adj = adjacency(g);
    const state: Record<string, GraphNodeState> = {};
    const path: string[] = [];
    const tree: [string, string][] = [];
    const view = (active: [string, string][] = []) =>
      gv(g, {
        state: { ...state },
        tree: [...tree],
        active,
        side: [{ label: "current path", value: list(path) }],
      });
    r.push({
      title: "Three colours",
      kind: "idea",
      line: "init",
      text: "Run DFS and colour nodes: unseen, on the current path (amber), or finished (green). Reaching a node that is still on the path means we walked in a circle.",
      visual: view(),
    });
    let found: [string, string] | null = null;
    let asked = false;
    const go = (u: string): boolean => {
      state[u] = "queued";
      path.push(u);
      r.push({
        title: `Enter ${u}`,
        kind: "step",
        line: "gray",
        text: `${u} is now on the path.`,
        visual: view(),
      });
      for (const { to: v } of adj[u]) {
        if (state[v] === "queued") {
          found = [u, v];
          r.push({
            title: `${u} → ${v}`,
            kind: "step",
            line: "loop",
            text: `Follow ${u} → ${v}. ${v} is coloured amber.`,
            visual: view([[u, v]]),
            predict: r.maybeAsk(1, () =>
              ask(
                `${v} is still on the current path (${path.join(" → ")}). What does that mean?`,
                "There is a cycle",
                ["Nothing, skip it", "The graph is disconnected"],
                `${v} is an ancestor of ${u} in this DFS, so ${path.slice(path.indexOf(v)).join(" → ")} → ${v} is a loop.`,
              ),
            ),
          });
          r.push({
            title: "Cycle found",
            kind: "step",
            line: "back",
            text: `Back edge ${u} → ${v}: the loop is ${path.slice(path.indexOf(v)).join(" → ")} → ${v}.`,
            visual: view([
              [u, v],
              ...path
                .slice(path.indexOf(v))
                .map((x, i, arr) => [x, arr[i + 1] ?? v] as [string, string]),
            ]),
          });
          return true;
        }
        if (state[v] === "done") {
          const predict = !asked
            ? ((asked = true),
              r.maybeAsk(1, () =>
                ask(
                  `${v} is already finished (green). Does ${u} → ${v} make a cycle?`,
                  "No",
                  ["Yes"],
                  `${v} is finished, so it cannot lead back to the current path. It is just another route to a node we have fully explored.`,
                ),
              ))
            : undefined;
          r.push({
            title: `${u} → ${v}: finished`,
            kind: "step",
            line: "dive",
            text: `${v} is finished already. No loop through here.`,
            visual: view([[u, v]]),
            predict,
          });
          continue;
        }
        tree.push([u, v]);
        if (go(v)) return true;
      }
      state[u] = "done";
      path.pop();
      r.push({
        title: `${u} finished`,
        kind: "step",
        line: "black",
        text: `All of ${u}'s edges are explored without a loop. Colour it finished and take it off the path.`,
        visual: view(),
      });
      return false;
    };
    for (const n of g.nodes) {
      if (state[n.id]) continue;
      if (go(n.id)) break;
    }
    const f = found as [string, string] | null;
    r.push(
      f
        ? {
            title: "Graph has a cycle",
            kind: "result",
            line: "back",
            text: `Because of ${f[0]} → ${f[1]}, there is no valid order for these tasks. In a course plan, that would mean a course is its own prerequisite.`,
            visual: view([f]),
          }
        : {
            title: "No cycle",
            kind: "result",
            line: "none",
            text: "Every node finished without meeting an amber node. The graph is a DAG, so it can be put in a valid order (see topological sort).",
            visual: view(),
          },
    );
    return r.frames;
  },
  takeaways: [
    "Amber = on the current DFS path, green = finished.",
    "An edge to an amber node is a back edge: a cycle.",
    "Edges to green nodes are safe.",
  ],
  practice: ["Course Schedule"],
};
export default lesson;
