import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { type G, gv } from "./graph-utils";

const people: G = {
  nodes: [
    { id: "A", x: 10, y: 16 },
    { id: "B", x: 30, y: 16 },
    { id: "C", x: 50, y: 16 },
    { id: "D", x: 70, y: 16 },
    { id: "E", x: 90, y: 16 },
    { id: "F", x: 20, y: 48 },
    { id: "G", x: 50, y: 48 },
    { id: "H", x: 80, y: 48 },
  ],
  edges: [],
};
type In = { g: G; ops: [string, string][] };

const lesson: Lesson<In> = {
  slug: "union-find",
  chapter: "graphs",
  title: "Union-Find",
  tagline:
    "Track groups that merge over time; ask 'same group?' in almost O(1).",
  minutes: 7,
  level: "Advanced",
  complexity: {
    time: "≈ O(1) per operation",
    space: "O(n)",
    note: "With union by size and path compression: inverse Ackermann time.",
  },
  input: presetInput("Friendships", "Pairs that become friends, in order.", [
    {
      label: "Friend groups",
      value: {
        g: people,
        ops: [
          ["A", "B"],
          ["C", "D"],
          ["B", "D"],
          ["F", "G"],
          ["A", "C"],
          ["E", "H"],
          ["G", "D"],
        ],
      },
    },
    {
      label: "One big chain",
      value: {
        g: people,
        ops: [
          ["A", "B"],
          ["B", "C"],
          ["C", "D"],
          ["D", "E"],
          ["E", "A"],
        ],
      },
    },
  ]),
  code: {
    python: `
{init}parent = {v: v for v in nodes}; size = {v: 1 for v in nodes}
{find}def find(x):
{find}    while parent[x] != x:
{compress}        parent[x] = parent[parent[x]]    # path compression
{find}        x = parent[x]
{find}    return x
{union}def union(a, b):
{union}    ra, rb = find(a), find(b)
{same}    if ra == rb: return False            # already together
{size}    if size[ra] < size[rb]: ra, rb = rb, ra
{link}    parent[rb] = ra; size[ra] += size[rb]  # small under big
{link}    return True`,
    javascript: `
{init}const parent = {}, size = {}; for (const v of nodes) { parent[v] = v; size[v] = 1; }
{find}function find(x) {
{find}  while (parent[x] !== x) {
{compress}    parent[x] = parent[parent[x]];
{find}    x = parent[x];
{find}  }
{find}  return x;
{find}}
{union}function union(a, b) {
{union}  let ra = find(a), rb = find(b);
{same}  if (ra === rb) return false;
{size}  if (size[ra] < size[rb]) [ra, rb] = [rb, ra];
{link}  parent[rb] = ra; size[ra] += size[rb]; return true;
{union}}`,
    java: `
{init}int[] parent = new int[n], size = new int[n]; for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
{find}int find(int x) {
{find}    while (parent[x] != x) {
{compress}        parent[x] = parent[parent[x]];
{find}        x = parent[x];
{find}    }
{find}    return x;
{find}}
{union}boolean union(int a, int b) {
{union}    int ra = find(a), rb = find(b);
{same}    if (ra == rb) return false;
{size}    if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
{link}    parent[rb] = ra; size[ra] += size[rb]; return true;
{union}}`,
    cpp: `
{init}vector<int> parent(n), sz(n, 1); iota(parent.begin(), parent.end(), 0);
{find}int find(int x) {
{find}    while (parent[x] != x) {
{compress}        parent[x] = parent[parent[x]];
{find}        x = parent[x];
{find}    }
{find}    return x;
{find}}
{union}bool unite(int a, int b) {
{union}    int ra = find(a), rb = find(b);
{same}    if (ra == rb) return false;
{size}    if (sz[ra] < sz[rb]) swap(ra, rb);
{link}    parent[rb] = ra; sz[ra] += sz[rb]; return true;
{union}}`,
  },
  trace: ({ g, ops }) => {
    const r = new Recorder();
    const parent: Record<string, string> = Object.fromEntries(
      g.nodes.map((n) => [n.id, n.id]),
    );
    const size: Record<string, number> = Object.fromEntries(
      g.nodes.map((n) => [n.id, 1]),
    );
    const find = (x: string): string => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    };
    const rootsOf = () =>
      Object.fromEntries(
        g.nodes.map((n) => [
          n.id,
          (() => {
            let x = n.id;
            while (parent[x] !== x) x = parent[x];
            return x;
          })(),
        ]),
      );
    const view = (active: [string, string][] = [], hl: string[] = []) => {
      const roots = rootsOf();
      const order = [...new Set(g.nodes.map((n) => roots[n.id]))];
      const multi = order.filter(
        (rt) => g.nodes.filter((n) => roots[n.id] === rt).length > 1,
      );
      const groups = Object.fromEntries(
        g.nodes
          .filter((n) => multi.includes(roots[n.id]))
          .map((n) => [n.id, multi.indexOf(roots[n.id])]),
      );
      const vg: G = {
        ...g,
        edges: g.nodes
          .filter((n) => parent[n.id] !== n.id)
          .map((n) => [n.id, parent[n.id]] as [string, string]),
        directed: true,
      };
      return gv(vg, {
        groups,
        state: Object.fromEntries(hl.map((h) => [h, "current" as const])),
        tree: vg.edges,
        active,
        side: [{ label: "groups", value: `${order.length}` }],
      });
    };
    r.push({
      title: "Everyone alone",
      kind: "idea",
      line: "init",
      text: "Each person starts as their own group and their own root. An arrow means 'my parent is'. Groups of two or more share a colour. A group is named by its root: the node whose parent is itself.",
      visual: view(),
    });
    ops.forEach(([a, b], k) => {
      const ra0 = (() => {
        let x = a;
        while (parent[x] !== x) x = parent[x];
        return x;
      })();
      const rb0 = (() => {
        let x = b;
        while (parent[x] !== x) x = parent[x];
        return x;
      })();
      const same = ra0 === rb0;
      const predict =
        k >= 2
          ? r.maybeAsk(1, () =>
              ask(
                `union(${a}, ${b}): roots are ${ra0} and ${rb0}. What happens?`,
                same
                  ? "Nothing, same group"
                  : "The smaller group's root points to the bigger one's",
                [
                  same
                    ? "The smaller group's root points to the bigger one's"
                    : "Nothing, same group",
                  `${a} points directly to ${b}`,
                ],
                same
                  ? `Both have root ${ra0}.`
                  : `Union by size: ${size[ra0] >= size[rb0] ? rb0 : ra0} (group of ${Math.min(size[ra0], size[rb0])}) goes under ${size[ra0] >= size[rb0] ? ra0 : rb0} (group of ${Math.max(size[ra0], size[rb0])}).`,
                k,
              ),
            )
          : undefined;
      r.push({
        title: `union(${a}, ${b})`,
        kind: "step",
        line: "union",
        text: `find(${a}) = ${ra0}, find(${b}) = ${rb0}.`,
        visual: view([], [a, b]),
        predict,
      });
      let ra = find(a);
      let rb = find(b);
      if (ra === rb) {
        r.push({
          title: "Already together",
          kind: "step",
          line: "same",
          text: `Same root ${ra}: ${a} and ${b} are already in one group. Nothing to do. (In Kruskal's algorithm this would be an edge that makes a cycle.)`,
          visual: view([], [a, b]),
        });
        return;
      }
      if (size[ra] < size[rb]) [ra, rb] = [rb, ra];
      parent[rb] = ra;
      size[ra] += size[rb];
      r.push({
        title: `${rb} joins ${ra}`,
        kind: "step",
        line: "link",
        text: `Point root ${rb} at root ${ra}${size[ra] - size[rb] !== size[rb] ? " (the smaller group goes under the bigger one, which keeps trees shallow)" : ""}. Group size is now ${size[ra]}.`,
        visual: view([[rb, ra]]),
      });
    });
    const roots = rootsOf();
    const groups = [...new Set(Object.values(roots))].map((rt) =>
      g.nodes
        .filter((n) => roots[n.id] === rt)
        .map((n) => n.id)
        .join(""),
    );
    r.push({
      title: `${groups.length} groups`,
      kind: "result",
      line: "find",
      text: `Groups: ${groups.join(", ")}. Asking "are X and Y friends?" is just find(X) == find(Y), and path compression keeps those walks almost free.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "find follows parents to the root; the root names the group.",
    "union links one root under the other (small under big).",
    "Path compression flattens trees as you search.",
  ],
  practice: ["Number of Provinces", "Redundant Connection"],
};
export default lesson;
