import type { Lesson, TreeVisual } from "../types";
import { ask, numberListInput, Recorder, vars } from "./helpers";

type Seg = { id: string; lo: number; hi: number; depth: number; x: number };

const lesson: Lesson<number[]> = {
  slug: "divide-and-conquer",
  chapter: "foundations",
  title: "Divide and conquer",
  tagline: "Split a problem in halves, solve the halves, combine the answers.",
  minutes: 5,
  level: "Beginner",
  complexity: {
    time: "O(n)",
    space: "O(log n)",
    note: "For finding a maximum. Merge sort uses the same shape.",
  },
  input: numberListInput(
    "Numbers",
    [14, 3, 27, 8, 19, 5, 22, 11],
    [
      { label: "8 numbers", value: [14, 3, 27, 8, 19, 5, 22, 11] },
      { label: "5 numbers", value: [6, 41, 17, 9, 30] },
    ],
    { min: 2, max: 8 },
  ),
  code: {
    python: `
{def}def max_of(a, lo, hi):
{base}    if lo == hi: return a[lo]
{split}    mid = (lo + hi) // 2
{split}    left = max_of(a, lo, mid)
{split}    right = max_of(a, mid + 1, hi)
{combine}    return max(left, right)`,
    javascript: `
{def}function maxOf(a, lo, hi) {
{base}  if (lo === hi) return a[lo];
{split}  const mid = Math.floor((lo + hi) / 2);
{split}  const left = maxOf(a, lo, mid);
{split}  const right = maxOf(a, mid + 1, hi);
{combine}  return Math.max(left, right);
{def}}`,
    java: `
{def}int maxOf(int[] a, int lo, int hi) {
{base}    if (lo == hi) return a[lo];
{split}    int mid = (lo + hi) / 2;
{split}    int left = maxOf(a, lo, mid);
{split}    int right = maxOf(a, mid + 1, hi);
{combine}    return Math.max(left, right);
{def}}`,
    cpp: `
{def}int maxOf(const vector<int>& a, int lo, int hi) {
{base}    if (lo == hi) return a[lo];
{split}    int mid = (lo + hi) / 2;
{split}    int left = maxOf(a, lo, mid);
{split}    int right = maxOf(a, mid + 1, hi);
{combine}    return max(left, right);
{def}}`,
  },
  trace: (a) => {
    const r = new Recorder();
    const n = a.length;
    const segs: Seg[] = [];
    const edges: [string, string][] = [];
    const build = (lo: number, hi: number, depth: number, parent?: string) => {
      const id = `${lo}-${hi}`;
      segs.push({ id, lo, hi, depth, x: ((lo + hi + 1) / 2 / n) * 92 + 4 });
      if (parent) edges.push([parent, id]);
      if (lo === hi) return;
      const mid = Math.floor((lo + hi) / 2);
      build(lo, mid, depth + 1, id);
      build(mid + 1, hi, depth + 1, id);
    };
    build(0, n - 1, 0);
    const maxDepth = Math.max(...segs.map((s) => s.depth));
    const height = 12 + maxDepth * 16;
    const answers: Record<string, number> = {};
    const shown = new Set<string>();
    const view = (marks: TreeVisual["marks"]): TreeVisual => ({
      kind: "tree",
      height,
      nodes: segs
        .filter((s) => shown.has(s.id))
        .map((s) => ({
          id: s.id,
          label:
            answers[s.id] !== undefined
              ? `${answers[s.id]}`
              : s.lo === s.hi
                ? `${a[s.lo]}`
                : "?",
          x: s.x,
          y: 6 + s.depth * 16,
          sub: s.lo === s.hi ? `[${s.lo}]` : `[${s.lo}..${s.hi}]`,
        })),
      edges: edges.filter(([p, c]) => shown.has(p) && shown.has(c)),
      marks,
      array: { label: "input", items: a.map(String) },
    });
    shown.add(`0-${n - 1}`);
    r.push({
      title: "One big problem",
      kind: "idea",
      line: "def",
      text: `Find the largest of ${n} numbers. Instead of scanning, we split the range in two, find each half's maximum, and keep the bigger one. Each "?" is a sub-problem not solved yet.`,
      visual: view({}),
    });
    let asked = false;
    const solve = (lo: number, hi: number): number => {
      const id = `${lo}-${hi}`;
      if (lo === hi) {
        answers[id] = a[lo];
        r.push({
          title: `Base case [${lo}]`,
          kind: "step",
          line: "base",
          text: `A range with one number is trivially solved: its max is ${a[lo]}.`,
          visual: view({ [id]: "found" }),
          vars: vars({ lo, hi, result: a[lo] }),
        });
        return a[lo];
      }
      const mid = Math.floor((lo + hi) / 2);
      shown.add(`${lo}-${mid}`);
      shown.add(`${mid + 1}-${hi}`);
      r.push({
        title: `Split [${lo}..${hi}]`,
        kind: "step",
        line: "split",
        text: `Cut at index ${mid}: left [${lo}..${mid}] and right [${mid + 1}..${hi}].`,
        visual: view({ [id]: "active" }),
        vars: vars({ lo, mid, hi }),
      });
      const L = solve(lo, mid);
      const R = solve(mid + 1, hi);
      const best = Math.max(L, R);
      const predict =
        !asked && hi - lo >= 1 && L !== R
          ? ask(
              `Left half's max is ${L}, right half's is ${R}. What is the max of [${lo}..${hi}]?`,
              `${best}`,
              [`${Math.min(L, R)}`, `${L + R}`],
              "Combining is just picking the larger of the two answers.",
            )
          : undefined;
      if (predict) asked = true;
      r.push({
        title: `Combine [${lo}..${hi}]`,
        kind: "step",
        line: "combine",
        text: predict
          ? `Both halves are solved: ${L} and ${R}. Combine them.`
          : `max(${L}, ${R}) = ${best}.`,
        visual: view({
          [id]: "compare",
          [`${lo}-${mid}`]: "sorted",
          [`${mid + 1}-${hi}`]: "sorted",
        }),
        vars: vars({ left: L, right: R }),
        predict,
      });
      answers[id] = best;
      return best;
    };
    const best = solve(0, n - 1);
    r.push({
      title: `Maximum is ${best}`,
      kind: "result",
      line: "combine",
      text: `The answer bubbled up from the leaves to the root. The tree has about log₂ ${n} levels; the total work is still O(n) because every number is a leaf once.`,
      visual: view({ [`0-${n - 1}`]: "found" }),
      vars: vars({ result: best }),
    });
    return r.frames;
  },
  verify: (a, frames) =>
    frames[frames.length - 1].title === `Maximum is ${Math.max(...a)}`
      ? null
      : "wrong max",
  takeaways: [
    "Divide: split into smaller sub-problems of the same kind.",
    "Conquer: solve them (recursively, down to base cases).",
    "Combine: merge the sub-answers. Merge sort and quick sort follow this pattern.",
  ],
  practice: ["Max Consecutive Ones", "Relative Ranks"],
};
export default lesson;
