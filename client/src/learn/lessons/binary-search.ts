import type { ArrayVisual, Frame, Lesson } from "../types";
import { parseNumberList, toItems } from "./parse";

type Input = { values: number[]; target: number };

const lesson: Lesson<Input> = {
  slug: "binary-search",
  chapter: "searching-sorting",
  title: "Binary Search",
  tagline: "Find a value in a sorted list by discarding half of it every step.",
  minutes: 5,
  level: "Beginner",
  complexity: { time: "O(log n)", space: "O(1)", note: "Only works on sorted data." },
  input: {
    label: "Sorted numbers | target",
    hint: "Numbers 1–99 (they get sorted for you), then | and the value to find. Example: 3, 8, 15, 21, 42 | 21",
    defaultValue: { values: [2, 5, 9, 14, 21, 30, 37, 45, 58, 63, 77], target: 45 },
    presets: [
      { label: "Found on the right", value: { values: [2, 5, 9, 14, 21, 30, 37, 45, 58, 63, 77], target: 45 } },
      { label: "Found on the left", value: { values: [4, 11, 18, 26, 33, 40, 52, 69], target: 11 } },
      { label: "Not in the list", value: { values: [3, 7, 12, 19, 24, 31, 46, 50], target: 20 } },
    ],
    format: (input) => `${input.values.join(", ")} | ${input.target}`,
    parse: (text) => {
      const [left, right] = text.split("|");
      if (right === undefined) return { error: "Add | and a target, e.g. 1, 4, 9 | 4" };
      const list = parseNumberList(left, { min: 2, max: 14 });
      if ("error" in list) return { error: list.error ?? "Invalid list" };
      const target = Number(right.trim());
      if (!Number.isInteger(target)) return { error: "The target must be a whole number." };
      const values = Array.from(new Set(list.value)).sort((a, b) => a - b);
      return { value: { values, target } };
    },
    freeText: true,
  },
  code: {
    python: `
{def}def binary_search(nums, target):
{init}    lo, hi = 0, len(nums) - 1
{loop}    while lo <= hi:
{mid}        mid = (lo + hi) // 2
{found}        if nums[mid] == target:
{found}            return mid
{right}        if nums[mid] < target:
{right}            lo = mid + 1
{left}        else:
{left}            hi = mid - 1
{none}    return -1`,
    javascript: `
{def}function binarySearch(nums, target) {
{init}  let lo = 0, hi = nums.length - 1;
{loop}  while (lo <= hi) {
{mid}    const mid = Math.floor((lo + hi) / 2);
{found}    if (nums[mid] === target) return mid;
{right}    if (nums[mid] < target) lo = mid + 1;
{left}    else hi = mid - 1;
{loop}  }
{none}  return -1;
{def}}`,
    java: `
{def}int binarySearch(int[] nums, int target) {
{init}    int lo = 0, hi = nums.length - 1;
{loop}    while (lo <= hi) {
{mid}        int mid = lo + (hi - lo) / 2;
{found}        if (nums[mid] == target) return mid;
{right}        if (nums[mid] < target) lo = mid + 1;
{left}        else hi = mid - 1;
{loop}    }
{none}    return -1;
{def}}`,
    cpp: `
{def}int binarySearch(const vector<int>& nums, int target) {
{init}    int lo = 0, hi = (int)nums.size() - 1;
{loop}    while (lo <= hi) {
{mid}        int mid = lo + (hi - lo) / 2;
{found}        if (nums[mid] == target) return mid;
{right}        if (nums[mid] < target) lo = mid + 1;
{left}        else hi = mid - 1;
{loop}    }
{none}    return -1;
{def}}`,
  },
  trace: ({ values, target }) => {
    const items = toItems(values);
    const frames: Frame[] = [];
    const v = (extra: Partial<ArrayVisual>): ArrayVisual => ({ kind: "array", mode: "cells", items, ...extra });
    let lo = 0;
    let hi = values.length - 1;
    let round = 0;

    frames.push({
      title: "A sorted list and a target",
      kind: "idea",
      line: "init",
      text: `We want ${target}. Checking items one by one would take up to ${values.length} looks. Because the list is sorted, one look at the middle tells us which half can be thrown away.`,
      visual: v({ pointers: [{ label: "lo", index: lo }, { label: "hi", index: hi, tone: "muted" }] }),
      vars: [
        { name: "target", value: String(target) },
        { name: "lo", value: String(lo) },
        { name: "hi", value: String(hi) },
      ],
    });

    while (lo <= hi) {
      round += 1;
      const mid = Math.floor((lo + hi) / 2);
      const vars = [
        { name: "target", value: String(target) },
        { name: "lo", value: String(lo) },
        { name: "mid", value: String(mid) },
        { name: "hi", value: String(hi) },
        { name: "nums[mid]", value: String(values[mid]) },
      ];
      const pointers = [
        { label: "lo", index: lo },
        { label: "mid", index: mid, tone: "accent" as const },
        { label: "hi", index: hi, tone: "muted" as const },
      ];

      if (values[mid] === target) {
        frames.push({
          title: "Found it",
          kind: "result",
          line: "found",
          text: `nums[${mid}] is ${values[mid]}, exactly the target. It took ${round} look${round > 1 ? "s" : ""} instead of up to ${values.length}.`,
          visual: v({ range: [lo, hi], marks: { [mid]: "found" }, pointers: [{ label: "mid", index: mid, tone: "accent" }] }),
          vars,
          note: `Each look halves the search space, so ${values.length} items need at most ${Math.floor(Math.log2(values.length)) + 1} looks.`,
        });
        return frames;
      }

      const goRight = values[mid] < target;
      frames.push({
        title: `Look ${round}: check the middle`,
        kind: "step",
        line: "mid",
        text: `The middle of the live range is index ${mid}, holding ${values[mid]}. ${values[mid]} is ${goRight ? "smaller" : "bigger"} than ${target}.`,
        visual: v({ range: [lo, hi], marks: { [mid]: "compare" }, pointers }),
        vars,
        predict:
          round === 1
            ? {
                question: `${values[mid]} is ${goRight ? "smaller" : "bigger"} than ${target}. Which half can still contain ${target}?`,
                options: ["The left half", "The right half", "Both halves"],
                answer: goRight ? 1 : 0,
                explain: `The list is sorted, so everything ${goRight ? "left of" : "right of"} index ${mid} is ${goRight ? "even smaller" : "even bigger"} and can be discarded.`,
              }
            : undefined,
      });

      if (goRight) lo = mid + 1;
      else hi = mid - 1;

      frames.push({
        title: goRight ? "Discard the left half" : "Discard the right half",
        kind: "step",
        line: goRight ? "right" : "left",
        text: goRight
          ? `Everything up to index ${mid} is too small, so lo moves to ${lo}.`
          : `Everything from index ${mid} on is too big, so hi moves to ${hi}.`,
        visual: v({
          range: lo <= hi ? [lo, hi] : [values.length, -1],
          pointers: lo <= hi ? [{ label: "lo", index: lo }, { label: "hi", index: hi, tone: "muted" }] : [],
        }),
        vars: [
          { name: "target", value: String(target) },
          { name: "lo", value: String(lo) },
          { name: "hi", value: String(hi) },
        ],
      });
    }

    frames.push({
      title: "The range is empty",
      kind: "result",
      line: "none",
      text: `lo (${lo}) passed hi (${hi}), so no candidates are left: ${target} is not in the list. We still only needed ${round} looks to prove it.`,
      visual: v({ range: [values.length, -1] }),
      vars: [
        { name: "lo", value: String(lo) },
        { name: "hi", value: String(hi) },
        { name: "result", value: "-1" },
      ],
    });
    return frames;
  },
  takeaways: [
    "Binary search needs sorted input.",
    "Each comparison halves the search range: O(log n) time.",
    "Watch the loop condition lo <= hi and the mid ± 1 updates; off-by-one bugs live there.",
  ],
  practice: ["Arranging Coins", "Find the Index of the First Occurrence in a String"],
};

export default lesson;
