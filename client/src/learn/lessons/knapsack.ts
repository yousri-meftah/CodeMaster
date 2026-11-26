import type { GridVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

type Item = { name: string; w: number; v: number };
type In = { items: Item[]; cap: number };

const lesson: Lesson<In> = {
  slug: "knapsack",
  chapter: "dp",
  title: "0/1 knapsack",
  tagline:
    "For each item and each capacity: is it better to take the item or leave it?",
  minutes: 8,
  level: "Advanced",
  complexity: { time: "O(n × capacity)", space: "O(n × capacity)" },
  input: presetInput("Backpack", "Items (weight, value) and a weight limit.", [
    {
      label: "Camping trip, limit 5",
      value: {
        items: [
          { name: "tent", w: 3, v: 5 },
          { name: "food", w: 2, v: 3 },
          { name: "lamp", w: 1, v: 2 },
          { name: "book", w: 2, v: 2 },
        ],
        cap: 5,
      },
    },
    {
      label: "Heavy gold, limit 6",
      value: {
        items: [
          { name: "gold", w: 5, v: 10 },
          { name: "silver", w: 3, v: 6 },
          { name: "gem", w: 3, v: 6 },
        ],
        cap: 6,
      },
    },
  ]),
  code: {
    python: `
{init}dp = [[0] * (cap + 1) for _ in range(n + 1)]   # dp[i][w]: best using first i items
{loop}for i in range(1, n + 1):
{loop}    wt, val = items[i - 1]
{loop}    for w in range(cap + 1):
{skip}        dp[i][w] = dp[i - 1][w]                     # leave item i
{take}        if wt <= w:
{take}            dp[i][w] = max(dp[i][w], dp[i - 1][w - wt] + val)   # or take it
{done}return dp[n][cap]`,
    javascript: `
{init}const dp = Array.from({ length: n + 1 }, () => Array(cap + 1).fill(0));
{loop}for (let i = 1; i <= n; i++) {
{loop}  const [wt, val] = items[i - 1];
{loop}  for (let w = 0; w <= cap; w++) {
{skip}    dp[i][w] = dp[i - 1][w];
{take}    if (wt <= w) dp[i][w] = Math.max(dp[i][w], dp[i - 1][w - wt] + val);
{loop}  }
{loop}}
{done}return dp[n][cap];`,
    java: `
{init}int[][] dp = new int[n + 1][cap + 1];
{loop}for (int i = 1; i <= n; i++) {
{loop}    int wt = weight[i - 1], val = value[i - 1];
{loop}    for (int w = 0; w <= cap; w++) {
{skip}        dp[i][w] = dp[i - 1][w];
{take}        if (wt <= w) dp[i][w] = Math.max(dp[i][w], dp[i - 1][w - wt] + val);
{loop}    }
{loop}}
{done}return dp[n][cap];`,
    cpp: `
{init}vector<vector<int>> dp(n + 1, vector<int>(cap + 1));
{loop}for (int i = 1; i <= n; i++) {
{loop}    int wt = weight[i - 1], val = value[i - 1];
{loop}    for (int w = 0; w <= cap; w++) {
{skip}        dp[i][w] = dp[i - 1][w];
{take}        if (wt <= w) dp[i][w] = max(dp[i][w], dp[i - 1][w - wt] + val);
{loop}    }
{loop}}
{done}return dp[n][cap];`,
  },
  trace: ({ items, cap }) => {
    const r = new Recorder();
    const n = items.length;
    const dp: (number | null)[][] = Array.from({ length: n + 1 }, (_, i) =>
      Array.from({ length: cap + 1 }, () => (i === 0 ? 0 : null)),
    );
    const view = (extra: GridVisual["marks"] = {}): GridVisual => {
      const marks: GridVisual["marks"] = {};
      dp.forEach((row, i) =>
        row.forEach(
          (v, w) => v !== null && i > 0 && (marks[`${i},${w}`] = "sorted"),
        ),
      );
      return {
        kind: "grid",
        cells: dp.map((row) => [...row]),
        rowLabels: [
          "none",
          ...items.map((it) => `${it.name} (${it.w}kg, ${it.v})`),
        ],
        colLabels: Array.from({ length: cap + 1 }, (_, w) => `${w}kg`),
        marks: { ...marks, ...extra },
        title: "best value using the first i items within w kg",
      };
    };
    r.push({
      title: "Take it or leave it",
      kind: "idea",
      line: "init",
      text: `Each row adds one more item; each column is a weight limit from 0 to ${cap}. A cell holds the best value possible. With no items (top row) the value is 0.`,
      visual: view(),
    });
    let asked = false;
    for (let i = 1; i <= n; i++) {
      const it = items[i - 1];
      for (let w = 0; w <= cap; w++) {
        const leave = dp[i - 1][w]!;
        const take = it.w <= w ? dp[i - 1][w - it.w]! + it.v : -1;
        const best = Math.max(leave, take);
        if (!asked && take >= 0 && i >= 2 && take !== leave) {
          asked = true;
          r.push({
            title: `${it.name} at ${w}kg?`,
            kind: "step",
            line: "take",
            text: `Leave it: ${leave} (cell above). Take it: ${dp[i - 1][w - it.w]} (best for ${w - it.w}kg without it) + ${it.v} = ${take}.`,
            visual: view({
              [`${i - 1},${w}`]: "compare",
              [`${i - 1},${w - it.w}`]: "pivot",
              [`${i},${w}`]: "active",
            }),
            predict: ask(
              `Which value goes into this cell?`,
              `${best}`,
              [`${Math.min(leave, take)}`, `${leave + it.v}`].filter(
                (x) => x !== `${best}`,
              ),
              `max(leave ${leave}, take ${take}) = ${best}.`,
            ),
          });
        }
        dp[i][w] = best;
      }
      r.push({
        title: `Row: + ${it.name}`,
        kind: "step",
        line: "loop",
        text: `For each limit, compare leaving ${it.name} (cell above) with taking it (${it.v} + the best for the remaining weight). Row: ${dp[i].join(", ")}.`,
        visual: view(
          Object.fromEntries(
            dp[i].map((v, w) => [
              `${i},${w}`,
              v !== dp[i - 1][w] ? ("found" as const) : ("sorted" as const),
            ]),
          ),
        ),
      });
    }
    const chosen: string[] = [];
    let w = cap;
    const path: GridVisual["marks"] = {};
    for (let i = n; i >= 1; i--) {
      path[`${i},${w}`] = "path";
      if (dp[i][w] !== dp[i - 1][w]) {
        chosen.push(items[i - 1].name);
        w -= items[i - 1].w;
      }
    }
    r.push({
      title: `Best value ${dp[n][cap]}`,
      kind: "result",
      line: "done",
      text: `Bottom-right cell: ${dp[n][cap]}. Walking back up (a change from the row above means 'taken'): ${chosen.reverse().join(" + ")}.`,
      visual: view(path),
    });
    return r.frames;
  },
  legend: {},
  takeaways: [
    "dp[i][w] = max(leave: dp[i−1][w], take: dp[i−1][w−wt] + val).",
    "Each item is used at most once, so 'take' looks at the row above.",
    "Walk back from the corner to recover the chosen items.",
  ],
  practice: ["Partition Equal Subset Sum", "Target Sum"],
};
export default lesson;
