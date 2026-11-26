import type { GridVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

type In = { rows: number; cols: number; walls: [number, number][] };

const lesson: Lesson<In> = {
  slug: "grid-paths",
  chapter: "dp",
  title: "Paths in a grid",
  tagline:
    "Moving only right or down, each cell's count is the sum of the cell above and to the left.",
  minutes: 6,
  level: "Intermediate",
  complexity: { time: "O(rows × cols)", space: "O(rows × cols)" },
  input: presetInput("Grid", "Count routes from top-left to bottom-right.", [
    {
      label: "4 × 5 with rocks",
      value: {
        rows: 4,
        cols: 5,
        walls: [
          [1, 1],
          [2, 3],
        ],
      },
    },
    { label: "3 × 4 open", value: { rows: 3, cols: 4, walls: [] } },
  ]),
  code: {
    python: `
{init}dp = [[0] * cols for _ in range(rows)]
{base}dp[0][0] = 1
{loop}for r in range(rows):
{loop}    for c in range(cols):
{wall}        if grid[r][c] == "#": dp[r][c] = 0; continue
{fill}        if r > 0: dp[r][c] += dp[r - 1][c]    # from above
{fill}        if c > 0: dp[r][c] += dp[r][c - 1]    # from the left
{done}return dp[rows - 1][cols - 1]`,
    javascript: `
{init}const dp = Array.from({ length: rows }, () => Array(cols).fill(0));
{base}dp[0][0] = 1;
{loop}for (let r = 0; r < rows; r++)
{loop}  for (let c = 0; c < cols; c++) {
{wall}    if (grid[r][c] === "#") { dp[r][c] = 0; continue; }
{fill}    if (r > 0) dp[r][c] += dp[r - 1][c];
{fill}    if (c > 0) dp[r][c] += dp[r][c - 1];
{loop}  }
{done}return dp[rows - 1][cols - 1];`,
    java: `
{init}long[][] dp = new long[rows][cols];
{base}dp[0][0] = 1;
{loop}for (int r = 0; r < rows; r++)
{loop}    for (int c = 0; c < cols; c++) {
{wall}        if (grid[r][c] == '#') { dp[r][c] = 0; continue; }
{fill}        if (r > 0) dp[r][c] += dp[r - 1][c];
{fill}        if (c > 0) dp[r][c] += dp[r][c - 1];
{loop}    }
{done}return dp[rows - 1][cols - 1];`,
    cpp: `
{init}vector<vector<long long>> dp(rows, vector<long long>(cols));
{base}dp[0][0] = 1;
{loop}for (int r = 0; r < rows; r++)
{loop}    for (int c = 0; c < cols; c++) {
{wall}        if (grid[r][c] == '#') { dp[r][c] = 0; continue; }
{fill}        if (r > 0) dp[r][c] += dp[r - 1][c];
{fill}        if (c > 0) dp[r][c] += dp[r][c - 1];
{loop}    }
{done}return dp[rows - 1][cols - 1];`,
  },
  trace: ({ rows, cols, walls }) => {
    const r = new Recorder();
    const isWall = (i: number, j: number) =>
      walls.some(([a, b]) => a === i && b === j);
    const dp: (number | null)[][] = Array.from({ length: rows }, () =>
      Array(cols).fill(null),
    );
    const view = (extra: GridVisual["marks"] = {}): GridVisual => {
      const marks: GridVisual["marks"] = {};
      walls.forEach(([a, b]) => (marks[`${a},${b}`] = "wall"));
      dp.forEach((row, i) =>
        row.forEach(
          (v, j) =>
            v !== null && !isWall(i, j) && (marks[`${i},${j}`] = "sorted"),
        ),
      );
      return {
        kind: "grid",
        cells: dp.map((row, i) => row.map((v, j) => (isWall(i, j) ? "#" : v))),
        marks: { ...marks, ...extra },
      };
    };
    r.push({
      title: "How many routes?",
      kind: "idea",
      line: "init",
      text: `Start top-left, finish bottom-right, moving only right or down${walls.length ? ", never onto a rock (#)" : ""}. Any route into a cell arrives from above or from the left, so its count is the sum of those two.`,
      visual: view(),
    });
    let asked = false;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        if (isWall(i, j)) {
          dp[i][j] = 0;
          continue;
        }
        const up = i > 0 ? dp[i - 1][j]! : 0;
        const left = j > 0 ? dp[i][j - 1]! : 0;
        const v = i === 0 && j === 0 ? 1 : up + left;
        const showCell = i <= 1 || (i === rows - 1 && j === cols - 1);
        const dep: GridVisual["marks"] = {};
        if (i > 0 && !isWall(i - 1, j)) dep[`${i - 1},${j}`] = "compare";
        if (j > 0 && !isWall(i, j - 1)) dep[`${i},${j - 1}`] = "compare";
        if (!asked && i >= 1 && j >= 1 && up > 0 && left > 0) {
          asked = true;
          r.push({
            title: `Cell (${i}, ${j})?`,
            kind: "step",
            line: "fill",
            text: "Look at the two highlighted neighbours.",
            visual: view({ ...dep, [`${i},${j}`]: "active" }),
            predict: ask(
              `Above is ${up}, left is ${left}. How many routes reach (${i}, ${j})?`,
              `${v}`,
              [`${up * left + 1}`, `${Math.max(up, left)}`, `${v + 1}`].filter(
                (x) => x !== `${v}`,
              ),
              `${up} + ${left} = ${v}: every route comes from exactly one of them.`,
            ),
          });
        }
        dp[i][j] = v;
        if (showCell)
          r.push({
            title: `(${i}, ${j}) = ${v}`,
            kind: "step",
            line: i === 0 && j === 0 ? "base" : "fill",
            text:
              i === 0 && j === 0
                ? "One way to be at the start."
                : `${i > 0 ? `above ${up}` : "nothing above"} + ${j > 0 ? `left ${left}` : "nothing to the left"} = ${v}.${walls.some(([a, b]) => (a === i - 1 && b === j) || (a === i && b === j - 1)) ? " A rock contributes 0." : ""}`,
            visual: view({ ...dep, [`${i},${j}`]: "found" }),
          });
      }
      if (i >= 2 && i < rows - 1)
        r.push({
          title: `Row ${i} filled`,
          kind: "step",
          line: "loop",
          text: `Same rule across row ${i}: ${dp[i].map((v, j) => (isWall(i, j) ? "#" : v)).join(", ")}.`,
          visual: view(),
        });
    }
    const ans = dp[rows - 1][cols - 1];
    r.push({
      title: `${ans} routes`,
      kind: "result",
      line: "done",
      text: `${rows * cols} cells, each filled once. Trying every route by hand would explode; the table needs only O(rows × cols).`,
      visual: view({ [`${rows - 1},${cols - 1}`]: "found" }),
    });
    return r.frames;
  },
  takeaways: [
    "dp[r][c] = dp[r−1][c] + dp[r][c−1].",
    "Blocked cells contribute 0.",
    "Fill row by row so dependencies are ready.",
  ],
  practice: ["Unique Paths", "Unique Paths II", "Minimum Path Sum"],
};
export default lesson;
