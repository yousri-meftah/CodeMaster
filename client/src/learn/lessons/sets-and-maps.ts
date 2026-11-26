import type { ArrayVisual, Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { parseNumberList } from "./parse";

type In = { nums: number[]; target: number };

const lesson: Lesson<In> = {
  slug: "sets-and-maps",
  chapter: "hashing",
  title: "Sets and maps in practice",
  tagline:
    "Remember what you have seen, and answer 'have I seen this?' in O(1).",
  minutes: 5,
  level: "Beginner",
  complexity: {
    time: "O(n)",
    space: "O(n)",
    note: "Versus O(n²) for checking every pair.",
  },
  input: {
    label: "Numbers ; target",
    hint: "Up to 9 numbers from 1 to 99, then a semicolon and the target sum, e.g. 8, 3, 11, 6 ; 14",
    defaultValue: { nums: [8, 3, 11, 6, 2], target: 9 },
    presets: [
      { label: "Pair exists", value: { nums: [8, 3, 11, 6, 2], target: 9 } },
      { label: "No pair", value: { nums: [5, 9, 1, 4], target: 20 } },
      { label: "Duplicate values", value: { nums: [4, 7, 4, 1], target: 8 } },
    ],
    format: ({ nums, target }) => `${nums.join(", ")} ; ${target}`,
    parse: (text) => {
      const [a, b] = text.split(";");
      if (b === undefined)
        return { error: "Add a semicolon and a target, e.g. 2, 7, 11 ; 9" };
      const r = parseNumberList(a, { min: 2, max: 9, lo: 1, hi: 99 });
      if ("error" in r) return { error: r.error ?? "Invalid list" };
      const t = Number(b.trim());
      if (!Number.isInteger(t) || t < 2 || t > 198)
        return { error: "Target must be a whole number from 2 to 198." };
      return { value: { nums: r.value as number[], target: t } };
    },
    freeText: true,
  },
  code: {
    python: `
{def}def two_sum(nums, target):
{init}    seen = {}                       # value -> index
{loop}    for i, x in enumerate(nums):
{need}        need = target - x
{check}        if need in seen:            # O(1) lookup
{found}            return [seen[need], i]
{store}        seen[x] = i
{none}    return None`,
    javascript: `
{def}function twoSum(nums, target) {
{init}  const seen = new Map();          // value -> index
{loop}  for (let i = 0; i < nums.length; i++) {
{need}    const need = target - nums[i];
{check}    if (seen.has(need))
{found}      return [seen.get(need), i];
{store}    seen.set(nums[i], i);
{loop}  }
{none}  return null;
{def}}`,
    java: `
{def}int[] twoSum(int[] nums, int target) {
{init}    Map<Integer, Integer> seen = new HashMap<>();
{loop}    for (int i = 0; i < nums.length; i++) {
{need}        int need = target - nums[i];
{check}        if (seen.containsKey(need))
{found}            return new int[] { seen.get(need), i };
{store}        seen.put(nums[i], i);
{loop}    }
{none}    return null;
{def}}`,
    cpp: `
{def}optional<pair<int,int>> twoSum(const vector<int>& nums, int target) {
{init}    unordered_map<int, int> seen;
{loop}    for (int i = 0; i < (int)nums.size(); i++) {
{need}        int need = target - nums[i];
{check}        if (seen.count(need))
{found}            return make_pair(seen[need], i);
{store}        seen[nums[i]] = i;
{loop}    }
{none}    return nullopt;
{def}}`,
  },
  trace: ({ nums, target }) => {
    const r = new Recorder();
    const seen = new Map<number, number>();
    const items = nums.map((v, i) => ({ id: i, value: v }));
    const view = (
      i: number | null,
      marks: ArrayVisual["marks"] = {},
    ): ArrayVisual => ({
      kind: "array",
      mode: "cells",
      items,
      marks: {
        ...Object.fromEntries(
          [...seen.values()].map((k) => [k, "sorted" as const]),
        ),
        ...marks,
      },
      pointers: i === null ? [] : [{ label: "i", index: i, tone: "primary" }],
      buffer: {
        label: "map (value → index)",
        items: seen.size
          ? [...seen.entries()].map(([v, k]) => ({
              id: 200 + k,
              value: v,
              label: `${v}→${k}`,
            }))
          : [null],
      },
    });
    r.push({
      title: `Find two that sum to ${target}`,
      kind: "idea",
      line: "init",
      text: "Checking every pair is O(n²). Instead, walk once and keep a map of values already seen. For each number, ask the map if its partner (target − x) was seen.",
      visual: view(null),
    });
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i];
      const need = target - x;
      const has = seen.has(need);
      r.push({
        title: `x = ${x}, need ${need}`,
        kind: "step",
        line: "check",
        text: `${target} − ${x} = ${need}. Is ${need} in the map?`,
        visual: view(i, { [i]: "active" }),
        vars: vars({ i, x, need }),
        predict:
          i >= 1
            ? r.maybeAsk(1, () =>
                ask(
                  `The map holds {${[...seen.keys()].join(", ")}}. Is ${need} in it?`,
                  has ? "Yes" : "No",
                  [has ? "No" : "Yes"],
                  has
                    ? `${need} was stored at index ${seen.get(need)}.`
                    : `${need} has not been seen yet, so ${x} gets stored for later numbers.`,
                  i,
                ),
              )
            : undefined,
      });
      if (has) {
        const j = seen.get(need)!;
        r.push({
          title: `Pair found: ${nums[j]} + ${x}`,
          kind: "result",
          line: "found",
          text: `${need} was seen at index ${j}. Indices [${j}, ${i}] give ${nums[j]} + ${x} = ${target}, found in one pass.`,
          visual: view(i, { [i]: "found", [j]: "found" }),
        });
        return r.frames;
      }
      seen.set(x, i);
      r.push({
        title: `Remember ${x}`,
        kind: "step",
        line: "store",
        text: `${need} is not there yet. Store ${x} → ${i} so a later number can pair with it.`,
        visual: view(i, { [i]: "sorted" }),
      });
    }
    r.push({
      title: "No pair",
      kind: "result",
      line: "none",
      text: `Every number was checked against the map once. No two add up to ${target}.`,
      visual: view(null),
    });
    return r.frames;
  },
  legend: { sorted: "In the map", found: "Pair" },
  takeaways: [
    "A set answers 'seen it?' in O(1); a map also remembers a value.",
    "Store as you go, check before you store.",
    "Turns many O(n²) pair searches into O(n).",
  ],
  practice: ["Two Sum", "Contains Duplicate", "Valid Anagram"],
};
export default lesson;
