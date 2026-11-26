import type { GridVisual, Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { parseNumberList } from "./parse";

type Input = { values: number[]; l: number; r: number };

const lesson: Lesson<Input> = {
  slug: "prefix-sums",
  chapter: "arrays-strings",
  title: "Prefix sums",
  tagline:
    "Pay O(n) once, then answer any range-sum question with one subtraction.",
  minutes: 4,
  level: "Beginner",
  complexity: { time: "O(n) build · O(1) query", space: "O(n)" },
  input: {
    label: "Numbers | l | r",
    hint: "Sum of the numbers from index l to r. Example: 3, 1, 4, 1, 5, 9 | 1 | 4",
    defaultValue: { values: [3, 8, 2, 6, 5, 9, 1, 7], l: 2, r: 5 },
    presets: [
      {
        label: "Middle range",
        value: { values: [3, 8, 2, 6, 5, 9, 1, 7], l: 2, r: 5 },
      },
      {
        label: "From the start",
        value: { values: [4, 4, 1, 6, 2], l: 0, r: 3 },
      },
    ],
    format: (i) => `${i.values.join(", ")} | ${i.l} | ${i.r}`,
    parse: (text) => {
      const [a, b, c] = text.split("|");
      if (c === undefined) return { error: "Use: numbers | l | r" };
      const list = parseNumberList(a, { min: 2, max: 10 });
      if ("error" in list) return { error: list.error ?? "Invalid list" };
      const l = Number(b.trim());
      const r = Number(c.trim());
      if (
        !Number.isInteger(l) ||
        !Number.isInteger(r) ||
        l < 0 ||
        r >= list.value.length ||
        l > r
      )
        return { error: `Need 0 ≤ l ≤ r ≤ ${list.value.length - 1}.` };
      return { value: { values: list.value, l, r } };
    },
    freeText: true,
  },
  code: {
    python: `
{build}prefix = [0] * (len(a) + 1)
{fill}for i, x in enumerate(a):
{fill}    prefix[i + 1] = prefix[i] + x
{query}def range_sum(l, r):
{query}    return prefix[r + 1] - prefix[l]`,
    javascript: `
{build}const prefix = new Array(a.length + 1).fill(0);
{fill}for (let i = 0; i < a.length; i++)
{fill}  prefix[i + 1] = prefix[i] + a[i];
{query}const rangeSum = (l, r) => prefix[r + 1] - prefix[l];`,
    java: `
{build}int[] prefix = new int[a.length + 1];
{fill}for (int i = 0; i < a.length; i++)
{fill}    prefix[i + 1] = prefix[i] + a[i];
{query}int rangeSum(int l, int r) { return prefix[r + 1] - prefix[l]; }`,
    cpp: `
{build}vector<int> prefix(a.size() + 1, 0);
{fill}for (size_t i = 0; i < a.size(); i++)
{fill}    prefix[i + 1] = prefix[i] + a[i];
{query}int rangeSum(int l, int r) { return prefix[r + 1] - prefix[l]; }`,
  },
  trace: ({ values, l, r: rr }) => {
    const r = new Recorder();
    const n = values.length;
    const prefix: (number | null)[] = [0, ...values.map(() => null)];
    const grid = (marks: GridVisual["marks"] = {}): GridVisual => ({
      kind: "grid",
      cells: [[...values, null], prefix.map((p) => p)],
      rowLabels: ["a", "prefix"],
      colLabels: Array.from({ length: n + 1 }, (_, i) => `${i}`),
      marks: { [`0,${n}`]: "dim", ...marks },
    });
    r.push({
      title: "Running totals",
      kind: "idea",
      line: "build",
      text: "prefix[i] = the sum of the first i numbers. It has one extra slot: prefix[0] = 0 (the sum of nothing).",
      visual: grid({ "1,0": "found" }),
    });
    for (let i = 0; i < n; i++) {
      prefix[i + 1] = (prefix[i] as number) + values[i];
      r.push({
        title: `prefix[${i + 1}] = ${prefix[i + 1]}`,
        kind: "step",
        line: "fill",
        text: `prefix[${i}] + a[${i}] = ${prefix[i]} + ${values[i]} = ${prefix[i + 1]}.`,
        visual: grid({
          [`1,${i}`]: "compare",
          [`0,${i}`]: "compare",
          [`1,${i + 1}`]: "found",
        }),
        vars: vars({ i, "prefix[i+1]": prefix[i + 1] }),
      });
    }
    const ans = (prefix[rr + 1] as number) - (prefix[l] as number);
    const marks: GridVisual["marks"] = {};
    for (let i = l; i <= rr; i++) marks[`0,${i}`] = "active";
    r.push({
      title: `Sum of a[${l}..${rr}]`,
      kind: "step",
      line: "query",
      text: `prefix[${rr + 1}] is the sum of everything up to index ${rr}; prefix[${l}] is everything before index ${l}. Their difference is exactly the highlighted range.`,
      visual: grid({ ...marks, [`1,${rr + 1}`]: "found", [`1,${l}`]: "swap" }),
      vars: vars({ "prefix[r+1]": prefix[rr + 1], "prefix[l]": prefix[l] }),
      predict: ask(
        `What is the sum of a[${l}..${rr}]?`,
        `${ans}`,
        [
          `${prefix[rr + 1]}`,
          `${ans + values[l]}`,
          `${(prefix[rr] as number) - (prefix[l] as number)}`,
        ].filter((x) => x !== `${ans}`),
        `${prefix[rr + 1]} − ${prefix[l]} = ${ans}.`,
      ),
    });
    r.push({
      title: `Answer: ${ans}`,
      kind: "result",
      line: "query",
      text: `One subtraction, no loop. After the O(n) build, every range question is O(1), which matters when there are thousands of queries.`,
      visual: grid(marks),
      vars: vars({ answer: ans }),
    });
    return r.frames;
  },
  verify: ({ values, l, r }, frames) =>
    frames[frames.length - 1].title ===
    `Answer: ${values.slice(l, r + 1).reduce((s, v) => s + v, 0)}`
      ? null
      : "wrong sum",
  takeaways: [
    "prefix[i+1] = prefix[i] + a[i], with prefix[0] = 0.",
    "sum(l..r) = prefix[r+1] − prefix[l].",
    "Great when there are many range queries on a fixed array.",
  ],
  practice: ["Sum of Two Numbers", "Reshape the Matrix"],
};
export default lesson;
