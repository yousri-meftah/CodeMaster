import type { GridVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { stringTable } from "./dp-strings";

type In = { a: string; b: string };

const lesson: Lesson<In> = {
  slug: "lcs",
  chapter: "dp",
  title: "Longest common subsequence",
  tagline:
    "Match letters diagonally; otherwise carry the better of up or left.",
  minutes: 8,
  level: "Advanced",
  complexity: { time: "O(n × m)", space: "O(n × m)" },
  input: presetInput("Strings", "Two words to compare.", [
    { label: "ABCBDA vs BDCAB", value: { a: "ABCBDA", b: "BDCAB" } },
    { label: "kitten vs sitting", value: { a: "kitten", b: "sitting" } },
    { label: "stone vs longest", value: { a: "stone", b: "longest" } },
  ]),
  code: {
    python: `
{init}dp = [[0] * (m + 1) for _ in range(n + 1)]     # dp[i][j]: LCS of a[:i], b[:j]
{loop}for i in range(1, n + 1):
{loop}    for j in range(1, m + 1):
{match}        if a[i - 1] == b[j - 1]:
{match}            dp[i][j] = dp[i - 1][j - 1] + 1           # letters match: diagonal + 1
{skip}        else:
{skip}            dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])  # drop one letter
{done}return dp[n][m]`,
    javascript: `
{init}const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
{loop}for (let i = 1; i <= n; i++)
{loop}  for (let j = 1; j <= m; j++)
{match}    if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
{skip}    else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
{done}return dp[n][m];`,
    java: `
{init}int[][] dp = new int[n + 1][m + 1];
{loop}for (int i = 1; i <= n; i++)
{loop}    for (int j = 1; j <= m; j++)
{match}        if (a.charAt(i - 1) == b.charAt(j - 1)) dp[i][j] = dp[i - 1][j - 1] + 1;
{skip}        else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
{done}return dp[n][m];`,
    cpp: `
{init}vector<vector<int>> dp(n + 1, vector<int>(m + 1));
{loop}for (int i = 1; i <= n; i++)
{loop}    for (int j = 1; j <= m; j++)
{match}        if (a[i - 1] == b[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
{skip}        else dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
{done}return dp[n][m];`,
  },
  trace: ({ a, b }) => {
    const r = new Recorder();
    const n = a.length;
    const m = b.length;
    const dp: (number | null)[][] = Array.from({ length: n + 1 }, (_, i) =>
      Array.from({ length: m + 1 }, (_, j) => (i === 0 || j === 0 ? 0 : null)),
    );
    r.push({
      title: "Table of prefixes",
      kind: "idea",
      line: "init",
      text: `Cell (i, j) = length of the longest common subsequence of the first i letters of "${a}" and the first j letters of "${b}". An empty prefix shares nothing, so row and column ∅ are 0.`,
      visual: stringTable(a, b, dp),
    });
    let askedMatch = false;
    let askedSkip = false;
    for (let i = 1; i <= n; i++) {
      const rowMarks: GridVisual["marks"] = {};
      for (let j = 1; j <= m; j++) {
        const match = a[i - 1] === b[j - 1];
        const v = match
          ? dp[i - 1][j - 1]! + 1
          : Math.max(dp[i - 1][j]!, dp[i][j - 1]!);
        if (match && !askedMatch && dp[i - 1][j - 1]! > 0) {
          askedMatch = true;
          r.push({
            title: `${a[i - 1]} = ${b[j - 1]}`,
            kind: "step",
            line: "match",
            text: `Both prefixes end in "${a[i - 1]}".`,
            visual: stringTable(a, b, dp, {
              [`${i - 1},${j - 1}`]: "compare",
              [`${i},${j}`]: "active",
            }),
            predict: ask(
              `The diagonal cell is ${dp[i - 1][j - 1]}. What goes here?`,
              `${v}`,
              [
                `${dp[i - 1][j - 1]}`,
                `${Math.max(dp[i - 1][j]!, dp[i][j - 1]!)}`,
              ]
                .filter((x) => x !== `${v}`)
                .concat(`${v + 1}`),
              `A match extends the LCS of both shorter prefixes by one: ${dp[i - 1][j - 1]} + 1 = ${v}.`,
            ),
          });
        } else if (
          !match &&
          !askedSkip &&
          askedMatch &&
          dp[i - 1][j] !== dp[i][j - 1]
        ) {
          askedSkip = true;
          r.push({
            title: `${a[i - 1]} ≠ ${b[j - 1]}`,
            kind: "step",
            line: "skip",
            text: "The last letters differ, so one of them is not in the LCS.",
            visual: stringTable(a, b, dp, {
              [`${i - 1},${j}`]: "compare",
              [`${i},${j - 1}`]: "compare",
              [`${i},${j}`]: "active",
            }),
            predict: ask(
              `Above is ${dp[i - 1][j]}, left is ${dp[i][j - 1]}. What goes here?`,
              `${v}`,
              [`${Math.min(dp[i - 1][j]!, dp[i][j - 1]!)}`, `${v + 1}`],
              `Drop one of the two letters and keep the better result: max(${dp[i - 1][j]}, ${dp[i][j - 1]}) = ${v}.`,
            ),
          });
        }
        dp[i][j] = v;
        if (match) rowMarks[`${i},${j}`] = "found";
      }
      r.push({
        title: `Row "${a.slice(0, i)}"`,
        kind: "step",
        line: "loop",
        text: `Filled row ${i}. Green cells are letter matches (diagonal + 1); the rest copy the larger of up or left.`,
        visual: stringTable(a, b, dp, rowMarks),
      });
    }
    // backtrack
    let i = n;
    let j = m;
    const path: GridVisual["marks"] = {};
    const out: string[] = [];
    while (i > 0 && j > 0) {
      path[`${i},${j}`] = "path";
      if (a[i - 1] === b[j - 1]) {
        out.unshift(a[i - 1]);
        path[`${i},${j}`] = "found";
        i--;
        j--;
      } else if (dp[i - 1][j]! >= dp[i][j - 1]!) i--;
      else j--;
    }
    r.push({
      title: `LCS length ${dp[n][m]}: "${out.join("")}"`,
      kind: "result",
      line: "done",
      text: `Walk back from the corner: diagonal on a match (green), else toward the bigger neighbour. The matched letters spell "${out.join("")}". Diff tools use this idea.`,
      visual: stringTable(a, b, dp, path),
    });
    return r.frames;
  },
  takeaways: [
    "Match: dp[i−1][j−1] + 1.",
    "No match: max(dp[i−1][j], dp[i][j−1]).",
    "Walk back from the corner to read the subsequence.",
  ],
  practice: ["Longest Common Subsequence"],
};
export default lesson;
