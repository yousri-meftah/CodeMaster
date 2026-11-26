import type { ArrayVisual, Lesson } from "../types";
import { ask, isSorted, numberListInput, Recorder } from "./helpers";

const lesson: Lesson<number[]> = {
  slug: "quick-sort",
  chapter: "searching-sorting",
  title: "Quick sort",
  tagline:
    "Pick a pivot, put smaller values left and larger right, then sort each side.",
  minutes: 8,
  level: "Intermediate",
  complexity: {
    time: "O(n log n) average, O(n²) worst",
    space: "O(log n) stack",
    note: "A random pivot makes the worst case very unlikely.",
  },
  input: numberListInput(
    "Values",
    [7, 2, 9, 4, 3, 8, 6],
    [
      { label: "Seven values", value: [7, 2, 9, 4, 3, 8, 6] },
      { label: "Already sorted (bad pivot)", value: [1, 2, 3, 4, 5, 6] },
    ],
    { min: 3, max: 9 },
  ),
  code: {
    python: `
{def}def quick_sort(a, lo, hi):
{base}    if lo >= hi: return
{pivot}    p = a[hi]; i = lo                  # last value is the pivot
{scan}    for j in range(lo, hi):
{move}        if a[j] < p: a[i], a[j] = a[j], a[i]; i += 1
{place}    a[i], a[hi] = a[hi], a[i]          # pivot lands in its final spot
{rec}    quick_sort(a, lo, i - 1); quick_sort(a, i + 1, hi)`,
    javascript: `
{def}function quickSort(a, lo, hi) {
{base}  if (lo >= hi) return;
{pivot}  const p = a[hi]; let i = lo;
{scan}  for (let j = lo; j < hi; j++)
{move}    if (a[j] < p) { [a[i], a[j]] = [a[j], a[i]]; i++; }
{place}  [a[i], a[hi]] = [a[hi], a[i]];
{rec}  quickSort(a, lo, i - 1); quickSort(a, i + 1, hi);
{def}}`,
    java: `
{def}void quickSort(int[] a, int lo, int hi) {
{base}    if (lo >= hi) return;
{pivot}    int p = a[hi], i = lo;
{scan}    for (int j = lo; j < hi; j++)
{move}        if (a[j] < p) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; }
{place}    int t = a[i]; a[i] = a[hi]; a[hi] = t;
{rec}    quickSort(a, lo, i - 1); quickSort(a, i + 1, hi);
{def}}`,
    cpp: `
{def}void quickSort(vector<int>& a, int lo, int hi) {
{base}    if (lo >= hi) return;
{pivot}    int p = a[hi], i = lo;
{scan}    for (int j = lo; j < hi; j++)
{move}        if (a[j] < p) swap(a[i++], a[j]);
{place}    swap(a[i], a[hi]);
{rec}    quickSort(a, lo, i - 1); quickSort(a, i + 1, hi);
{def}}`,
  },
  trace: (input) => {
    const r = new Recorder();
    let items = input.map((v, i) => ({ id: i, value: v }));
    const done = new Set<number>();
    const view = (
      lo: number,
      hi: number,
      marks: ArrayVisual["marks"] = {},
      pointers: ArrayVisual["pointers"] = [],
    ): ArrayVisual => ({
      kind: "array",
      mode: "bars",
      items: [...items],
      range: [lo, hi],
      marks: {
        ...Object.fromEntries([...done].map((d) => [d, "sorted" as const])),
        ...marks,
      },
      pointers,
    });
    const swap = (x: number, y: number) => {
      const t = items[x];
      items[x] = items[y];
      items[y] = t;
      items = [...items];
    };
    r.push({
      title: "Divide around a pivot",
      kind: "idea",
      line: "def",
      text: "Choose a pivot (here: the last value of the range). Move everything smaller to its left. The pivot then sits exactly where it belongs, and each side is sorted the same way.",
      visual: view(0, items.length - 1),
    });
    let depth = 0;
    const qs = (lo: number, hi: number) => {
      if (lo > hi) return;
      if (lo === hi) {
        done.add(lo);
        return;
      }
      depth++;
      const p = items[hi].value;
      r.push({
        title: `Pivot ${p} for [${lo}..${hi}]`,
        kind: "step",
        line: "pivot",
        text: `Partition indices ${lo} to ${hi} around ${p}. i marks where the next smaller value goes.`,
        visual: view(lo, hi, { [hi]: "pivot" }, [
          { label: "i", index: lo, tone: "primary" },
        ]),
      });
      let i = lo;
      for (let j = lo; j < hi; j++) {
        if (items[j].value < p) {
          if (i !== j) swap(i, j);
          i++;
        }
      }
      const smaller = items.slice(lo, i).map((x) => x.value);
      const bigger = items.slice(i, hi).map((x) => x.value);
      r.push({
        title: "Partitioned",
        kind: "step",
        line: "move",
        text: `Values smaller than ${p} (${smaller.join(", ") || "none"}) were moved to the left. ${bigger.join(", ") || "Nothing"} ${bigger.length === 1 ? "stays" : "stay"} on the right.`,
        visual: view(
          lo,
          hi,
          {
            [hi]: "pivot",
            ...Object.fromEntries(
              smaller.map((_, k) => [lo + k, "active" as const]),
            ),
          },
          [{ label: "i", index: i, tone: "primary" }],
        ),
      });
      const predict =
        depth === 1
          ? r.maybeAsk(1, () =>
              ask(
                `${smaller.length} value${smaller.length === 1 ? " is" : "s are"} smaller than pivot ${p}. At which index does ${p} end up?`,
                `${i}`,
                [`${hi}`, `${Math.max(lo, i - 1)}`, `${i + 1}`].filter(
                  (x) => x !== `${i}`,
                ),
                `Exactly ${smaller.length} value${smaller.length === 1 ? "" : "s"} must sit before it, so index ${lo} + ${smaller.length} = ${i}.`,
              ),
            )
          : undefined;
      if (predict)
        r.push({
          title: `Where does ${p} go?`,
          kind: "step",
          line: "place",
          text: "Swap the pivot with the first larger value.",
          visual: view(lo, hi, { [hi]: "pivot" }, [
            { label: "i", index: i, tone: "primary" },
          ]),
          predict,
        });
      swap(i, hi);
      done.add(i);
      r.push({
        title: `${p} is final at index ${i}`,
        kind: "step",
        line: "place",
        text: `Left of it: all smaller. Right: all larger or equal. Now sort [${lo}..${i - 1}] and [${i + 1}..${hi}] separately.`,
        visual: view(lo, hi, { [i]: "found" }),
      });
      qs(lo, i - 1);
      qs(i + 1, hi);
    };
    qs(0, items.length - 1);
    for (let k = 0; k < items.length; k++) done.add(k);
    r.push({
      title: "Sorted",
      kind: "result",
      line: "rec",
      text: `[${items.map((x) => x.value).join(", ")}]. Good pivots split ranges roughly in half, giving O(n log n). A sorted input with a last-value pivot splits 0 / n−1 every time, which is the O(n²) worst case.`,
      visual: view(0, items.length - 1),
    });
    return r.frames;
  },
  legend: {
    pivot: "Pivot",
    active: "Smaller than pivot",
    found: "Pivot placed",
    sorted: "Final",
  },
  verify: (_i, frames) => {
    const v = frames[frames.length - 1].visual;
    return v.kind === "array" && isSorted(v.items.map((x) => x.value))
      ? null
      : "not sorted";
  },
  takeaways: [
    "Partition: smaller left, pivot in the middle, larger right.",
    "The pivot's final position is fixed after one partition.",
    "Average O(n log n), in place; random pivots avoid the O(n²) trap.",
  ],
  practice: ["Sort an Array", "Kth Largest Element in an Array"],
};
export default lesson;
