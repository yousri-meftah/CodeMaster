import type { ArrayVisual, Lesson } from "../types";
import { ask, numberListInput, Recorder } from "./helpers";

const lesson: Lesson<number[]> = {
  slug: "lis",
  chapter: "dp",
  title: "Longest increasing subsequence",
  tagline:
    "For each position, extend the best increasing run that ends at a smaller earlier value.",
  minutes: 7,
  level: "Intermediate",
  complexity: {
    time: "O(n²)",
    space: "O(n)",
    note: "A patience-sorting trick brings it to O(n log n).",
  },
  input: numberListInput(
    "Values",
    [3, 1, 4, 1, 5, 9, 2, 6],
    [
      { label: "Digits of pi", value: [3, 1, 4, 1, 5, 9, 2, 6] },
      { label: "Zig-zag", value: [5, 1, 6, 2, 7, 3, 8] },
    ],
    { min: 3, max: 9 },
  ),
  code: {
    python: `
{init}best = [1] * n                     # best[i]: longest run ending at i
{loop}for i in range(n):
{scan}    for j in range(i):
{ext}        if a[j] < a[i]:
{ext}            best[i] = max(best[i], best[j] + 1)   # extend j's run with a[i]
{done}return max(best)`,
    javascript: `
{init}const best = Array(n).fill(1);
{loop}for (let i = 0; i < n; i++)
{scan}  for (let j = 0; j < i; j++)
{ext}    if (a[j] < a[i]) best[i] = Math.max(best[i], best[j] + 1);
{done}return Math.max(...best);`,
    java: `
{init}int[] best = new int[n]; Arrays.fill(best, 1);
{loop}for (int i = 0; i < n; i++)
{scan}    for (int j = 0; j < i; j++)
{ext}        if (a[j] < a[i]) best[i] = Math.max(best[i], best[j] + 1);
{done}return Arrays.stream(best).max().getAsInt();`,
    cpp: `
{init}vector<int> best(n, 1);
{loop}for (int i = 0; i < n; i++)
{scan}    for (int j = 0; j < i; j++)
{ext}        if (a[j] < a[i]) best[i] = max(best[i], best[j] + 1);
{done}return *max_element(best.begin(), best.end());`,
  },
  trace: (a) => {
    const r = new Recorder();
    const n = a.length;
    const best: (number | null)[] = Array(n).fill(null);
    const from: number[] = Array(n).fill(-1);
    const items = a.map((v, i) => ({ id: i, value: v }));
    const view = (
      marks: ArrayVisual["marks"] = {},
      i?: number,
    ): ArrayVisual => ({
      kind: "array",
      mode: "bars",
      items,
      marks,
      pointers:
        i === undefined ? [] : [{ label: "i", index: i, tone: "primary" }],
      buffer: {
        label: "best run ending here",
        items: best.map((b, k) =>
          b === null ? null : { id: 500 + k, value: b },
        ),
      },
    });
    r.push({
      title: "Runs that go up",
      kind: "idea",
      line: "init",
      text: "A subsequence keeps the order but may skip values. We want the longest one that strictly increases. For each position, remember the longest increasing run that ends exactly there.",
      visual: view(),
    });
    let asked = false;
    for (let i = 0; i < n; i++) {
      const smaller = Array.from({ length: i }, (_, j) => j).filter(
        (j) => a[j] < a[i],
      );
      let b = 1;
      let f = -1;
      smaller.forEach((j) => {
        if (best[j]! + 1 > b) {
          b = best[j]! + 1;
          f = j;
        }
      });
      if (!asked && smaller.length >= 2) {
        asked = true;
        r.push({
          title: `Position ${i} (${a[i]})`,
          kind: "step",
          line: "scan",
          text: `Earlier values smaller than ${a[i]}: ${smaller.map((j) => `${a[j]} (run ${best[j]})`).join(", ")}.`,
          visual: view(
            {
              [i]: "active",
              ...Object.fromEntries(
                smaller.map((j) => [j, "compare" as const]),
              ),
            },
            i,
          ),
          predict: ask(
            `What is the longest increasing run ending at ${a[i]}?`,
            `${b}`,
            [`${smaller.length + 1}`, `${b - 1}`, `${b + 1}`].filter(
              (x) => x !== `${b}`,
            ),
            `Extend the best of them: ${best[f]} + 1 = ${b}.`,
          ),
        });
      }
      best[i] = b;
      from[i] = f;
      r.push({
        title: `best[${i}] = ${b}`,
        kind: "step",
        line: f >= 0 ? "ext" : "loop",
        text:
          f >= 0
            ? `${a[i]} extends the run ending at ${a[f]} (length ${b - 1}) to length ${b}.`
            : `Nothing before ${a[i]} is smaller, so its run is just itself: 1.`,
        visual: view(
          { [i]: "found", ...(f >= 0 ? { [f]: "compare" as const } : {}) },
          i,
        ),
      });
    }
    const L = Math.max(...(best as number[]));
    let k = best.indexOf(L);
    const seq: number[] = [];
    while (k >= 0) {
      seq.unshift(k);
      k = from[k];
    }
    r.push({
      title: `Longest: ${L}`,
      kind: "result",
      line: "done",
      text: `${seq.map((s) => a[s]).join(" < ")}. Following each 'extended from' link backwards rebuilds it. n positions × up to n checks = O(n²).`,
      visual: view(Object.fromEntries(seq.map((s) => [s, "found" as const]))),
    });
    return r.frames;
  },
  verify: (a, frames) => {
    const b = a.map(() => 1);
    for (let i = 0; i < a.length; i++)
      for (let j = 0; j < i; j++)
        if (a[j] < a[i]) b[i] = Math.max(b[i], b[j] + 1);
    return frames[frames.length - 1].title === `Longest: ${Math.max(...b)}`
      ? null
      : "wrong LIS";
  },
  legend: {
    compare: "Smaller earlier value",
    found: "In the run",
    active: "Current",
  },
  takeaways: [
    "best[i] = 1 + max best[j] over earlier smaller a[j].",
    "The answer is the max over all positions.",
    "Keep a 'came from' link to rebuild the sequence.",
  ],
  practice: ["Longest Increasing Subsequence"],
};
export default lesson;
