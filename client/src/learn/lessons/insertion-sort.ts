import type { ArrayItem, CellMark, Frame, Lesson } from "../types";
import { parseNumberList, toItems } from "./parse";

const lesson: Lesson<number[]> = {
  slug: "insertion-sort",
  chapter: "searching-sorting",
  title: "Insertion Sort",
  tagline:
    "Grow a sorted prefix one item at a time, like sorting a hand of cards.",
  minutes: 5,
  level: "Beginner",
  complexity: {
    time: "O(n²)",
    space: "O(1)",
    note: "O(n) when the input is already almost sorted.",
  },
  input: {
    label: "Numbers to sort",
    hint: "2 to 10 whole numbers from 1 to 99, separated by commas.",
    defaultValue: [42, 17, 63, 8, 29, 51, 12],
    presets: [
      { label: "Shuffled", value: [42, 17, 63, 8, 29, 51, 12] },
      { label: "Almost sorted", value: [5, 12, 18, 9, 24, 31, 40] },
      { label: "Reversed", value: [70, 58, 44, 31, 20, 9] },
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
{def}def insertion_sort(a):
{outer}    for i in range(1, len(a)):
{inner}        j = i
{cmp}        while j > 0 and a[j - 1] > a[j]:
{swap}            a[j - 1], a[j] = a[j], a[j - 1]
{swap}            j -= 1
{done}    return a`,
    javascript: `
{def}function insertionSort(a) {
{outer}  for (let i = 1; i < a.length; i++) {
{inner}    let j = i;
{cmp}    while (j > 0 && a[j - 1] > a[j]) {
{swap}      [a[j - 1], a[j]] = [a[j], a[j - 1]];
{swap}      j--;
{cmp}    }
{outer}  }
{done}  return a;
{def}}`,
    java: `
{def}void insertionSort(int[] a) {
{outer}    for (int i = 1; i < a.length; i++) {
{inner}        int j = i;
{cmp}        while (j > 0 && a[j - 1] > a[j]) {
{swap}            int t = a[j]; a[j] = a[j - 1]; a[j - 1] = t;
{swap}            j--;
{cmp}        }
{outer}    }
{done}    // a is now sorted in place
{def}}`,
    cpp: `
{def}void insertionSort(vector<int>& a) {
{outer}    for (int i = 1; i < (int)a.size(); i++) {
{inner}        int j = i;
{cmp}        while (j > 0 && a[j - 1] > a[j]) {
{swap}            swap(a[j - 1], a[j]);
{swap}            j--;
{cmp}        }
{outer}    }
{done}    // a is now sorted in place
{def}}`,
  },
  trace: (values) => {
    let items: ArrayItem[] = toItems(values);
    const frames: Frame[] = [];
    let comparisons = 0;
    let moves = 0;
    const snap = (marks: Record<number, CellMark>, sortedUpTo: number) => {
      const all: Record<number, CellMark> = {};
      for (let k = 0; k <= sortedUpTo; k++) all[k] = "sorted";
      return {
        kind: "array" as const,
        mode: "bars" as const,
        items: [...items],
        marks: { ...all, ...marks },
      };
    };
    const stats = (extra: { name: string; value: string }[] = []) => [
      ...extra,
      { name: "comparisons", value: String(comparisons) },
      { name: "moves", value: String(moves) },
    ];

    frames.push({
      title: "One card is already sorted",
      kind: "idea",
      line: "def",
      text: "Think of the green part as the cards in your hand. A single card is trivially in order, so we start with the first item and insert the rest one by one.",
      visual: snap({}, 0),
      vars: stats(),
    });

    for (let i = 1; i < items.length; i++) {
      frames.push({
        title: `Pick up ${items[i].value}`,
        kind: "step",
        line: "outer",
        text: `Item ${i} (${items[i].value}) is the next card. It slides left until the card before it is not bigger.`,
        visual: snap({ [i]: "active" }, i - 1),
        vars: stats([{ name: "i", value: String(i) }]),
        predict:
          i === 1
            ? {
                question: `Will ${items[1].value} move left past ${items[0].value}?`,
                options: ["Yes", "No"],
                answer: items[0].value > items[1].value ? 0 : 1,
                explain: `It moves only if the left neighbour is bigger: ${items[0].value} ${items[0].value > items[1].value ? ">" : "≤"} ${items[1].value}.`,
              }
            : undefined,
      });
      let j = i;
      while (j > 0) {
        comparisons += 1;
        if (items[j - 1].value > items[j].value) {
          frames.push({
            title: `${items[j - 1].value} > ${items[j].value}: swap`,
            kind: "step",
            line: "cmp",
            text: `The card on the left is bigger, so they trade places.`,
            visual: snap({ [j - 1]: "compare", [j]: "active" }, i),
            vars: stats([
              { name: "i", value: String(i) },
              { name: "j", value: String(j) },
            ]),
          });
          const next = [...items];
          [next[j - 1], next[j]] = [next[j], next[j - 1]];
          items = next;
          moves += 1;
          j -= 1;
          frames.push({
            title: "Moved one place left",
            kind: "step",
            line: "swap",
            text: `${items[j].value} is now at index ${j}.`,
            visual: snap({ [j]: "swap" }, i),
            vars: stats([
              { name: "i", value: String(i) },
              { name: "j", value: String(j) },
            ]),
          });
        } else {
          frames.push({
            title: `${items[j - 1].value} ≤ ${items[j].value}: stop`,
            kind: "step",
            line: "cmp",
            text: `The left neighbour is not bigger, so ${items[j].value} has found its place.`,
            visual: snap({ [j - 1]: "compare", [j]: "found" }, i),
            vars: stats([
              { name: "i", value: String(i) },
              { name: "j", value: String(j) },
            ]),
          });
          break;
        }
      }
      if (j === 0) {
        frames.push({
          title: "New smallest card",
          kind: "step",
          line: "inner",
          text: `${items[0].value} reached the front: it is the smallest so far.`,
          visual: snap({ 0: "found" }, i),
          vars: stats([{ name: "i", value: String(i) }]),
        });
      }
    }

    frames.push({
      title: "Sorted",
      kind: "result",
      line: "done",
      text: `Done with ${comparisons} comparisons and ${moves} moves. Try the "Almost sorted" preset: it needs far fewer moves, which is why insertion sort is great on nearly sorted data.`,
      visual: snap({}, items.length - 1),
      vars: stats(),
      note: "Worst case (reversed input) is about n²/2 comparisons.",
    });
    return frames;
  },
  takeaways: [
    "Keeps a sorted prefix and inserts each new item into it.",
    "O(n²) in the worst case, but close to O(n) on nearly sorted input.",
    "Stable and in place: no extra array needed.",
  ],
  practice: ["Relative Ranks", "Array Partition"],
};

export default lesson;
