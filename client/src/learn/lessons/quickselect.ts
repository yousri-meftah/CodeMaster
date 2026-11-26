import type { ArrayVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

type In = { values: number[]; k: number };

const lesson: Lesson<In> = {
  slug: "quickselect",
  chapter: "searching-sorting",
  title: "Quickselect",
  tagline:
    "Find the k-th smallest by partitioning, but only chase the side that holds it.",
  minutes: 6,
  level: "Intermediate",
  complexity: {
    time: "O(n) average",
    space: "O(1)",
    note: "O(n²) worst case, like quick sort.",
  },
  input: presetInput("Question", "Which order statistic to find.", [
    { label: "3rd smallest", value: { values: [7, 2, 9, 4, 3, 8, 6], k: 3 } },
    { label: "Median of 7", value: { values: [12, 5, 18, 1, 9, 15, 7], k: 4 } },
    { label: "Largest", value: { values: [4, 11, 6, 2, 8], k: 5 } },
  ]),
  code: {
    python: `
{def}def quickselect(a, k):                 # k-th smallest, 1-based
{init}    lo, hi = 0, len(a) - 1
{loop}    while True:
{part}        p = partition(a, lo, hi)          # pivot lands at index p
{hit}        if p == k - 1: return a[p]
{left}        if k - 1 < p: hi = p - 1          # answer is on the left
{right}        else: lo = p + 1                  # answer is on the right`,
    javascript: `
{def}function quickselect(a, k) {
{init}  let lo = 0, hi = a.length - 1;
{loop}  for (;;) {
{part}    const p = partition(a, lo, hi);
{hit}    if (p === k - 1) return a[p];
{left}    if (k - 1 < p) hi = p - 1;
{right}    else lo = p + 1;
{loop}  }
{def}}`,
    java: `
{def}int quickselect(int[] a, int k) {
{init}    int lo = 0, hi = a.length - 1;
{loop}    while (true) {
{part}        int p = partition(a, lo, hi);
{hit}        if (p == k - 1) return a[p];
{left}        if (k - 1 < p) hi = p - 1;
{right}        else lo = p + 1;
{loop}    }
{def}}`,
    cpp: `
{def}int quickselect(vector<int>& a, int k) {
{init}    int lo = 0, hi = a.size() - 1;
{loop}    while (true) {
{part}        int p = partition(a, lo, hi);
{hit}        if (p == k - 1) return a[p];
{left}        if (k - 1 < p) hi = p - 1;
{right}        else lo = p + 1;
{loop}    }
{def}}`,
  },
  trace: ({ values, k }) => {
    const r = new Recorder();
    let items = values.map((v, i) => ({ id: i, value: v }));
    const view = (
      lo: number,
      hi: number,
      marks: ArrayVisual["marks"] = {},
    ): ArrayVisual => ({
      kind: "array",
      mode: "bars",
      items: [...items],
      range: [lo, hi],
      marks,
      pointers: [{ label: `k-1 = ${k - 1}`, index: k - 1, tone: "accent" }],
    });
    r.push({
      title: `Find the ${k}${k === 1 ? "st" : k === 2 ? "nd" : k === 3 ? "rd" : "th"} smallest`,
      kind: "idea",
      line: "def",
      text: `In sorted order, the answer would sit at index ${k - 1}. Partition like quick sort; the pivot lands at its true index. If that is not ${k - 1}, throw away the side that cannot contain it.`,
      visual: view(0, values.length - 1),
    });
    let lo = 0;
    let hi = values.length - 1;
    let round = 0;
    for (;;) {
      const piv = items[hi].value;
      let i = lo;
      for (let j = lo; j < hi; j++)
        if (items[j].value < piv) {
          [items[i], items[j]] = [items[j], items[i]];
          i++;
        }
      [items[i], items[hi]] = [items[hi], items[i]];
      items = [...items];
      round++;
      r.push({
        title: `Pivot ${piv} → index ${i}`,
        kind: "step",
        line: "part",
        text: `Partition [${lo}..${hi}] around ${piv}. It lands at index ${i}.`,
        visual: view(lo, hi, { [i]: "found" }),
      });
      if (i === k - 1) {
        r.push({
          title: `Answer: ${piv}`,
          kind: "result",
          line: "hit",
          text: `The pivot landed exactly at index ${k - 1}, so ${piv} is the ${k}-th smallest. Unlike sorting, we only ever recursed into one side: about n + n/2 + n/4 + ... ≈ 2n steps.`,
          visual: view(i, i, { [i]: "found" }),
        });
        return r.frames;
      }
      const goLeft = k - 1 < i;
      r.push({
        title: goLeft ? "Answer is on the left" : "Answer is on the right",
        kind: "step",
        line: goLeft ? "left" : "right",
        text: `${k - 1} ${goLeft ? "<" : ">"} ${i}, so keep only [${goLeft ? lo : i + 1}..${goLeft ? i - 1 : hi}] and ignore the rest forever.`,
        visual: view(goLeft ? lo : i + 1, goLeft ? i - 1 : hi, {
          [i]: "found",
        }),
        predict:
          round === 1
            ? r.maybeAsk(1, () =>
                ask(
                  `The pivot landed at ${i}, we want index ${k - 1}. Which side do we keep?`,
                  goLeft ? "Left side" : "Right side",
                  [goLeft ? "Right side" : "Left side", "Both sides"],
                  `Everything left of the pivot is smaller, everything right is larger. Index ${k - 1} is on the ${goLeft ? "left" : "right"}.`,
                ),
              )
            : undefined,
      });
      if (goLeft) hi = i - 1;
      else lo = i + 1;
      if (lo === hi) {
        r.push({
          title: `Answer: ${items[lo].value}`,
          kind: "result",
          line: "hit",
          text: `Only index ${lo} is left, so ${items[lo].value} is the ${k}-th smallest. Each round discarded part of the array; we never sorted the rest.`,
          visual: view(lo, lo, { [lo]: "found" }),
        });
        return r.frames;
      }
    }
  },
  verify: ({ values, k }, frames) =>
    frames[frames.length - 1].title ===
    `Answer: ${[...values].sort((a, b) => a - b)[k - 1]}`
      ? null
      : "wrong answer",
  takeaways: [
    "Partition, then recurse into only one side.",
    "Average O(n): much faster than sorting for one order statistic.",
    "Use it for medians and k-th largest/smallest.",
  ],
  practice: ["Kth Largest Element in an Array"],
};
export default lesson;
