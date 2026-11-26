import type { BucketsVisual, Lesson } from "../types";
import { ask, isSorted, numberListInput, Recorder } from "./helpers";

const lesson: Lesson<number[]> = {
  slug: "counting-radix-sort",
  chapter: "searching-sorting",
  title: "Radix sort",
  tagline:
    "Sort without comparing: distribute by the last digit, then the next, and so on.",
  minutes: 6,
  level: "Intermediate",
  complexity: {
    time: "O(d · (n + 10))",
    space: "O(n + 10)",
    note: "d = number of digits. Beats O(n log n) when d is small.",
  },
  input: numberListInput(
    "Values",
    [53, 89, 15, 42, 7, 61, 38, 24],
    [
      { label: "Two-digit values", value: [53, 89, 15, 42, 7, 61, 38, 24] },
      { label: "Shared tens", value: [31, 35, 12, 39, 18, 33] },
    ],
    { min: 3, max: 9, unique: true },
  ),
  code: {
    python: `
{def}def radix_sort(a):
{digit}    for exp in (1, 10):                  # ones, then tens
{dist}        buckets = [[] for _ in range(10)]
{dist}        for x in a: buckets[(x // exp) % 10].append(x)
{collect}        a = [x for b in buckets for x in b]   # keep bucket order (stable!)
{done}    return a`,
    javascript: `
{def}function radixSort(a) {
{digit}  for (const exp of [1, 10]) {
{dist}    const buckets = Array.from({ length: 10 }, () => []);
{dist}    for (const x of a) buckets[Math.floor(x / exp) % 10].push(x);
{collect}    a = buckets.flat();
{digit}  }
{done}  return a;
{def}}`,
    java: `
{def}List<Integer> radixSort(List<Integer> a) {
{digit}    for (int exp : new int[] {1, 10}) {
{dist}        List<List<Integer>> buckets = new ArrayList<>(); for (int i = 0; i < 10; i++) buckets.add(new ArrayList<>());
{dist}        for (int x : a) buckets.get((x / exp) % 10).add(x);
{collect}        a = new ArrayList<>(); for (List<Integer> b : buckets) a.addAll(b);
{digit}    }
{done}    return a;
{def}}`,
    cpp: `
{def}vector<int> radixSort(vector<int> a) {
{digit}    for (int exp : {1, 10}) {
{dist}        vector<vector<int>> buckets(10);
{dist}        for (int x : a) buckets[(x / exp) % 10].push_back(x);
{collect}        a.clear(); for (auto& b : buckets) a.insert(a.end(), b.begin(), b.end());
{digit}    }
{done}    return a;
{def}}`,
  },
  trace: (input) => {
    const r = new Recorder();
    let a = [...input];
    const view = (
      buckets: number[][],
      caption: string,
      incoming?: { key: string; detail: string },
      marks: Record<number, "active" | "found"> = {},
    ): BucketsVisual => ({
      kind: "buckets",
      buckets: buckets.map((b) => b.map(String)),
      caption,
      incoming,
      marks,
    });
    const empty = () => Array.from({ length: 10 }, () => [] as number[]);
    r.push({
      title: "Ten buckets, no comparisons",
      kind: "idea",
      line: "def",
      text: "Radix sort never compares two values. It drops each value into a bucket by one digit, then reads the buckets back in order. Do it for the ones digit, then the tens.",
      visual: view(empty(), `array: ${a.join(", ")}`),
    });
    [1, 10].forEach((exp, round) => {
      const name = exp === 1 ? "ones" : "tens";
      const b = empty();
      a.forEach((x, k) => {
        const d = Math.floor(x / exp) % 10;
        b[d].push(x);
        if (k < 2)
          r.push({
            title: `${x} → bucket ${d}`,
            kind: "step",
            line: "dist",
            text: `The ${name} digit of ${x} is ${d}.`,
            visual: view(
              b,
              `pass ${round + 1}: by ${name}`,
              { key: `${x}`, detail: `${name} digit ${d}` },
              { [d]: "active" },
            ),
            predict:
              round === 0 && k === 1
                ? r.maybeAsk(1, () =>
                    ask(
                      `Which bucket does ${x} go into on the ${name} pass?`,
                      `${d}`,
                      [
                        `${Math.floor(x / 10) % 10 === d ? (d + 1) % 10 : Math.floor(x / 10) % 10}`,
                        `${(d + 5) % 10}`,
                      ],
                      `Bucket = the ${name} digit, ${d}.`,
                    ),
                  )
                : undefined,
          });
      });
      r.push({
        title: `All placed by ${name}`,
        kind: "step",
        line: "dist",
        text: `Every value is in the bucket for its ${name} digit. Inside a bucket, values keep their current order.`,
        visual: view(b, `pass ${round + 1}: by ${name}`),
      });
      a = b.flat();
      r.push({
        title: `Read back: ${a.join(", ")}`,
        kind: "step",
        line: "collect",
        text:
          exp === 1
            ? "Collect bucket 0, then 1, ... then 9. Now the array is sorted by ones digit only."
            : "Collect again. Because each pass keeps the previous order within a bucket (it is stable), values with the same tens digit stay sorted by ones.",
        visual: view(
          b,
          `array: ${a.join(", ")}`,
          undefined,
          Object.fromEntries(
            b
              .map((bb, i) => [i, bb.length ? "found" : undefined])
              .filter(([, m]) => m),
          ) as Record<number, "found">,
        ),
      });
    });
    r.push({
      title: "Sorted",
      kind: "result",
      line: "done",
      text: `[${a.join(", ")}] after 2 passes of ${input.length} values. No comparison sort can beat n log n comparisons, but radix sort sidesteps comparing altogether.`,
      visual: view(empty(), `sorted: ${a.join(", ")}`),
    });
    return r.frames;
  },
  verify: (input, frames) =>
    frames[frames.length - 1].text.startsWith(
      `[${[...input].sort((x, y) => x - y).join(", ")}]`,
    ) && isSorted([...input].sort((x, y) => x - y))
      ? null
      : "not sorted",
  takeaways: [
    "Distribute by one digit at a time, least significant first.",
    "Each pass must be stable so earlier work is kept.",
    "O(d·n) with no comparisons; great for fixed-width keys.",
  ],
  practice: ["Maximum Gap", "Sort Colors"],
};
export default lesson;
