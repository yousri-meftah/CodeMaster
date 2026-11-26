import type { ArrayItem, ArrayVisual, CellMark, Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { parseNumberList } from "./parse";

type Input = { values: number[]; index: number; value: number };

const lesson: Lesson<Input> = {
  slug: "arrays",
  chapter: "arrays-strings",
  title: "Arrays: insert and delete",
  tagline:
    "Reading is instant, but inserting in the middle shifts everything after it.",
  minutes: 4,
  level: "Beginner",
  complexity: { time: "O(1) read · O(n) insert/delete", space: "O(1)" },
  input: {
    label: "Values | index | new value",
    hint: "Example: 4, 8, 15, 16, 23 | 1 | 42 inserts 42 at index 1, then deletes it again.",
    defaultValue: { values: [4, 8, 15, 16, 23, 42], index: 2, value: 99 },
    presets: [
      {
        label: "Insert in the middle",
        value: { values: [4, 8, 15, 16, 23, 42], index: 2, value: 99 },
      },
      {
        label: "Insert at the front",
        value: { values: [5, 10, 20, 40], index: 0, value: 1 },
      },
      {
        label: "Insert at the end",
        value: { values: [3, 6, 9], index: 3, value: 12 },
      },
    ],
    format: (i) => `${i.values.join(", ")} | ${i.index} | ${i.value}`,
    parse: (text) => {
      const [a, b, c] = text.split("|");
      if (c === undefined) return { error: "Use: values | index | new value" };
      const list = parseNumberList(a, { min: 2, max: 9 });
      if ("error" in list) return { error: list.error ?? "Invalid list" };
      const index = Number(b.trim());
      const value = Number(c.trim());
      if (!Number.isInteger(index) || index < 0 || index > list.value.length)
        return { error: `Index must be 0 to ${list.value.length}.` };
      if (!Number.isInteger(value) || value < 1 || value > 99)
        return { error: "New value must be 1 to 99." };
      return { value: { values: list.value, index, value } };
    },
    freeText: true,
  },
  code: {
    python: `
{read}x = a[i]                       # O(1)
{insert}def insert(a, i, value):
{shift}    a.append(None)
{shift}    for k in range(len(a) - 1, i, -1):
{shift}        a[k] = a[k - 1]          # shift right
{place}    a[i] = value
{delete}def delete(a, i):
{close}    for k in range(i, len(a) - 1):
{close}        a[k] = a[k + 1]          # shift left
{close}    a.pop()`,
    javascript: `
{read}const x = a[i];                 // O(1)
{insert}function insert(a, i, value) {
{shift}  for (let k = a.length; k > i; k--)
{shift}    a[k] = a[k - 1];             // shift right
{place}  a[i] = value;
{insert}}
{delete}function remove(a, i) {
{close}  for (let k = i; k < a.length - 1; k++) a[k] = a[k + 1];
{close}  a.length--;
{delete}}`,
    java: `
{read}int x = a[i];                   // O(1)
{insert}void insert(int[] a, int size, int i, int value) {
{shift}    for (int k = size; k > i; k--)
{shift}        a[k] = a[k - 1];         // shift right
{place}    a[i] = value;
{insert}}
{delete}void delete(int[] a, int size, int i) {
{close}    for (int k = i; k < size - 1; k++) a[k] = a[k + 1];
{delete}}`,
    cpp: `
{read}int x = a[i];                   // O(1)
{insert}void insertAt(vector<int>& a, int i, int value) {
{shift}    a.push_back(0);
{shift}    for (int k = a.size() - 1; k > i; k--) a[k] = a[k - 1];
{place}    a[i] = value;
{insert}}
{delete}void eraseAt(vector<int>& a, int i) {
{close}    for (int k = i; k + 1 < (int)a.size(); k++) a[k] = a[k + 1];
{close}    a.pop_back();
{delete}}`,
  },
  trace: ({ values, index, value }) => {
    const r = new Recorder();
    let items: ArrayItem[] = values.map((v, id) => ({ id, value: v }));
    const newId = 1000;
    const view = (
      marks: Record<number, CellMark> = {},
      pointers: ArrayVisual["pointers"] = [],
    ): ArrayVisual => ({
      kind: "array",
      mode: "cells",
      items: [...items],
      marks,
      pointers,
    });
    const moves = values.length - index;
    r.push({
      title: "A full row of seats",
      kind: "idea",
      line: "read",
      text: `The array holds ${values.length} values in consecutive slots. Reading any slot is one jump. Now we want ${value} at index ${index}, but slot ${index} is taken.`,
      visual: view({}, index < values.length ? [{ label: "i", index }] : []),
    });
    r.push({
      title: "How many moves?",
      kind: "step",
      line: "insert",
      text: `Every value from index ${index} to the end must move one slot right to open a gap.`,
      visual: view(
        Object.fromEntries(
          values.map((_, k) => [k, k >= index ? "compare" : "dim"]),
        ) as Record<number, CellMark>,
      ),
      predict: ask(
        `How many values must shift to insert at index ${index}?`,
        `${moves}`,
        [
          `${Math.max(0, moves - 1)}`,
          `${moves + 1}`,
          `${values.length}`,
        ].filter((x) => x !== `${moves}`),
        `Everything from index ${index} onward moves: ${values.length} − ${index} = ${moves}.`,
      ),
    });
    // The free slot (gap) travels left as each value moves one place right.
    items = [...items, { id: newId, value: 0, label: "·" }];
    for (let k = items.length - 1; k > index; k--) {
      const next = [...items];
      [next[k - 1], next[k]] = [next[k], next[k - 1]];
      items = next;
      r.push({
        title: `Shift slot ${k - 1} → ${k}`,
        kind: "step",
        line: "shift",
        text: `${items[k].value} moves one place right. Working from the end means nothing is overwritten.`,
        visual: view({ [k]: "swap", [k - 1]: "dim" }),
        vars: vars({ k, "moves so far": items.length - k }),
      });
    }
    items = items.map((it, j) => (j === index ? { id: newId, value } : it));
    r.push({
      title: `Place ${value}`,
      kind: "step",
      line: "place",
      text: `The gap at index ${index} now holds ${value}. That insert cost ${moves} moves: O(n) in the worst case (inserting at the front).`,
      visual: view({ [index]: "found" }, [{ label: "i", index }]),
      vars: vars({ moves }),
    });
    r.push({
      title: `Delete index ${index}`,
      kind: "step",
      line: "delete",
      text: "Deleting is the mirror image: the hole must be closed by shifting everything after it one place left.",
      visual: view({ [index]: "swap" }, [{ label: "i", index }]),
    });
    items = items.filter((_, j) => j !== index);
    r.push({
      title: "Shift left and shrink",
      kind: "result",
      line: "close",
      text: `Back to the original ${values.length} values. Arrays are perfect for reading by index and appending at the end, but costly for inserts and deletes near the front.`,
      visual: view(),
      note: "Appending at the end is usually O(1); the next lesson shows why.",
    });
    return r.frames;
  },
  takeaways: [
    "Index access is O(1).",
    "Insert/delete in the middle shifts up to n elements: O(n).",
    "Work from the end when shifting right so values aren't overwritten.",
  ],
  practice: ["Plus One", "Array Partition"],
};
export default lesson;
