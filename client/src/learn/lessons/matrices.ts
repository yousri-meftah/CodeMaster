import type { GridVisual, Lesson } from "../types";
import { ask, presetInput, Recorder, vars } from "./helpers";

type Input = { rows: number; cols: number };

const lesson: Lesson<Input> = {
  slug: "matrices",
  chapter: "arrays-strings",
  title: "2D arrays: spiral walk",
  tagline:
    "Rows, columns and shrinking boundaries: visit a grid in spiral order.",
  minutes: 5,
  level: "Beginner",
  complexity: { time: "O(r·c)", space: "O(1) extra" },
  input: presetInput("Grid size", "Pick a grid shape.", [
    { label: "3 × 4", value: { rows: 3, cols: 4 } },
    { label: "4 × 4", value: { rows: 4, cols: 4 } },
    { label: "4 × 3", value: { rows: 4, cols: 3 } },
  ]),
  code: {
    python: `
{init}def spiral(m):
{init}    top, bottom, left, right = 0, len(m) - 1, 0, len(m[0]) - 1
{init}    out = []
{loop}    while top <= bottom and left <= right:
{right}        for c in range(left, right + 1): out.append(m[top][c])
{right}        top += 1
{down}        for r in range(top, bottom + 1): out.append(m[r][right])
{down}        right -= 1
{left}        if top <= bottom:
{left}            for c in range(right, left - 1, -1): out.append(m[bottom][c])
{left}            bottom -= 1
{up}        if left <= right:
{up}            for r in range(bottom, top - 1, -1): out.append(m[r][left])
{up}            left += 1
{done}    return out`,
    javascript: `
{init}function spiral(m) {
{init}  let top = 0, bottom = m.length - 1, left = 0, right = m[0].length - 1; const out = [];
{loop}  while (top <= bottom && left <= right) {
{right}    for (let c = left; c <= right; c++) out.push(m[top][c]); top++;
{down}    for (let r = top; r <= bottom; r++) out.push(m[r][right]); right--;
{left}    if (top <= bottom) { for (let c = right; c >= left; c--) out.push(m[bottom][c]); bottom--; }
{up}    if (left <= right) { for (let r = bottom; r >= top; r--) out.push(m[r][left]); left++; }
{loop}  }
{done}  return out;
{init}}`,
    java: `
{init}List<Integer> spiral(int[][] m) {
{init}    int top = 0, bottom = m.length - 1, left = 0, right = m[0].length - 1; List<Integer> out = new ArrayList<>();
{loop}    while (top <= bottom && left <= right) {
{right}        for (int c = left; c <= right; c++) out.add(m[top][c]); top++;
{down}        for (int r = top; r <= bottom; r++) out.add(m[r][right]); right--;
{left}        if (top <= bottom) { for (int c = right; c >= left; c--) out.add(m[bottom][c]); bottom--; }
{up}        if (left <= right) { for (int r = bottom; r >= top; r--) out.add(m[r][left]); left++; }
{loop}    }
{done}    return out;
{init}}`,
    cpp: `
{init}vector<int> spiral(const vector<vector<int>>& m) {
{init}    int top = 0, bottom = m.size() - 1, left = 0, right = m[0].size() - 1; vector<int> out;
{loop}    while (top <= bottom && left <= right) {
{right}        for (int c = left; c <= right; c++) out.push_back(m[top][c]); top++;
{down}        for (int r = top; r <= bottom; r++) out.push_back(m[r][right]); right--;
{left}        if (top <= bottom) { for (int c = right; c >= left; c--) out.push_back(m[bottom][c]); bottom--; }
{up}        if (left <= right) { for (int r = bottom; r >= top; r--) out.push_back(m[r][left]); left++; }
{loop}    }
{done}    return out;
{init}}`,
  },
  trace: ({ rows, cols }) => {
    const r = new Recorder();
    const m = Array.from({ length: rows }, (_, i) =>
      Array.from({ length: cols }, (_, j) => i * cols + j + 1),
    );
    const visited = new Set<string>();
    const out: number[] = [];
    let top = 0;
    let bottom = rows - 1;
    let left = 0;
    let right = cols - 1;
    const view = (current: string[]): GridVisual => {
      const marks: GridVisual["marks"] = {};
      visited.forEach((k) => (marks[k] = "sorted"));
      current.forEach((k) => (marks[k] = "active"));
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < cols; j++)
          if (
            !visited.has(`${i},${j}`) &&
            !current.includes(`${i},${j}`) &&
            (i < top || i > bottom || j < left || j > right)
          )
            marks[`${i},${j}`] = "dim";
      return {
        kind: "grid",
        cells: m,
        rowLabels: m.map((_, i) => `r${i}`),
        colLabels: m[0].map((_, j) => `c${j}`),
        marks,
        side: [
          { label: "top", value: `${top}` },
          { label: "bottom", value: `${bottom}` },
          { label: "left", value: `${left}` },
          { label: "right", value: `${right}` },
        ],
      };
    };
    r.push({
      title: "Rows and columns",
      kind: "idea",
      line: "init",
      text: `A ${rows} × ${cols} grid is an array of rows; m[r][c] is row r, column c. Four boundaries (top, bottom, left, right) mark the part we haven't visited yet.`,
      visual: view([]),
    });
    const walk = (
      cells: [number, number][],
      title: string,
      line: string,
      text: string,
      predict = false,
    ) => {
      if (!cells.length) return;
      const keys = cells.map(([i, j]) => `${i},${j}`);
      cells.forEach(([i, j]) => out.push(m[i][j]));
      r.push({
        title,
        kind: "step",
        line,
        text: `${text} Visit ${cells.map(([i, j]) => m[i][j]).join(", ")}.`,
        visual: view(keys),
        vars: vars({ visited: out.length }),
        predict: predict
          ? ask(
              "After walking the top row, which way does the spiral go?",
              "Down the right column",
              ["Back along the top row", "Down the left column"],
              "Clockwise: right, down, left, up, then repeat on the smaller inner grid.",
            )
          : undefined,
      });
      keys.forEach((k) => visited.add(k));
    };
    let lap = 0;
    while (top <= bottom && left <= right) {
      walk(
        Array.from({ length: right - left + 1 }, (_, k) => [top, left + k]),
        "Walk right",
        "right",
        `Along row ${top} from column ${left} to ${right}; then top moves down.`,
        lap === 0,
      );
      top++;
      walk(
        Array.from({ length: Math.max(0, bottom - top + 1) }, (_, k) => [
          top + k,
          right,
        ]),
        "Walk down",
        "down",
        `Down column ${right}; then right moves in.`,
      );
      right--;
      if (top <= bottom) {
        walk(
          Array.from({ length: Math.max(0, right - left + 1) }, (_, k) => [
            bottom,
            right - k,
          ]),
          "Walk left",
          "left",
          `Along row ${bottom} backwards; then bottom moves up.`,
        );
        bottom--;
      }
      if (left <= right) {
        walk(
          Array.from({ length: Math.max(0, bottom - top + 1) }, (_, k) => [
            bottom - k,
            left,
          ]),
          "Walk up",
          "up",
          `Up column ${left}; then left moves in.`,
        );
        left++;
      }
      lap++;
    }
    r.push({
      title: "Spiral complete",
      kind: "result",
      line: "done",
      text: `Order: ${out.join(", ")}. Every cell was visited once: O(rows × cols).`,
      visual: view([]),
      vars: vars({ visited: out.length }),
    });
    return r.frames;
  },
  verify: ({ rows, cols }, frames) =>
    frames[frames.length - 1].text.split(":")[1].split(",").length ===
    rows * cols
      ? null
      : "not every cell visited",
  takeaways: [
    "m[r][c]: row first, then column.",
    "Track shrinking boundaries instead of a visited set.",
    "Re-check top ≤ bottom and left ≤ right before the return legs.",
  ],
  practice: ["Reshape the Matrix", "Construct the Rectangle"],
};
export default lesson;
