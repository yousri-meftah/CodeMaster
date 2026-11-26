import type { Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { parseNumberList } from "./parse";

type Input = { values: number[]; target: number };

const lesson: Lesson<Input> = {
  slug: "two-pointers",
  chapter: "arrays-strings",
  title: "Two pointers",
  tagline:
    "Walk inward from both ends of a sorted array to find a pair in one pass.",
  minutes: 5,
  level: "Beginner",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    note: "Instead of O(n²) for checking every pair.",
  },
  input: {
    label: "Sorted numbers | target sum",
    hint: "Numbers 1–99 (sorted for you) then | and the sum to find. Example: 1, 4, 6, 9, 13 | 15",
    defaultValue: { values: [2, 5, 8, 11, 14, 19, 23, 30], target: 33 },
    presets: [
      {
        label: "Pair exists",
        value: { values: [2, 5, 8, 11, 14, 19, 23, 30], target: 33 },
      },
      { label: "No pair", value: { values: [1, 3, 6, 10, 15], target: 30 } },
      {
        label: "Pair at the ends",
        value: { values: [4, 7, 9, 12, 20], target: 24 },
      },
    ],
    format: (i) => `${i.values.join(", ")} | ${i.target}`,
    parse: (text) => {
      const [a, b] = text.split("|");
      if (b === undefined) return { error: "Add | and a target sum." };
      const list = parseNumberList(a, { min: 2, max: 12 });
      if ("error" in list) return { error: list.error ?? "Invalid list" };
      const target = Number(b.trim());
      if (!Number.isInteger(target) || target < 2 || target > 198)
        return { error: "Target must be 2 to 198." };
      return {
        value: { values: [...list.value].sort((x, y) => x - y), target },
      };
    },
    freeText: true,
  },
  code: {
    python: `
{def}def pair_sum(a, target):
{init}    l, r = 0, len(a) - 1
{loop}    while l < r:
{sum}        s = a[l] + a[r]
{found}        if s == target: return (l, r)
{small}        if s < target: l += 1      # need bigger
{big}        else: r -= 1               # need smaller
{none}    return None`,
    javascript: `
{def}function pairSum(a, target) {
{init}  let l = 0, r = a.length - 1;
{loop}  while (l < r) {
{sum}    const s = a[l] + a[r];
{found}    if (s === target) return [l, r];
{small}    if (s < target) l++;
{big}    else r--;
{loop}  }
{none}  return null;
{def}}`,
    java: `
{def}int[] pairSum(int[] a, int target) {
{init}    int l = 0, r = a.length - 1;
{loop}    while (l < r) {
{sum}        int s = a[l] + a[r];
{found}        if (s == target) return new int[]{l, r};
{small}        if (s < target) l++;
{big}        else r--;
{loop}    }
{none}    return null;
{def}}`,
    cpp: `
{def}pair<int,int> pairSum(const vector<int>& a, int target) {
{init}    int l = 0, r = a.size() - 1;
{loop}    while (l < r) {
{sum}        int s = a[l] + a[r];
{found}        if (s == target) return {l, r};
{small}        if (s < target) l++;
{big}        else r--;
{loop}    }
{none}    return {-1, -1};
{def}}`,
  },
  trace: ({ values, target }) => {
    const r = new Recorder();
    const items = values.map((value, id) => ({ id, value }));
    let l = 0;
    let rr = values.length - 1;
    const view = (marks: Record<number, "compare" | "found" | "dim"> = {}) => {
      const m: Record<number, "compare" | "found" | "dim"> = {};
      values.forEach((_, k) => (k < l || k > rr ? (m[k] = "dim") : null));
      return {
        kind: "array" as const,
        mode: "cells" as const,
        items,
        marks: { ...m, ...marks },
        pointers:
          l <= rr
            ? [
                { label: "L", index: l },
                { label: "R", index: rr, tone: "accent" as const },
              ]
            : [],
      };
    };
    r.push({
      title: "Start at both ends",
      kind: "idea",
      line: "init",
      text: `We want two numbers that add to ${target}. Brute force tries every pair. Because the array is sorted, one pointer at each end tells us which way to move.`,
      visual: view(),
      vars: vars({ target }),
    });
    let steps = 0;
    while (l < rr) {
      steps++;
      const s = values[l] + values[rr];
      if (s === target && steps === 1) {
        r.push({
          title: `${values[l]} + ${values[rr]} = ${s}`,
          kind: "step",
          line: "sum",
          text: `Check the two ends first.`,
          visual: view({ [l]: "compare", [rr]: "compare" }),
          vars: vars({ L: l, R: rr, sum: s, target }),
          predict: ask(
            `${values[l]} + ${values[rr]} = ${s}. What happens now?`,
            "Return this pair",
            ["Move L right", "Move R left"],
            `The sum equals the target ${target}, so we are done.`,
          ),
        });
      }
      if (s === target) {
        r.push({
          title: "Found the pair",
          kind: "result",
          line: "found",
          text: `${values[l]} + ${values[rr]} = ${target}. Found after ${steps} checks instead of up to ${(values.length * (values.length - 1)) / 2} pairs.`,
          visual: view({ [l]: "found", [rr]: "found" }),
          vars: vars({ L: l, R: rr, sum: s }),
        });
        return r.frames;
      }
      const small = s < target;
      r.push({
        title: `${values[l]} + ${values[rr]} = ${s}`,
        kind: "step",
        line: "sum",
        text: `The sum is ${small ? "too small" : "too big"} (target ${target}).`,
        visual: view({ [l]: "compare", [rr]: "compare" }),
        vars: vars({ L: l, R: rr, sum: s, target }),
        predict: r.maybeAsk(1, () =>
          ask(
            `${s} is ${small ? "below" : "above"} ${target}. Which pointer should move?`,
            small ? "Move L right" : "Move R left",
            [small ? "Move R left" : "Move L right", "Move both"],
            small
              ? "Only a bigger left value can raise the sum; every pair using a[L] is already too small."
              : "Only a smaller right value can lower the sum; every pair using a[R] is already too big.",
          ),
        ),
      });
      if (small) l++;
      else rr--;
      r.push({
        title: small ? "L moves right" : "R moves left",
        kind: "step",
        line: small ? "small" : "big",
        text: small
          ? `${values[l - 1]} can't be in the answer: even with the biggest partner the sum was too small.`
          : `${values[rr + 1]} can't be in the answer: even with the smallest partner the sum was too big.`,
        visual: view(),
        vars: vars({ L: l, R: rr }),
      });
    }
    r.push({
      title: "No pair",
      kind: "result",
      line: "none",
      text: `The pointers met. Every candidate was ruled out in ${steps} checks, so no two numbers add to ${target}.`,
      visual: view(),
      vars: vars({ result: "none" }),
    });
    return r.frames;
  },
  verify: ({ values, target }, frames) => {
    let exists = false;
    for (let i = 0; i < values.length; i++)
      for (let j = i + 1; j < values.length; j++)
        if (values[i] + values[j] === target) exists = true;
    const found = frames[frames.length - 1].title === "Found the pair";
    return exists === found ? null : "pair detection mismatch";
  },
  takeaways: [
    "Sorted input lets each comparison discard a whole row of pairs.",
    "Move the pointer that can fix the sum.",
    "O(n) time, O(1) memory.",
  ],
  practice: ["Sum of Two Numbers", "Array Partition"],
};
export default lesson;
