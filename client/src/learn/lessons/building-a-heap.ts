import type { Lesson } from "../types";
import { ask, numberListInput, Recorder, vars } from "./helpers";
import { heapVisual } from "./tree-utils";

const lesson: Lesson<number[]> = {
  slug: "building-a-heap",
  chapter: "heaps",
  title: "Building a heap in O(n)",
  tagline:
    "Sift down from the last parent to the root, and the whole array becomes a heap.",
  minutes: 6,
  level: "Intermediate",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    note: "Most nodes are near the bottom and barely move.",
  },
  input: numberListInput(
    "Values",
    [9, 4, 7, 1, 8, 2, 6, 3],
    [
      { label: "Mixed", value: [9, 4, 7, 1, 8, 2, 6, 3] },
      { label: "Reversed", value: [7, 6, 5, 4, 3, 2, 1] },
      { label: "Already a heap", value: [1, 3, 2, 7, 4, 5] },
    ],
    { min: 3, max: 10 },
  ),
  code: {
    python: `
{def}def heapify(a):
{loop}    for i in range(len(a) // 2 - 1, -1, -1):   # last parent → root
{down}        sift_down(a, i)
{sift}def sift_down(a, i):
{sift}    while True:
{pick}        c = smallest of i, 2i+1, 2i+2 (that exist)
{stop}        if c == i: return
{swap}        a[i], a[c] = a[c], a[i]; i = c`,
    javascript: `
{def}function heapify(a) {
{loop}  for (let i = (a.length >> 1) - 1; i >= 0; i--)
{down}    siftDown(a, i);
{def}}
{sift}function siftDown(a, i) {
{sift}  for (;;) {
{pick}    const c = smallestOf(a, i, 2 * i + 1, 2 * i + 2);
{stop}    if (c === i) return;
{swap}    [a[i], a[c]] = [a[c], a[i]]; i = c;
{sift}  }
{sift}}`,
    java: `
{def}void heapify(int[] a) {
{loop}    for (int i = a.length / 2 - 1; i >= 0; i--)
{down}        siftDown(a, i);
{def}}
{sift}void siftDown(int[] a, int i) {
{sift}    while (true) {
{pick}        int c = smallestOf(a, i, 2 * i + 1, 2 * i + 2);
{stop}        if (c == i) return;
{swap}        int t = a[i]; a[i] = a[c]; a[c] = t; i = c;
{sift}    }
{sift}}`,
    cpp: `
{def}void heapify(vector<int>& a) {
{loop}    for (int i = a.size() / 2 - 1; i >= 0; i--)
{down}        siftDown(a, i);
{def}}
{sift}void siftDown(vector<int>& a, int i) {
{sift}    while (true) {
{pick}        int c = smallestOf(a, i, 2 * i + 1, 2 * i + 2);
{stop}        if (c == i) return;
{swap}        swap(a[i], a[c]); i = c;
{sift}    }
{sift}}`,
  },
  trace: (input) => {
    const r = new Recorder();
    const a = [...input];
    const ids = a.map((_, i) => `v${i}`);
    const n = a.length;
    const settled = new Set<number>();
    const view = (
      marks: Record<number, "active" | "compare" | "found" | "sorted"> = {},
    ) =>
      heapVisual(a, {
        ids: [...ids],
        marks: {
          ...Object.fromEntries(
            [...settled].map((i) => [i, "sorted" as const]),
          ),
          ...marks,
        },
      });
    for (let i = Math.floor(n / 2); i < n; i++) settled.add(i);
    r.push({
      title: "Leaves are already heaps",
      kind: "idea",
      line: "def",
      text: `Indices ${Math.floor(n / 2)} to ${n - 1} are leaves: a single node is a valid heap. So start at the last parent, index ${Math.floor(n / 2) - 1}, and walk backwards to the root.`,
      visual: view(),
    });
    for (let start = Math.floor(n / 2) - 1; start >= 0; start--) {
      let i = start;
      const kidsNow = [2 * i + 1, 2 * i + 2].filter((x) => x < n);
      const moves = kidsNow.some((x) => a[x] < a[i]);
      r.push({
        title: `Fix subtree at ${a[i]}`,
        kind: "step",
        line: "loop",
        text: `Both children of index ${i} are already heaps. Sift ${a[i]} down until it fits.`,
        visual: view({ [i]: "active" }),
        vars: vars({ i }),
        predict: r.maybeAsk(1, () =>
          ask(
            `${a[i]} has children ${kidsNow.map((x) => a[x]).join(" and ")}. Does it need to move down?`,
            moves ? "Yes" : "No",
            [moves ? "No" : "Yes"],
            moves
              ? "A child is smaller, so the heap rule is broken here."
              : `${a[i]} is already ≤ its children.`,
            start,
          ),
        ),
      });
      for (;;) {
        let c = i;
        const L = 2 * i + 1;
        const R = L + 1;
        if (L < n && a[L] < a[c]) c = L;
        if (R < n && a[R] < a[c]) c = R;
        if (c === i) {
          r.push({
            title: `${a[i]} stays`,
            kind: "step",
            line: "stop",
            text: `${a[i]} is ≤ its children${L < n ? "" : " (it has none)"}. This subtree is a heap.`,
            visual: view({ [i]: "found" }),
          });
          break;
        }
        const kids = [L, R].filter((x) => x < n);
        r.push({
          title: `${a[i]} > ${a[c]}`,
          kind: "step",
          line: "swap",
          text: `The smallest of ${[i, ...kids].map((x) => a[x]).join(", ")} is ${a[c]}. Swap it up.`,
          visual: view({ [i]: "active", [c]: "compare" }),
        });
        [a[i], a[c]] = [a[c], a[i]];
        [ids[i], ids[c]] = [ids[c], ids[i]];
        i = c;
      }
      for (let k = start; k < n; k++) settled.add(k);
    }
    r.push({
      title: "A valid heap",
      kind: "result",
      line: "def",
      text: `Array is now [${a.join(", ")}]; the minimum ${a[0]} is at the root. Half the nodes never moved and most others moved one level, which adds up to O(n), faster than n pushes at O(n log n).`,
      visual: view(),
    });
    return r.frames;
  },
  verify: (_i, frames) => {
    const v = frames[frames.length - 1].visual;
    if (v.kind !== "tree" || !v.array) return "no array";
    const a = v.array.items.map(Number);
    return a.every((x, i) => i === 0 || a[(i - 1) >> 1] <= x)
      ? null
      : "not a heap";
  },
  takeaways: [
    "Leaves are heaps already; start at the last parent.",
    "Sift each parent down, moving backwards to the root.",
    "Total work is O(n), not O(n log n).",
  ],
  practice: ["Kth Largest Element in an Array"],
};
export default lesson;
