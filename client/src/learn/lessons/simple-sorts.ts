import type { ArrayVisual, Lesson } from "../types";
import { ask, isSorted, numberListInput, Recorder, vars } from "./helpers";

const lesson: Lesson<number[]> = {
  slug: "simple-sorts",
  chapter: "searching-sorting",
  title: "Selection and bubble sort",
  tagline:
    "Two simple quadratic sorts: pick the minimum, or let big values bubble up.",
  minutes: 6,
  level: "Beginner",
  complexity: {
    time: "O(n²)",
    space: "O(1)",
    note: "Fine for tiny inputs, too slow for big ones.",
  },
  input: numberListInput(
    "Values",
    [29, 10, 14, 37, 13],
    [
      { label: "Five values", value: [29, 10, 14, 37, 13] },
      { label: "Nearly sorted", value: [1, 2, 4, 3, 5] },
    ],
    { min: 3, max: 8 },
  ),
  code: {
    python: `
{sel}def selection_sort(a):
{sel}    for i in range(len(a)):
{find}        m = min(range(i, len(a)), key=lambda j: a[j])   # smallest left
{place}        a[i], a[m] = a[m], a[i]
{bub}def bubble_sort(a):
{pass}    for end in range(len(a) - 1, 0, -1):
{cmp}        for j in range(end):
{swap}            if a[j] > a[j + 1]: a[j], a[j + 1] = a[j + 1], a[j]`,
    javascript: `
{sel}function selectionSort(a) {
{sel}  for (let i = 0; i < a.length; i++) {
{find}    let m = i; for (let j = i + 1; j < a.length; j++) if (a[j] < a[m]) m = j;
{place}    [a[i], a[m]] = [a[m], a[i]];
{sel}  }
{sel}}
{bub}function bubbleSort(a) {
{pass}  for (let end = a.length - 1; end > 0; end--)
{cmp}    for (let j = 0; j < end; j++)
{swap}      if (a[j] > a[j + 1]) [a[j], a[j + 1]] = [a[j + 1], a[j]];
{bub}}`,
    java: `
{sel}void selectionSort(int[] a) {
{sel}    for (int i = 0; i < a.length; i++) {
{find}        int m = i; for (int j = i + 1; j < a.length; j++) if (a[j] < a[m]) m = j;
{place}        int t = a[i]; a[i] = a[m]; a[m] = t;
{sel}    }
{sel}}
{bub}void bubbleSort(int[] a) {
{pass}    for (int end = a.length - 1; end > 0; end--)
{cmp}        for (int j = 0; j < end; j++)
{swap}            if (a[j] > a[j + 1]) { int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; }
{bub}}`,
    cpp: `
{sel}void selectionSort(vector<int>& a) {
{sel}    for (size_t i = 0; i < a.size(); i++) {
{find}        size_t m = i; for (size_t j = i + 1; j < a.size(); j++) if (a[j] < a[m]) m = j;
{place}        swap(a[i], a[m]);
{sel}    }
{sel}}
{bub}void bubbleSort(vector<int>& a) {
{pass}    for (size_t end = a.size() - 1; end > 0; end--)
{cmp}        for (size_t j = 0; j < end; j++)
{swap}            if (a[j] > a[j + 1]) swap(a[j], a[j + 1]);
{bub}}`,
  },
  trace: (input) => {
    const r = new Recorder();
    let items = input.map((v, i) => ({ id: i, value: v }));
    const n = items.length;
    const view = (
      marks: ArrayVisual["marks"] = {},
      sorted: number[] = [],
      pointers: ArrayVisual["pointers"] = [],
    ): ArrayVisual => ({
      kind: "array",
      mode: "bars",
      items: [...items],
      marks: {
        ...Object.fromEntries(sorted.map((s) => [s, "sorted" as const])),
        ...marks,
      },
      pointers,
    });
    r.push({
      title: "Selection sort",
      kind: "idea",
      line: "sel",
      text: "Selection sort: find the smallest value in the unsorted part and swap it to the front. Repeat for each position.",
      visual: view(),
    });
    const sortedSel: number[] = [];
    for (let i = 0; i < n - 1; i++) {
      let m = i;
      for (let j = i + 1; j < n; j++)
        if (items[j].value < items[m].value) m = j;
      const rest = items.slice(i).map((x) => x.value);
      r.push({
        title: `Smallest from index ${i}: ${items[m].value}`,
        kind: "step",
        line: "find",
        text: `Scan ${rest.join(", ")}. The minimum is ${items[m].value} at index ${m}.`,
        visual: view(
          { [m]: "found", [i]: m === i ? "found" : "compare" },
          sortedSel,
          [{ label: "i", index: i, tone: "primary" }],
        ),
        predict:
          i === 0
            ? r.maybeAsk(1, () =>
                ask(
                  "Which value moves to index 0 first?",
                  `${items[m].value}`,
                  rest
                    .filter((v) => v !== items[m].value)
                    .slice(0, 2)
                    .map(String),
                  "Selection sort puts the overall minimum at the front first.",
                ),
              )
            : undefined,
      });
      if (m !== i) {
        const t = items[i];
        items[i] = items[m];
        items[m] = t;
        items = [...items];
      }
      sortedSel.push(i);
      r.push({
        title:
          m === i
            ? `${items[i].value} already in place`
            : `Swap into index ${i}`,
        kind: "step",
        line: "place",
        text: `Index ${i} is final: ${items[i].value}.`,
        visual: view({}, sortedSel),
      });
    }
    const afterSel = items.map((x) => x.value);
    // bubble sort on the original input, so both are shown
    items = input.map((v, i) => ({ id: i + 100, value: v }));
    r.push({
      title: "Bubble sort",
      kind: "idea",
      line: "bub",
      text: "Same input, different idea. Bubble sort compares neighbours and swaps them when they are out of order. Each pass carries the largest remaining value to the end.",
      visual: view(),
    });
    const sortedB: number[] = [];
    let swapsTotal = 0;
    for (let end = n - 1; end > 0; end--) {
      let swaps = 0;
      for (let j = 0; j < end; j++) {
        const sw = items[j].value > items[j + 1].value;
        if (sw) {
          const t = items[j];
          items[j] = items[j + 1];
          items[j + 1] = t;
          items = [...items];
          swaps++;
        }
        if (end === n - 1 && j <= 1)
          r.push({
            title: sw
              ? `Swap ${items[j + 1].value} and ${items[j].value}`
              : `${items[j].value} ≤ ${items[j + 1].value}`,
            kind: "step",
            line: sw ? "swap" : "cmp",
            text: sw
              ? `${items[j + 1].value} > ${items[j].value}, so they trade places.`
              : "Already in order; move on.",
            visual: view(
              { [j]: "compare", [j + 1]: sw ? "swap" : "compare" },
              sortedB,
            ),
          });
      }
      swapsTotal += swaps;
      sortedB.push(end);
      r.push({
        title: `Pass done: ${items[end].value} at the end`,
        kind: "step",
        line: "pass",
        text: `${swaps} swap${swaps === 1 ? "" : "s"} this pass. The largest of the unsorted part has bubbled to index ${end}.${swaps === 0 ? " No swaps means the array is already sorted; a smart version stops here." : ""}`,
        visual: view({}, sortedB),
        vars: vars({ end, swaps }),
        predict:
          end === n - 1
            ? r.maybeAsk(2, () =>
                ask(
                  "After the first full pass, which value is guaranteed to be at the end?",
                  `${items[end].value}`,
                  items
                    .slice(0, end)
                    .map((x) => `${x.value}`)
                    .slice(0, 2),
                  "The maximum wins every comparison it is part of, so it is carried all the way right.",
                ),
              )
            : undefined,
      });
      if (swaps === 0) break;
    }
    r.push({
      title: "Both sorted",
      kind: "result",
      line: "bub",
      text: `Both give [${afterSel.join(", ")}]. Each does about n²/2 comparisons, so doubling n makes them four times slower. Insertion sort is usually the better simple choice.`,
      visual: view(
        {},
        items.map((_, i) => i),
      ),
    });
    return r.frames;
  },
  verify: (input, frames) => {
    const v = frames[frames.length - 1].visual;
    return v.kind === "array" &&
      isSorted(v.items.map((x) => x.value)) &&
      v.items.length === input.length
      ? null
      : "not sorted";
  },
  takeaways: [
    "Selection: repeatedly swap the minimum to the front.",
    "Bubble: neighbours swap; the max bubbles to the end each pass.",
    "Both are O(n²); fine only for tiny arrays.",
  ],
  practice: ["Sort Colors"],
};
export default lesson;
