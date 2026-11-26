import type { GridVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { stringTable } from "./dp-strings";

type In = { a: string; b: string };

const lesson: Lesson<In> = {
  slug: "edit-distance",
  chapter: "dp",
  title: "Edit distance",
  tagline:
    "Fewest inserts, deletes and replacements to turn one word into another.",
  minutes: 8,
  level: "Advanced",
  complexity: { time: "O(n × m)", space: "O(n × m)" },
  input: presetInput("Words", "Turn the first word into the second.", [
    { label: "cat → cut", value: { a: "cat", b: "cut" } },
    { label: "horse → ros", value: { a: "horse", b: "ros" } },
    { label: "kitten → sitting", value: { a: "kitten", b: "sitting" } },
  ]),
  code: {
    python: `
{init}dp = [[0] * (m + 1) for _ in range(n + 1)]
{base}for i in range(n + 1): dp[i][0] = i             # delete everything
{base}for j in range(m + 1): dp[0][j] = j             # insert everything
{loop}for i in range(1, n + 1):
{loop}    for j in range(1, m + 1):
{same}        if a[i - 1] == b[j - 1]: dp[i][j] = dp[i - 1][j - 1]   # free
{edit}        else: dp[i][j] = 1 + min(dp[i - 1][j],      # delete
{edit}                                 dp[i][j - 1],      # insert
{edit}                                 dp[i - 1][j - 1])  # replace
{done}return dp[n][m]`,
    javascript: `
{init}const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
{base}for (let i = 0; i <= n; i++) dp[i][0] = i;
{base}for (let j = 0; j <= m; j++) dp[0][j] = j;
{loop}for (let i = 1; i <= n; i++)
{loop}  for (let j = 1; j <= m; j++)
{same}    if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1];
{edit}    else dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
{done}return dp[n][m];`,
    java: `
{init}int[][] dp = new int[n + 1][m + 1];
{base}for (int i = 0; i <= n; i++) dp[i][0] = i;
{base}for (int j = 0; j <= m; j++) dp[0][j] = j;
{loop}for (int i = 1; i <= n; i++)
{loop}    for (int j = 1; j <= m; j++)
{same}        if (a.charAt(i - 1) == b.charAt(j - 1)) dp[i][j] = dp[i - 1][j - 1];
{edit}        else dp[i][j] = 1 + Math.min(dp[i - 1][j], Math.min(dp[i][j - 1], dp[i - 1][j - 1]));
{done}return dp[n][m];`,
    cpp: `
{init}vector<vector<int>> dp(n + 1, vector<int>(m + 1));
{base}for (int i = 0; i <= n; i++) dp[i][0] = i;
{base}for (int j = 0; j <= m; j++) dp[0][j] = j;
{loop}for (int i = 1; i <= n; i++)
{loop}    for (int j = 1; j <= m; j++)
{same}        if (a[i - 1] == b[j - 1]) dp[i][j] = dp[i - 1][j - 1];
{edit}        else dp[i][j] = 1 + min({dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]});
{done}return dp[n][m];`,
  },
  trace: ({ a, b }) => {
    const r = new Recorder();
    const n = a.length;
    const m = b.length;
    const dp: (number | null)[][] = Array.from({ length: n + 1 }, () =>
      Array(m + 1).fill(null),
    );
    r.push({
      title: "Three kinds of edit",
      kind: "idea",
      line: "init",
      text: `Cell (i, j) = fewest edits to turn the first i letters of "${a}" into the first j letters of "${b}". Each edit (insert, delete, replace) costs 1; matching letters are free.`,
      visual: stringTable(a, b, dp),
    });
    for (let i = 0; i <= n; i++) dp[i][0] = i;
    for (let j = 0; j <= m; j++) dp[0][j] = j;
    r.push({
      title: "Edges of the table",
      kind: "step",
      line: "base",
      text: `Turning a prefix into the empty string means deleting every letter (first column). Building a prefix from nothing means inserting every letter (first row).`,
      visual: stringTable(a, b, dp),
    });
    let asked = false;
    for (let i = 1; i <= n; i++) {
      const rowMarks: GridVisual["marks"] = {};
      for (let j = 1; j <= m; j++) {
        const same = a[i - 1] === b[j - 1];
        const del = dp[i - 1][j]!;
        const ins = dp[i][j - 1]!;
        const rep = dp[i - 1][j - 1]!;
        const v = same ? rep : 1 + Math.min(del, ins, rep);
        if (!asked && !same && i >= 2 && j >= 2) {
          asked = true;
          r.push({
            title: `"${a[i - 1]}" vs "${b[j - 1]}"`,
            kind: "step",
            line: "edit",
            text: `Letters differ. Delete (from above): ${del}. Insert (from left): ${ins}. Replace (diagonal): ${rep}.`,
            visual: stringTable(a, b, dp, {
              [`${i - 1},${j}`]: "compare",
              [`${i},${j - 1}`]: "compare",
              [`${i - 1},${j - 1}`]: "compare",
              [`${i},${j}`]: "active",
            }),
            predict: ask(
              "What goes in this cell?",
              `${v}`,
              [
                `${Math.min(del, ins, rep)}`,
                `${v + 1}`,
                `${Math.max(del, ins, rep) + 1}`,
              ].filter((x) => x !== `${v}`),
              `1 + the cheapest of the three: 1 + ${Math.min(del, ins, rep)} = ${v}.`,
            ),
          });
        }
        dp[i][j] = v;
        if (same) rowMarks[`${i},${j}`] = "found";
      }
      r.push({
        title: `Row "${a.slice(0, i)}"`,
        kind: "step",
        line: "loop",
        text: `Filled row ${i}: ${dp[i].join(", ")}. Green cells are free matches that copy the diagonal.`,
        visual: stringTable(a, b, dp, rowMarks),
      });
    }
    // backtrack ops
    let i = n;
    let j = m;
    const ops: string[] = [];
    const path: GridVisual["marks"] = {};
    while (i > 0 || j > 0) {
      path[`${i},${j}`] = "path";
      if (
        i > 0 &&
        j > 0 &&
        a[i - 1] === b[j - 1] &&
        dp[i][j] === dp[i - 1][j - 1]
      ) {
        i--;
        j--;
      } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1]! + 1) {
        ops.unshift(`replace ${a[i - 1]}→${b[j - 1]}`);
        i--;
        j--;
      } else if (i > 0 && dp[i][j] === dp[i - 1][j]! + 1) {
        ops.unshift(`delete ${a[i - 1]}`);
        i--;
      } else {
        ops.unshift(`insert ${b[j - 1]}`);
        j--;
      }
    }
    path["0,0"] = "path";
    r.push({
      title: `Distance ${dp[n][m]}`,
      kind: "result",
      line: "done",
      text: `"${a}" → "${b}" in ${dp[n][m]} edit${dp[n][m] === 1 ? "" : "s"}: ${ops.join(", ") || "none needed"}. Spell checkers and DNA alignment use exactly this table.`,
      visual: stringTable(a, b, dp, path),
    });
    return r.frames;
  },
  verify: ({ a, b }, frames) => {
    const d = Array.from({ length: a.length + 1 }, (_, i) =>
      Array.from({ length: b.length + 1 }, (_, j) =>
        i === 0 ? j : j === 0 ? i : 0,
      ),
    );
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        d[i][j] =
          a[i - 1] === b[j - 1]
            ? d[i - 1][j - 1]
            : 1 + Math.min(d[i - 1][j], d[i][j - 1], d[i - 1][j - 1]);
    return frames[frames.length - 1].title ===
      `Distance ${d[a.length][b.length]}`
      ? null
      : "wrong distance";
  },
  takeaways: [
    "Same letter: copy the diagonal for free.",
    "Different: 1 + min(delete ↑, insert ←, replace ↖).",
    "Walk back from the corner to list the edits.",
  ],
  practice: ["Edit Distance", "Delete Operation for Two Strings"],
};
export default lesson;
