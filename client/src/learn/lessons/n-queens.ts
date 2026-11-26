import type { GridVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

const lesson: Lesson<number> = {
  slug: "n-queens",
  chapter: "backtracking",
  title: "N-Queens",
  tagline: "Place queens row by row; the moment one is attacked, back up.",
  minutes: 7,
  level: "Advanced",
  complexity: {
    time: "O(n!) worst case",
    space: "O(n)",
    note: "Pruning cuts the search to a tiny fraction of n^n placements.",
  },
  input: presetInput("Board", "Board size.", [
    { label: "4 × 4", value: 4 },
    { label: "5 × 5", value: 5 },
  ]),
  code: {
    python: `
{def}def solve(row):
{done}    if row == n: return True               # all queens placed
{loop}    for col in range(n):
{check}        if col in cols or row - col in d1 or row + col in d2:
{check}            continue                        # attacked: prune
{place}        cols.add(col); d1.add(row - col); d2.add(row + col); q[row] = col
{rec}        if solve(row + 1): return True
{undo}        cols.remove(col); d1.remove(row - col); d2.remove(row + col)
{fail}    return False                            # no column works: backtrack`,
    javascript: `
{def}function solve(row) {
{done}  if (row === n) return true;
{loop}  for (let col = 0; col < n; col++) {
{check}    if (cols.has(col) || d1.has(row - col) || d2.has(row + col)) continue;
{place}    cols.add(col); d1.add(row - col); d2.add(row + col); q[row] = col;
{rec}    if (solve(row + 1)) return true;
{undo}    cols.delete(col); d1.delete(row - col); d2.delete(row + col);
{loop}  }
{fail}  return false;
{def}}`,
    java: `
{def}boolean solve(int row) {
{done}    if (row == n) return true;
{loop}    for (int col = 0; col < n; col++) {
{check}        if (cols[col] || d1[row - col + n] || d2[row + col]) continue;
{place}        cols[col] = d1[row - col + n] = d2[row + col] = true; q[row] = col;
{rec}        if (solve(row + 1)) return true;
{undo}        cols[col] = d1[row - col + n] = d2[row + col] = false;
{loop}    }
{fail}    return false;
{def}}`,
    cpp: `
{def}bool solve(int row) {
{done}    if (row == n) return true;
{loop}    for (int col = 0; col < n; col++) {
{check}        if (cols[col] || d1[row - col + n] || d2[row + col]) continue;
{place}        cols[col] = d1[row - col + n] = d2[row + col] = true; q[row] = col;
{rec}        if (solve(row + 1)) return true;
{undo}        cols[col] = d1[row - col + n] = d2[row + col] = false;
{loop}    }
{fail}    return false;
{def}}`,
  },
  trace: (n) => {
    const r = new Recorder();
    const q: number[] = [];
    let tries = 0;
    const attacked = (row: number, col: number) =>
      q.some(
        (c, rr) => c === col || rr - c === row - col || rr + c === row + col,
      );
    const view = (extra: GridVisual["marks"] = {}): GridVisual => {
      const marks: GridVisual["marks"] = {};
      q.forEach((c, rr) => (marks[`${rr},${c}`] = "queen"));
      return {
        kind: "grid",
        cells: Array.from({ length: n }, () => Array(n).fill(null)),
        rowLabels: Array.from({ length: n }, (_, i) => `row ${i}`),
        marks: { ...marks, ...extra },
        side: [
          { label: "queens", value: `${q.length}/${n}` },
          { label: "squares tried", value: `${tries}` },
        ],
      };
    };
    const attackMarks = (row: number) => {
      const m: GridVisual["marks"] = {};
      for (let c = 0; c < n; c++)
        if (attacked(row, c)) m[`${row},${c}`] = "dim";
      return m;
    };
    r.push({
      title: `${n} queens, no attacks`,
      kind: "idea",
      line: "def",
      text: `Place ${n} queens so no two share a row, column or diagonal. Go row by row; in each row try columns left to right, skipping attacked squares. If a row has no safe square, undo the previous queen.`,
      visual: view(),
    });
    let asked = false;
    const solve = (row: number): boolean => {
      if (row === n) return true;
      const free = Array.from({ length: n }, (_, c) => c).filter(
        (c) => !attacked(row, c),
      );
      const predict =
        !asked && row === 1
          ? ((asked = true),
            ask(
              `Queen in row 0 at column ${q[0]}. Which columns in row 1 are safe?`,
              free.length ? free.join(", ") : "None",
              [
                "0, 1",
                Array.from({ length: n }, (_, c) => c)
                  .filter((c) => c !== q[0])
                  .join(", "),
                "None",
              ].filter((x) => x !== (free.length ? free.join(", ") : "None")),
              "A queen attacks its column and both diagonals, so row 1 loses up to three squares.",
            ))
          : undefined;
      r.push({
        title: `Row ${row}`,
        kind: "step",
        line: "loop",
        text: free.length
          ? `Grey squares are attacked by queens above. Safe columns: ${free.join(", ")}.`
          : "Every square in this row is attacked. Dead end.",
        visual: view({
          ...attackMarks(row),
          ...Object.fromEntries(
            free.map((c) => [`${row},${c}`, "compare" as const]),
          ),
        }),
        predict,
      });
      for (const col of free) {
        tries++;
        q.push(col);
        r.push({
          title: `Queen at (${row}, ${col})`,
          kind: "step",
          line: "place",
          text: `Place a queen in row ${row}, column ${col}, and move to the next row.`,
          visual: view({ [`${row},${col}`]: "queen" }),
        });
        if (solve(row + 1)) return true;
        q.pop();
        r.push({
          title: `Remove (${row}, ${col})`,
          kind: "step",
          line: "undo",
          text: `Nothing below works with a queen at column ${col}. Take it back and try the next safe column in row ${row}.`,
          visual: view({ [`${row},${col}`]: "swap" }),
        });
      }
      r.push({
        title: `Row ${row} failed`,
        kind: "step",
        line: "fail",
        text:
          row === 0
            ? "No placement works."
            : `No safe column left in row ${row}. Return to row ${row - 1}.`,
        visual: view(attackMarks(row)),
      });
      return false;
    };
    const ok = solve(0);
    r.push({
      title: ok ? "Solved" : "No solution",
      kind: "result",
      line: "done",
      text: ok
        ? `Queens at columns ${q.join(", ")} (row by row). Only ${tries} placements were tried, instead of checking all ${n ** n} ways to put one queen per row.`
        : "This board size has no solution.",
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "One queen per row; try columns in order.",
    "Prune attacked squares immediately.",
    "When a row has no safe square, undo the last queen.",
  ],
  practice: ["N-Queens"],
};
export default lesson;
