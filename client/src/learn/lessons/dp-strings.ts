import type { GridVisual } from "../types";

/** Shared 2D table view for string DP (LCS, edit distance). */
export const stringTable = (
  a: string,
  b: string,
  dp: (number | null)[][],
  extra: GridVisual["marks"] = {},
  title?: string,
): GridVisual => {
  const marks: GridVisual["marks"] = {};
  dp.forEach((row, i) =>
    row.forEach((v, j) => v !== null && (marks[`${i},${j}`] = "sorted")),
  );
  return {
    kind: "grid",
    cells: dp.map((row) => [...row]),
    rowLabels: ["∅", ...a.split("")],
    colLabels: ["∅", ...b.split("")],
    marks: { ...marks, ...extra },
    title,
  };
};
