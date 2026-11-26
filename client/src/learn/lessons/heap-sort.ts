import type { Lesson } from "../types";
import { ask, isSorted, numberListInput, Recorder } from "./helpers";
import { heapVisual } from "./tree-utils";

const lesson: Lesson<number[]> = {
  slug: "heap-sort",
  chapter: "heaps",
  title: "Heap sort",
  tagline:
    "Build a max-heap, then keep moving the root to the end of the array.",
  minutes: 7,
  level: "Intermediate",
  complexity: {
    time: "O(n log n) always",
    space: "O(1)",
    note: "In place, but not stable.",
  },
  input: numberListInput(
    "Values",
    [4, 10, 3, 5, 1, 8],
    [
      { label: "Six values", value: [4, 10, 3, 5, 1, 8] },
      { label: "Reversed", value: [6, 5, 4, 3, 2, 1] },
    ],
    { min: 3, max: 8 },
  ),
  code: {
    python: `
{def}def heap_sort(a):
{build}    for i in range(len(a) // 2 - 1, -1, -1):
{build}        sift_down(a, i, len(a))            # max-heap
{loop}    for end in range(len(a) - 1, 0, -1):
{swap}        a[0], a[end] = a[end], a[0]          # max goes to its final spot
{down}        sift_down(a, 0, end)                 # heap shrinks by one
{done}    return a`,
    javascript: `
{def}function heapSort(a) {
{build}  for (let i = (a.length >> 1) - 1; i >= 0; i--)
{build}    siftDown(a, i, a.length);
{loop}  for (let end = a.length - 1; end > 0; end--) {
{swap}    [a[0], a[end]] = [a[end], a[0]];
{down}    siftDown(a, 0, end);
{loop}  }
{done}  return a;
{def}}`,
    java: `
{def}void heapSort(int[] a) {
{build}    for (int i = a.length / 2 - 1; i >= 0; i--)
{build}        siftDown(a, i, a.length);
{loop}    for (int end = a.length - 1; end > 0; end--) {
{swap}        int t = a[0]; a[0] = a[end]; a[end] = t;
{down}        siftDown(a, 0, end);
{loop}    }
{done}}`,
    cpp: `
{def}void heapSort(vector<int>& a) {
{build}    for (int i = a.size() / 2 - 1; i >= 0; i--)
{build}        siftDown(a, i, a.size());
{loop}    for (int end = a.size() - 1; end > 0; end--) {
{swap}        swap(a[0], a[end]);
{down}        siftDown(a, 0, end);
{loop}    }
{done}}`,
  },
  trace: (input) => {
    const r = new Recorder();
    const a = [...input];
    const ids = a.map((_, i) => `v${i}`);
    const n = a.length;
    let size = n;
    const view = (
      marks: Record<
        number,
        "active" | "compare" | "found" | "sorted" | "swap"
      > = {},
    ) => {
      const m: Record<
        number,
        "active" | "compare" | "found" | "sorted" | "swap" | "dim"
      > = {};
      for (let i = size; i < n; i++) m[i] = "sorted";
      const v = heapVisual(a.slice(0, size), {
        ids: ids.slice(0, size),
        marks: { ...marks },
      });
      v.array = {
        label: "array (green = sorted)",
        items: a.map(String),
        marks: { ...m, ...marks },
      };
      return v;
    };
    const sift = (i: number, end: number) => {
      for (;;) {
        let c = i;
        for (const j of [2 * i + 1, 2 * i + 2])
          if (j < end && a[j] > a[c]) c = j;
        if (c === i) return;
        [a[i], a[c]] = [a[c], a[i]];
        [ids[i], ids[c]] = [ids[c], ids[i]];
        i = c;
      }
    };
    r.push({
      title: "Two phases",
      kind: "idea",
      line: "def",
      text: "First turn the array into a max-heap (biggest at the root). Then repeatedly swap the root to the end of the array and shrink the heap. The array fills with sorted values from the right.",
      visual: view(),
    });
    for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n);
    r.push({
      title: "Max-heap built",
      kind: "step",
      line: "build",
      text: `Sifting every parent down (like the build-heap lesson, but with max on top) gives [${a.join(", ")}]. The largest, ${a[0]}, is at the root.`,
      visual: view({ 0: "found" }),
    });
    for (let end = n - 1; end > 0; end--) {
      const big = a[0];
      r.push({
        title: `Move ${big} to index ${end}`,
        kind: "step",
        line: "swap",
        text: `The root is the largest of what is left. Swap it with the last heap slot, index ${end}.`,
        visual: view({ 0: "swap", [end]: "compare" }),
        predict:
          end === n - 2
            ? r.maybeAsk(1, () =>
                ask(
                  `Which value goes into index ${end} next?`,
                  `${big}`,
                  [...new Set(a.slice(1, size).map(String))]
                    .filter((v) => v !== `${big}`)
                    .slice(0, 2),
                  `The root of a max-heap is the largest remaining value: ${big}.`,
                  end,
                ),
              )
            : undefined,
      });
      [a[0], a[end]] = [a[end], a[0]];
      [ids[0], ids[end]] = [ids[end], ids[0]];
      size = end;
      sift(0, end);
      r.push({
        title: `${big} is in place`,
        kind: "step",
        line: "down",
        text: `Index ${end} is final. The heap shrinks to ${end} item${end === 1 ? "" : "s"}, and sifting the new root down restores it${end > 1 ? `: ${a[0]} is now on top` : ""}.`,
        visual: view(
          end > 1 ? { [end]: "found", 0: "active" } : { [end]: "found" },
        ),
      });
    }
    size = 0;
    r.push({
      title: "Sorted",
      kind: "result",
      line: "done",
      text: `[${a.join(", ")}]. n removals × O(log n) each = O(n log n), with no extra array.`,
      visual: view(),
    });
    return r.frames;
  },
  verify: (_i, frames) => {
    const v = frames[frames.length - 1].visual;
    return v.kind === "tree" && v.array && isSorted(v.array.items.map(Number))
      ? null
      : "not sorted";
  },
  takeaways: [
    "Build a max-heap in O(n).",
    "Swap the root to the end, shrink, sift down; repeat.",
    "O(n log n) guaranteed and in place, but not stable.",
  ],
  practice: ["Sort an Array"],
};
export default lesson;
