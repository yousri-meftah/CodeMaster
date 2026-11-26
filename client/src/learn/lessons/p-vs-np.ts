import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

type In = { nums: number[]; target: number };

const lesson: Lesson<In> = {
  slug: "p-vs-np",
  chapter: "hard-problems",
  title: "P vs NP",
  tagline: "Some answers are easy to check but seem impossibly slow to find.",
  minutes: 6,
  level: "Advanced",
  complexity: {
    time: "Check: O(n) · Search: O(2ⁿ)",
    space: "O(n)",
    note: "Nobody knows whether every quickly-checkable problem is also quickly solvable.",
  },
  input: presetInput(
    "Subset sum",
    "Is there a subset that adds up to the target?",
    [
      {
        label: "3 34 4 12 5 2 → 9",
        value: { nums: [3, 34, 4, 12, 5, 2], target: 9 },
      },
      { label: "8 6 7 5 3 → 16", value: { nums: [8, 6, 7, 5, 3], target: 16 } },
    ],
  ),
  code: {
    python: `
{check}def verify(nums, chosen, target):       # P: fast to CHECK an answer
{check}    return sum(nums[i] for i in chosen) == target
{search}def solve(nums, target):               # no known fast way to FIND one
{search}    for mask in range(1 << len(nums)):    # try all 2^n subsets
{search}        if sum(x for i, x in enumerate(nums) if mask >> i & 1) == target:
{found}            return mask
{none}    return None`,
    javascript: `
{check}const verify = (nums, chosen, target) => chosen.reduce((s, i) => s + nums[i], 0) === target;
{search}function solve(nums, target) {
{search}  for (let mask = 0; mask < 1 << nums.length; mask++)
{search}    if (nums.reduce((s, x, i) => s + (mask >> i & 1 ? x : 0), 0) === target)
{found}      return mask;
{none}  return null;
{search}}`,
    java: `
{check}boolean verify(int[] nums, int[] chosen, int target) { int s = 0; for (int i : chosen) s += nums[i]; return s == target; }
{search}Integer solve(int[] nums, int target) {
{search}    for (int mask = 0; mask < 1 << nums.length; mask++) {
{search}        int s = 0; for (int i = 0; i < nums.length; i++) if ((mask >> i & 1) == 1) s += nums[i];
{found}        if (s == target) return mask;
{search}    }
{none}    return null;
{search}}`,
    cpp: `
{check}bool verify(const vector<int>& nums, const vector<int>& chosen, int target) { int s = 0; for (int i : chosen) s += nums[i]; return s == target; }
{search}optional<int> solve(const vector<int>& nums, int target) {
{search}    for (int mask = 0; mask < 1 << nums.size(); mask++) {
{search}        int s = 0; for (size_t i = 0; i < nums.size(); i++) if (mask >> i & 1) s += nums[i];
{found}        if (s == target) return mask;
{search}    }
{none}    return nullopt;
{search}}`,
  },
  trace: ({ nums, target }) => {
    const r = new Recorder();
    const n = nums.length;
    let found = -1;
    let tried = 0;
    for (let m = 0; m < 1 << n; m++) {
      tried++;
      if (nums.reduce((s, x, i) => s + ((m >> i) & 1 ? x : 0), 0) === target) {
        found = m;
        break;
      }
    }
    const chosen = nums.filter((_, i) => (found >> i) & 1);
    const arr = (
      marks: Record<number, "found" | "active" | "compare"> = {},
      caption?: string,
    ) => ({
      kind: "array" as const,
      mode: "cells" as const,
      items: nums.map((v, i) => ({ id: i, value: v })),
      marks,
      caption,
    });
    r.push({
      title: "Subset sum",
      kind: "idea",
      line: "search",
      text: `Numbers: ${nums.join(", ")}. Is there a group of them that adds up to exactly ${target}? A simple question, and a famous hard one.`,
      visual: arr({}, `target ${target}`),
    });
    r.push({
      title: "Checking is easy",
      kind: "step",
      line: "check",
      text:
        found >= 0
          ? `If someone hands you ${chosen.join(" + ")}, you add them up once and see ${target}. That takes O(n). Problems whose answers can be checked this fast are in NP.`
          : `If someone claimed an answer, you could add it up in O(n) to check it. That makes the problem part of NP.`,
      visual: arr(
        found >= 0
          ? Object.fromEntries(
              nums
                .map((_, i) => [i, (found >> i) & 1 ? "found" : undefined])
                .filter(([, m]) => m),
            )
          : {},
        found >= 0 ? `${chosen.join(" + ")} = ${target}` : `target ${target}`,
      ),
    });
    r.push({
      title: "Finding is hard",
      kind: "step",
      line: "search",
      text: `Without a hint, the obvious method tries subsets one by one. ${n} numbers have 2^${n} = ${2 ** n} subsets; here the search tried ${tried}.`,
      visual: arr({}, `${2 ** n} subsets to consider`),
      predict: ask(
        `With 60 numbers instead of ${n}, roughly how many subsets are there?`,
        "About 10^18",
        ["About 3,600", "About 60,000"],
        "2^60 ≈ 1.15 × 10^18: even at a billion checks per second that is decades. Adding one number doubles the work.",
      ),
    });
    r.push({
      title: found >= 0 ? "Found one" : "None exists",
      kind: "step",
      line: found >= 0 ? "found" : "none",
      text:
        found >= 0
          ? `${chosen.join(" + ")} = ${target}.`
          : `No subset adds up to ${target}; proving that required checking all of them.`,
      visual: arr(
        found >= 0
          ? Object.fromEntries(
              nums
                .map((_, i) => [i, (found >> i) & 1 ? "found" : undefined])
                .filter(([, m]) => m),
            )
          : {},
        found >= 0 ? `${chosen.join(" + ")} = ${target}` : "no subset works",
      ),
    });
    r.push({
      title: "The open question",
      kind: "result",
      line: "check",
      text: "P = problems we can solve fast (polynomial time). NP = problems whose answers we can check fast. Is P = NP? Nobody knows. Subset sum, scheduling, the travelling salesman and Sudoku are NP-complete: a fast solution for one would give fast solutions for all. In practice we use smart search, DP for small values, or good-enough approximations.",
      visual: arr({}, "P ⊆ NP. Equal? Unknown."),
    });
    return r.frames;
  },
  legend: { found: "Chosen numbers" },
  takeaways: [
    "NP: a proposed answer can be checked quickly.",
    "P: an answer can be found quickly.",
    "NP-complete problems are the hardest in NP; whether P = NP is unsolved.",
  ],
  practice: ["Partition Equal Subset Sum"],
};
export default lesson;
