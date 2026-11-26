import type { GridVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

type In = { ids: string[]; edges: [string, string, number][] };

const lesson: Lesson<In> = {
  slug: "floyd-warshall",
  chapter: "graphs",
  title: "Floyd-Warshall",
  tagline: "All-pairs shortest paths: let each node in turn act as a stopover.",
  minutes: 7,
  level: "Advanced",
  complexity: { time: "O(V³)", space: "O(V²)" },
  input: presetInput("Graph", "A small directed, weighted graph.", [
    {
      label: "Four towns",
      value: {
        ids: ["A", "B", "C", "D"],
        edges: [
          ["A", "B", 3],
          ["B", "C", 2],
          ["A", "D", 7],
          ["C", "D", 1],
          ["D", "A", 2],
          ["B", "A", 8],
        ],
      },
    },
    {
      label: "Chain with shortcut",
      value: {
        ids: ["A", "B", "C", "D"],
        edges: [
          ["A", "B", 1],
          ["B", "C", 1],
          ["C", "D", 1],
          ["A", "D", 5],
          ["D", "B", 4],
        ],
      },
    },
  ]),
  code: {
    python: `
{init}d = [[0 if i == j else inf for j in range(n)] for i in range(n)]
{init}for a, b, w in edges: d[a][b] = w
{k}for k in range(n):                   # allow k as a stopover
{ij}    for i in range(n):
{ij}        for j in range(n):
{relax}            if d[i][k] + d[k][j] < d[i][j]:
{relax}                d[i][j] = d[i][k] + d[k][j]
{done}return d`,
    javascript: `
{init}const d = ids.map((_, i) => ids.map((_, j) => (i === j ? 0 : Infinity)));
{init}for (const [a, b, w] of edges) d[a][b] = w;
{k}for (let k = 0; k < n; k++)
{ij}  for (let i = 0; i < n; i++)
{ij}    for (let j = 0; j < n; j++)
{relax}      if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
{done}return d;`,
    java: `
{init}long[][] d = new long[n][n]; for (long[] row : d) Arrays.fill(row, INF); for (int i = 0; i < n; i++) d[i][i] = 0;
{init}for (int[] e : edges) d[e[0]][e[1]] = e[2];
{k}for (int k = 0; k < n; k++)
{ij}    for (int i = 0; i < n; i++)
{ij}        for (int j = 0; j < n; j++)
{relax}            if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
{done}return d;`,
    cpp: `
{init}vector<vector<long long>> d(n, vector<long long>(n, INF)); for (int i = 0; i < n; i++) d[i][i] = 0;
{init}for (auto [a, b, w] : edges) d[a][b] = w;
{k}for (int k = 0; k < n; k++)
{ij}    for (int i = 0; i < n; i++)
{ij}        for (int j = 0; j < n; j++)
{relax}            if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
{done}return d;`,
  },
  trace: ({ ids, edges }) => {
    const r = new Recorder();
    const n = ids.length;
    const d = ids.map((_, i) => ids.map((_, j) => (i === j ? 0 : Infinity)));
    edges.forEach(([a, b, w]) => (d[ids.indexOf(a)][ids.indexOf(b)] = w));
    const fmt = (x: number) => (x === Infinity ? "∞" : x);
    const view = (
      marks: GridVisual["marks"] = {},
      title = "distance from row to column",
    ): GridVisual => ({
      kind: "grid",
      cells: d.map((row) => row.map(fmt)),
      rowLabels: ids,
      colLabels: ids,
      marks,
      title,
    });
    r.push({
      title: "Direct roads only",
      kind: "idea",
      line: "init",
      text: `Cell (row, column) is the best known distance. At first only direct edges are known: ${edges.map(([a, b, w]) => `${a}→${b}=${w}`).join(", ")}. Everything else is ∞.`,
      visual: view(),
    });
    let asked = false;
    for (let k = 0; k < n; k++) {
      const marks: GridVisual["marks"] = {};
      for (let i = 0; i < n; i++) {
        marks[`${i},${k}`] = "compare";
        marks[`${k},${i}`] = "compare";
      }
      const updates: string[] = [];
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          if (i === k || j === k || i === j) continue;
          const via = d[i][k] + d[k][j];
          if (via < d[i][j]) {
            if (!asked && d[i][j] !== Infinity) {
              asked = true;
              r.push({
                title: `Can ${ids[k]} help ${ids[i]}→${ids[j]}?`,
                kind: "step",
                line: "relax",
                text: `Compare the direct value with going through ${ids[k]}.`,
                visual: view(
                  { ...marks, [`${i},${j}`]: "active" },
                  `stopover ${ids[k]}`,
                ),
                predict: ask(
                  `${ids[i]}→${ids[j]} is ${d[i][j]}. ${ids[i]}→${ids[k]} is ${d[i][k]} and ${ids[k]}→${ids[j]} is ${d[k][j]}. What is the new ${ids[i]}→${ids[j]}?`,
                  `${via}`,
                  [`${d[i][j]}`, `${d[i][k]}`],
                  `${d[i][k]} + ${d[k][j]} = ${via}, which beats ${d[i][j]}.`,
                ),
              });
            }
            updates.push(`${ids[i]}→${ids[j]}: ${fmt(d[i][j])}→${via}`);
            d[i][j] = via;
            marks[`${i},${j}`] = "found";
          }
        }
      r.push({
        title: `Stopover ${ids[k]}: ${updates.length} update${updates.length === 1 ? "" : "s"}`,
        kind: "step",
        line: updates.length ? "relax" : "k",
        text: `Row and column ${ids[k]} (amber) are combined: d[i][${ids[k]}] + d[${ids[k]}][j].${updates.length ? ` Improved ${updates.join(", ")}.` : " Nothing improved."}`,
        visual: view(marks, `stopover ${ids[k]}`),
      });
    }
    if (!asked) {
      const last = r.frames[r.frames.length - 1];
      last.predict = ask(
        "Every node has now been tried as a stopover. Could any distance still improve?",
        "No, they are final",
        ["Yes, run it again"],
        "After all n stopovers, every path through any set of intermediate nodes has been considered.",
      );
    }
    r.push({
      title: "All pairs done",
      kind: "result",
      line: "done",
      text: `${n} stopovers × ${n}² cells = ${n ** 3} checks. One table now answers the shortest distance between any two nodes.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "d[i][j] = min(d[i][j], d[i][k] + d[k][j]) for each stopover k.",
    "The k loop must be outermost.",
    "O(V³): great for small dense graphs.",
  ],
  practice: [
    "Find the City With the Smallest Number of Neighbors at a Threshold Distance",
  ],
};
export default lesson;
