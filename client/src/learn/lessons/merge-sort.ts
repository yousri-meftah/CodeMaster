import type { ArrayItem, CellMark, Frame, Lesson } from "../types";
import { parseNumberList, toItems } from "./parse";

const lesson: Lesson<number[]> = {
  slug: "merge-sort",
  chapter: "searching-sorting",
  title: "Merge Sort",
  tagline:
    "Split the list until pieces are trivial, then zip sorted pieces back together.",
  minutes: 7,
  level: "Intermediate",
  complexity: {
    time: "O(n log n)",
    space: "O(n)",
    note: "Same speed on every input; needs a helper array.",
  },
  input: {
    label: "Numbers to sort",
    hint: "2 to 10 whole numbers from 1 to 99, separated by commas.",
    defaultValue: [38, 27, 43, 3, 9, 82, 10, 55],
    presets: [
      { label: "8 numbers", value: [38, 27, 43, 3, 9, 82, 10, 55] },
      { label: "5 numbers", value: [14, 7, 33, 2, 21] },
      { label: "Duplicates", value: [5, 1, 5, 3, 1, 4] },
    ],
    format: (v) => v.join(", "),
    parse: (text) => {
      const r = parseNumberList(text, { min: 2, max: 10 });
      return "error" in r
        ? { error: r.error ?? "Invalid list" }
        : { value: r.value };
    },
    freeText: true,
  },
  code: {
    python: `
{def}def merge_sort(a, lo, hi):
{base}    if hi - lo < 1: return
{split}    mid = (lo + hi) // 2
{split}    merge_sort(a, lo, mid)
{split}    merge_sort(a, mid + 1, hi)
{merge}    out, i, j = [], lo, mid + 1
{cmp}    while i <= mid and j <= hi:
{take}        if a[i] <= a[j]: out.append(a[i]); i += 1
{take}        else:            out.append(a[j]); j += 1
{rest}    out += a[i:mid + 1] + a[j:hi + 1]
{copy}    a[lo:hi + 1] = out`,
    javascript: `
{def}function mergeSort(a, lo = 0, hi = a.length - 1) {
{base}  if (hi - lo < 1) return;
{split}  const mid = Math.floor((lo + hi) / 2);
{split}  mergeSort(a, lo, mid);
{split}  mergeSort(a, mid + 1, hi);
{merge}  const out = []; let i = lo, j = mid + 1;
{cmp}  while (i <= mid && j <= hi)
{take}    out.push(a[i] <= a[j] ? a[i++] : a[j++]);
{rest}  while (i <= mid) out.push(a[i++]);
{rest}  while (j <= hi) out.push(a[j++]);
{copy}  for (let k = 0; k < out.length; k++) a[lo + k] = out[k];
{def}}`,
    java: `
{def}void mergeSort(int[] a, int lo, int hi) {
{base}    if (hi - lo < 1) return;
{split}    int mid = (lo + hi) / 2;
{split}    mergeSort(a, lo, mid);
{split}    mergeSort(a, mid + 1, hi);
{merge}    int[] out = new int[hi - lo + 1]; int i = lo, j = mid + 1, k = 0;
{cmp}    while (i <= mid && j <= hi)
{take}        out[k++] = a[i] <= a[j] ? a[i++] : a[j++];
{rest}    while (i <= mid) out[k++] = a[i++];
{rest}    while (j <= hi) out[k++] = a[j++];
{copy}    System.arraycopy(out, 0, a, lo, out.length);
{def}}`,
    cpp: `
{def}void mergeSort(vector<int>& a, int lo, int hi) {
{base}    if (hi - lo < 1) return;
{split}    int mid = (lo + hi) / 2;
{split}    mergeSort(a, lo, mid);
{split}    mergeSort(a, mid + 1, hi);
{merge}    vector<int> out; int i = lo, j = mid + 1;
{cmp}    while (i <= mid && j <= hi)
{take}        out.push_back(a[i] <= a[j] ? a[i++] : a[j++]);
{rest}    while (i <= mid) out.push_back(a[i++]);
{rest}    while (j <= hi) out.push_back(a[j++]);
{copy}    copy(out.begin(), out.end(), a.begin() + lo);
{def}}`,
  },
  trace: (values) => {
    let items: ArrayItem[] = toItems(values);
    const frames: Frame[] = [];
    let comparisons = 0;
    let depth = 0;
    let askedPredict = false;

    const visual = (
      lo: number,
      hi: number,
      marks: Record<number, CellMark> = {},
      buffer?: (ArrayItem | null)[],
    ) => ({
      kind: "array" as const,
      mode: "cells" as const,
      items: [...items],
      range: [lo, hi] as [number, number],
      marks,
      buffer: buffer ? { items: buffer, label: "merged output" } : undefined,
    });
    const vars = (
      lo: number,
      hi: number,
      extra: { name: string; value: string }[] = [],
    ) => [
      { name: "range", value: `[${lo}..${hi}]` },
      { name: "depth", value: String(depth) },
      ...extra,
      { name: "comparisons", value: String(comparisons) },
    ];

    frames.push({
      title: "Divide, then conquer",
      kind: "idea",
      line: "def",
      text: "Merge sort never sorts a big list directly. It splits until every piece has one item (already sorted), then merges sorted pieces into bigger sorted pieces.",
      visual: visual(0, items.length - 1),
      vars: vars(0, items.length - 1),
    });

    const sort = (lo: number, hi: number) => {
      if (hi - lo < 1) return;
      const mid = Math.floor((lo + hi) / 2);
      frames.push({
        title: `Split [${lo}..${hi}]`,
        kind: "step",
        line: "split",
        text: `This piece has ${hi - lo + 1} items. Cut it at index ${mid} into a left half [${lo}..${mid}] and a right half [${mid + 1}..${hi}], and sort each one first.`,
        visual: visual(lo, hi, { [mid]: "pivot" }),
        vars: vars(lo, hi, [{ name: "mid", value: String(mid) }]),
      });
      depth += 1;
      sort(lo, mid);
      sort(mid + 1, hi);
      depth -= 1;

      const buffer: (ArrayItem | null)[] = Array(hi - lo + 1).fill(null);
      let i = lo;
      let j = mid + 1;
      let k = 0;
      frames.push({
        title: `Merge [${lo}..${mid}] with [${mid + 1}..${hi}]`,
        kind: "step",
        line: "merge",
        text: "Both halves are sorted now. Repeatedly take the smaller of the two front items into the output.",
        visual: visual(lo, hi, {}, [...buffer]),
        vars: vars(lo, hi),
      });
      while (i <= mid && j <= hi) {
        comparisons += 1;
        const takeLeft = items[i].value <= items[j].value;
        const predict =
          !askedPredict && hi - lo >= 3 && items[i].value !== items[j].value
            ? {
                question: `Fronts are ${items[i].value} and ${items[j].value}. Which goes to the output next?`,
                options: [String(items[i].value), String(items[j].value)],
                answer: takeLeft ? 0 : 1,
                explain:
                  "Both halves are sorted, so the smaller front item is the smallest item left overall.",
              }
            : undefined;
        if (predict) askedPredict = true;
        frames.push({
          title: `${items[i].value} vs ${items[j].value}`,
          kind: "step",
          line: "cmp",
          text: predict
            ? `Compare the front of the left half (${items[i].value}) with the front of the right half (${items[j].value}).`
            : `Take ${takeLeft ? items[i].value : items[j].value}, the smaller front item${items[i].value === items[j].value ? " (ties take the left one, which keeps the sort stable)" : ""}.`,
          visual: visual(
            lo,
            hi,
            { [i]: "compare", [j]: "compare", [takeLeft ? i : j]: "active" },
            [...buffer],
          ),
          vars: vars(lo, hi, [
            { name: "i", value: String(i) },
            { name: "j", value: String(j) },
          ]),
          predict,
        });
        buffer[k++] = takeLeft ? items[i++] : items[j++];
      }
      while (i <= mid) buffer[k++] = items[i++];
      while (j <= hi) buffer[k++] = items[j++];
      frames.push({
        title: "Copy the leftovers",
        kind: "step",
        line: "rest",
        text: "One half ran out, so whatever remains in the other half is already in order and goes straight to the output.",
        visual: visual(lo, hi, {}, [...buffer]),
        vars: vars(lo, hi),
      });
      const merged = buffer as ArrayItem[];
      items = [...items.slice(0, lo), ...merged, ...items.slice(hi + 1)];
      const marks: Record<number, CellMark> = {};
      for (let x = lo; x <= hi; x++) marks[x] = "sorted";
      frames.push({
        title: `[${lo}..${hi}] is sorted`,
        kind: "step",
        line: "copy",
        text: `The merged output is written back. This piece of ${hi - lo + 1} items is now in order.`,
        visual: visual(lo, hi, marks),
        vars: vars(lo, hi),
      });
    };

    sort(0, items.length - 1);
    const all: Record<number, CellMark> = {};
    items.forEach((_, x) => (all[x] = "found"));
    frames.push({
      title: "Fully sorted",
      kind: "result",
      line: "def",
      text: `Done with ${comparisons} comparisons. There are about log₂ n levels of splitting, and each level does about n work while merging: O(n log n).`,
      visual: { kind: "array", mode: "cells", items: [...items], marks: all },
      vars: [{ name: "comparisons", value: String(comparisons) }],
    });
    return frames;
  },
  legend: { pivot: "Split point" },
  takeaways: [
    "Split in half recursively, then merge two sorted halves in linear time.",
    "O(n log n) on every input, stable, but needs O(n) extra memory.",
    "The merge step is a classic two-pointer pattern you will reuse often.",
  ],
  practice: ["Relative Ranks", "Reshape the Matrix"],
};

export default lesson;
