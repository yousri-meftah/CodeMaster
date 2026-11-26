import type { GridVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

const lesson: Lesson<string[]> = {
  slug: "maze",
  chapter: "backtracking",
  title: "Escaping a maze",
  tagline:
    "Walk until you hit a dead end, then retrace your steps to the last fork.",
  minutes: 6,
  level: "Intermediate",
  complexity: {
    time: "O(rows × cols)",
    space: "O(rows × cols)",
    note: "Each cell is entered at most once.",
  },
  input: presetInput("Maze", "S = start, E = exit, # = wall.", [
    { label: "Small maze", value: ["S..#.", ".#.#.", ".#...", "...#E"] },
    {
      label: "Dead ends",
      value: ["S.#..", ".##.#", "....#", "#.#..", "..#.E"],
    },
  ]),
  code: {
    python: `
{def}def walk(r, c):
{bounds}    if not inside(r, c) or grid[r][c] == "#" or (r, c) in seen: return False
{exit}    if grid[r][c] == "E": return True
{mark}    seen.add((r, c)); path.append((r, c))
{try}    for dr, dc in ((0, 1), (1, 0), (0, -1), (-1, 0)):   # right, down, left, up
{try}        if walk(r + dr, c + dc): return True
{back}    path.pop()                                     # dead end: retreat
{back}    return False`,
    javascript: `
{def}function walk(r, c) {
{bounds}  if (!inside(r, c) || grid[r][c] === "#" || seen.has(r + "," + c)) return false;
{exit}  if (grid[r][c] === "E") return true;
{mark}  seen.add(r + "," + c); path.push([r, c]);
{try}  for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]])
{try}    if (walk(r + dr, c + dc)) return true;
{back}  path.pop();
{back}  return false;
{def}}`,
    java: `
{def}boolean walk(int r, int c) {
{bounds}    if (!inside(r, c) || grid[r][c] == '#' || seen[r][c]) return false;
{exit}    if (grid[r][c] == 'E') return true;
{mark}    seen[r][c] = true; path.add(new int[]{r, c});
{try}    for (int[] d : new int[][]{{0, 1}, {1, 0}, {0, -1}, {-1, 0}})
{try}        if (walk(r + d[0], c + d[1])) return true;
{back}    path.remove(path.size() - 1);
{back}    return false;
{def}}`,
    cpp: `
{def}bool walk(int r, int c) {
{bounds}    if (!inside(r, c) || grid[r][c] == '#' || seen[r][c]) return false;
{exit}    if (grid[r][c] == 'E') return true;
{mark}    seen[r][c] = true; path.push_back({r, c});
{try}    for (auto [dr, dc] : vector<pair<int,int>>{{0, 1}, {1, 0}, {0, -1}, {-1, 0}})
{try}        if (walk(r + dr, c + dc)) return true;
{back}    path.pop_back();
{back}    return false;
{def}}`,
  },
  trace: (grid) => {
    const r = new Recorder();
    const R = grid.length;
    const C = grid[0].length;
    const seen = new Set<string>();
    const dead = new Set<string>();
    const path: [number, number][] = [];
    let start: [number, number] = [0, 0];
    grid.forEach((row, i) =>
      row.split("").forEach((ch, j) => ch === "S" && (start = [i, j])),
    );
    const view = (
      cur?: [number, number],
      extra: GridVisual["marks"] = {},
    ): GridVisual => {
      const marks: GridVisual["marks"] = {};
      grid.forEach((row, i) =>
        row
          .split("")
          .forEach((ch, j) => ch === "#" && (marks[`${i},${j}`] = "wall")),
      );
      dead.forEach((k) => (marks[k] = "dim"));
      path.forEach(([i, j]) => (marks[`${i},${j}`] = "path"));
      if (cur) marks[`${cur[0]},${cur[1]}`] = "active";
      return {
        kind: "grid",
        cells: grid.map((row) =>
          row.split("").map((ch) => (ch === "S" || ch === "E" ? ch : null)),
        ),
        marks: { ...marks, ...extra },
        side: [{ label: "path length", value: `${path.length}` }],
      };
    };
    r.push({
      title: "Find a way out",
      kind: "idea",
      line: "def",
      text: "From each cell try right, down, left, up in that order. Blue cells are the current path. If every direction fails, mark the cell as a dead end (grey) and step back.",
      visual: view(),
    });
    let asked = false;
    const walk = (i: number, j: number, depth: number): boolean => {
      if (
        i < 0 ||
        j < 0 ||
        i >= R ||
        j >= C ||
        grid[i][j] === "#" ||
        seen.has(`${i},${j}`)
      )
        return false;
      if (grid[i][j] === "E") {
        r.push({
          title: "Exit!",
          kind: "step",
          line: "exit",
          text: `Reached E at (${i}, ${j}).`,
          visual: view(undefined, { [`${i},${j}`]: "found" }),
        });
        return true;
      }
      seen.add(`${i},${j}`);
      path.push([i, j]);
      r.push({
        title: `Step to (${i}, ${j})`,
        kind: "step",
        line: "mark",
        text:
          depth === 0
            ? "Start here."
            : "Mark it visited and add it to the path.",
        visual: view([i, j]),
        predict:
          depth === 0
            ? ask(
                "Which direction does the walk try first from S?",
                "Right",
                ["Down", "Up", "Left"],
                "The code lists directions as right, down, left, up, so right is always tried first.",
              )
            : undefined,
      });
      for (const [di, dj] of [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ]) {
        if (walk(i + di, j + dj, depth + 1)) return true;
      }
      path.pop();
      dead.add(`${i},${j}`);
      const predict = !asked
        ? ((asked = true),
          ask(
            `(${i}, ${j}) has no unvisited open neighbour. What now?`,
            "Step back to the previous cell",
            ["Jump to the exit", "Start over from S"],
            "Backtracking: retreat one step and try that cell's remaining directions.",
          ))
        : undefined;
      r.push({
        title: `Dead end at (${i}, ${j})`,
        kind: "step",
        line: "back",
        text: "Every direction is a wall, the edge, or already visited. Retreat.",
        visual: view(path[path.length - 1], { [`${i},${j}`]: "swap" }),
        predict,
      });
      return false;
    };
    const ok = walk(start[0], start[1], 0);
    r.push({
      title: ok ? `Escaped in ${path.length} steps` : "No way out",
      kind: "result",
      line: ok ? "exit" : "back",
      text: ok
        ? `The blue path leads from S to E. Grey cells were explored and abandoned. DFS finds a path, but not always the shortest; BFS would guarantee that.`
        : "Every reachable cell was tried. The exit is walled off.",
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "Try each direction; recurse; undo on failure.",
    "Mark visited cells so you never loop.",
    "DFS finds a path; BFS finds the shortest path.",
  ],
  practice: ["Word Search", "Path with Maximum Gold"],
};
export default lesson;
