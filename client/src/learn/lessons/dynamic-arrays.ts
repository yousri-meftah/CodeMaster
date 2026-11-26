import type { ArrayVisual, Lesson } from "../types";
import { ask, intInput, Recorder, vars } from "./helpers";

const lesson: Lesson<number> = {
  slug: "dynamic-arrays",
  chapter: "arrays-strings",
  title: "Dynamic arrays",
  tagline:
    "How a list grows: double the capacity, copy once, then append cheaply for a while.",
  minutes: 4,
  level: "Beginner",
  complexity: { time: "O(1) amortized append", space: "O(n)" },
  input: intInput("Number of appends", 9, 3, 12, [5, 9, 12]),
  code: {
    python: `
{init}cap, size, data = 1, 0, [None]
{append}def append(x):
{full}    if size == cap:                 # full: grow
{grow}        cap *= 2
{grow}        data = data + [None] * (cap - size)   # copy
{write}    data[size] = x
{write}    size += 1`,
    javascript: `
{init}let cap = 1, size = 0, data = new Array(1);
{append}function append(x) {
{full}  if (size === cap) {
{grow}    cap *= 2;
{grow}    const bigger = new Array(cap); for (let i = 0; i < size; i++) bigger[i] = data[i]; data = bigger;
{full}  }
{write}  data[size++] = x;
{append}}`,
    java: `
{init}int cap = 1, size = 0; int[] data = new int[1];
{append}void append(int x) {
{full}    if (size == cap) {
{grow}        cap *= 2;
{grow}        data = Arrays.copyOf(data, cap);   // copy every element
{full}    }
{write}    data[size++] = x;
{append}}`,
    cpp: `
{init}int cap = 1, size = 0; int* data = new int[1];
{append}void append(int x) {
{full}    if (size == cap) {
{grow}        int* bigger = new int[cap * 2];
{grow}        copy(data, data + size, bigger); delete[] data; data = bigger; cap *= 2;
{full}    }
{write}    data[size++] = x;
{append}}`,
  },
  trace: (n) => {
    const r = new Recorder();
    let cap = 1;
    const vals: number[] = [];
    let copies = 0;
    const view = (highlight?: number, growing = false): ArrayVisual => ({
      kind: "array",
      mode: "cells",
      items: Array.from({ length: cap }, (_, i) => ({
        id: i,
        value: vals[i] ?? 0,
        label: i < vals.length ? undefined : "",
      })),
      marks: Object.fromEntries(
        Array.from({ length: cap }, (_, i) => [
          i,
          i === highlight
            ? "found"
            : i >= vals.length
              ? "dim"
              : growing
                ? "swap"
                : "sorted",
        ]),
      ),
      caption: `capacity ${cap}`,
    });
    r.push({
      title: "Fixed blocks, flexible list",
      kind: "idea",
      line: "init",
      text: "Memory blocks can't grow in place. A dynamic array keeps a block with spare room (capacity) and tracks how many slots are used (size). Faded slots are spare.",
      visual: view(),
      vars: vars({ size: 0, capacity: cap }),
    });
    for (let k = 1; k <= n; k++) {
      const x = k * 10;
      if (vals.length === cap) {
        r.push({
          title: `Full at ${cap}`,
          kind: "step",
          line: "full",
          text: `Appending ${x} needs a slot but all ${cap} are used. Allocate a block twice as big and copy the ${vals.length} values over.`,
          visual: view(undefined, true),
          vars: vars({
            size: vals.length,
            capacity: cap,
            "copies so far": copies,
          }),
          predict:
            cap === 4
              ? ask(
                  "After this copy, how many appends fit before the next copy?",
                  "4",
                  ["1", "2", "8"],
                  "Capacity doubles to 8 and 4 slots are used, so 4 more appends are free.",
                )
              : undefined,
        });
        copies += vals.length;
        cap *= 2;
        r.push({
          title: `Grow to ${cap}`,
          kind: "step",
          line: "grow",
          text: `New capacity ${cap}. Copying cost ${vals.length} moves, but the next ${cap - vals.length} appends will be free of copying.`,
          visual: view(undefined, true),
          vars: vars({
            size: vals.length,
            capacity: cap,
            "copies so far": copies,
          }),
        });
      }
      vals.push(x);
      r.push({
        title: `Append ${x}`,
        kind: "step",
        line: "write",
        text: `Write ${x} into slot ${vals.length - 1}: one step.`,
        visual: view(vals.length - 1),
        vars: vars({
          size: vals.length,
          capacity: cap,
          "copies so far": copies,
        }),
      });
    }
    r.push({
      title: "Cheap on average",
      kind: "result",
      line: "append",
      text: `${n} appends caused ${copies} copies in total, fewer than ${2 * n}. Spread over all appends, each costs O(1) on average ("amortized").`,
      visual: view(),
      vars: vars({ appends: n, copies }),
      note: "Doubling (not +1) is what keeps the average constant.",
    });
    return r.frames;
  },
  verify: (n, frames) => (frames.length > n ? null : "too few frames"),
  takeaways: [
    "Size = used slots, capacity = allocated slots.",
    "When full, allocate 2× and copy: an O(n) step that happens rarely.",
    "Appends are O(1) amortized.",
  ],
  practice: ["Plus One"],
};
export default lesson;
