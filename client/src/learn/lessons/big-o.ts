import type { Frame, GrowthVisual, Lesson } from "../types";

const classes = [
  { label: "O(1)", name: "constant", key: "const", f: (_n: number) => 1 },
  {
    label: "O(log n)",
    name: "logarithmic",
    key: "log",
    f: (n: number) => Math.floor(Math.log2(n)) + 1,
  },
  { label: "O(n)", name: "linear", key: "lin", f: (n: number) => n },
  {
    label: "O(n log n)",
    name: "linearithmic",
    key: "nlog",
    f: (n: number) => n * Math.max(1, Math.ceil(Math.log2(n))),
  },
  { label: "O(n²)", name: "quadratic", key: "quad", f: (n: number) => n * n },
];

const visual = (n: number, focus?: string): GrowthVisual => ({
  kind: "growth",
  n,
  series: classes.map((c) => ({
    label: c.label,
    name: c.name,
    steps: c.f(n),
    highlight: focus === undefined ? true : c.key === focus ? true : false,
  })),
});

const lesson: Lesson<number> = {
  slug: "big-o",
  chapter: "foundations",
  title: "Big-O: how work grows",
  tagline: "Measure algorithms by how their work scales, not by a stopwatch.",
  minutes: 4,
  level: "Beginner",
  complexity: {
    time: "—",
    space: "—",
    note: "This lesson is the vocabulary for every other one.",
  },
  input: {
    label: "Input size n",
    hint: "Pick how many items the algorithms receive (1 to 64).",
    defaultValue: 8,
    presets: [
      { label: "n = 4", value: 4 },
      { label: "n = 8", value: 8 },
      { label: "n = 16", value: 16 },
      { label: "n = 32", value: 32 },
    ],
    format: (n) => String(n),
    parse: (text) => {
      const n = Number(text.trim());
      return Number.isInteger(n) && n >= 1 && n <= 64
        ? { value: n }
        : { error: "Pick a whole number from 1 to 64." };
    },
    freeText: true,
  },
  code: {
    python: `
{const}def first(items):            # O(1)
{const}    return items[0]
{log}def halve_until_one(n):        # O(log n)
{log}    while n > 1: n //= 2
{lin}def total(items):              # O(n)
{lin}    return sum(items)
{nlog}def sort_copy(items):          # O(n log n)
{nlog}    return sorted(items)
{quad}def has_duplicate(items):     # O(n²)
{quad}    for a in items:
{quad}        for b in items: ...`,
    javascript: `
{const}const first = (items) => items[0];              // O(1)
{log}function halveUntilOne(n) {                     // O(log n)
{log}  while (n > 1) n = Math.floor(n / 2);
{log}}
{lin}const total = (items) => items.reduce((s, x) => s + x, 0); // O(n)
{nlog}const sortCopy = (items) => [...items].sort((a, b) => a - b); // O(n log n)
{quad}function hasDuplicate(items) {                 // O(n²)
{quad}  for (const a of items)
{quad}    for (const b of items) { /* compare */ }
{quad}}`,
    java: `
{const}int first(int[] items) { return items[0]; }   // O(1)
{log}void halveUntilOne(int n) {                     // O(log n)
{log}    while (n > 1) n /= 2;
{log}}
{lin}int total(int[] items) {                        // O(n)
{lin}    int s = 0; for (int x : items) s += x; return s;
{lin}}
{nlog}int[] sortCopy(int[] items) {                  // O(n log n)
{nlog}    int[] c = items.clone(); Arrays.sort(c); return c;
{nlog}}
{quad}boolean hasDuplicate(int[] items) {            // O(n²)
{quad}    for (int a : items) for (int b : items) { /* compare */ }
{quad}    return false;
{quad}}`,
    cpp: `
{const}int first(const vector<int>& v) { return v[0]; }   // O(1)
{log}void halveUntilOne(int n) {                          // O(log n)
{log}    while (n > 1) n /= 2;
{log}}
{lin}int total(const vector<int>& v) {                    // O(n)
{lin}    int s = 0; for (int x : v) s += x; return s;
{lin}}
{nlog}vector<int> sortCopy(vector<int> v) {               // O(n log n)
{nlog}    sort(v.begin(), v.end()); return v;
{nlog}}
{quad}bool hasDuplicate(const vector<int>& v) {           // O(n²)
{quad}    for (int a : v) for (int b : v) { /* compare */ }
{quad}    return false;
{quad}}`,
  },
  trace: (n) => {
    const frames: Frame[] = [
      {
        title: "Steps, not seconds",
        kind: "idea",
        text: `A fast laptop and a slow phone disagree on seconds, but they agree on how many steps an algorithm takes. Here are five algorithms, each handed ${n} items.`,
        visual: visual(n),
        note: "Big-O answers one question: when the input doubles, what happens to the work?",
      },
      {
        title: "O(1): the work never changes",
        kind: "step",
        line: "const",
        text: "Reading the first item takes one step whether the list has 4 items or 4 million.",
        visual: visual(n, "const"),
        vars: [{ name: "steps", value: "1" }],
      },
      {
        title: "O(log n): halve and repeat",
        kind: "step",
        line: "log",
        text: `Each step throws half of the remaining work away. ${n} items need only ${classes[1].f(n)} steps. Doubling n adds just one more.`,
        visual: visual(n, "log"),
        vars: [{ name: "steps", value: String(classes[1].f(n)) }],
        predict: {
          question:
            "With a million items, roughly how many halving steps are needed?",
          options: ["About 20", "About 1,000", "About 500,000"],
          answer: 0,
          explain:
            "2²⁰ is about a million, so about 20 halvings get you down to one item.",
        },
      },
      {
        title: "O(n): one look per item",
        kind: "step",
        line: "lin",
        text: `Adding up a list means touching every item once: ${n} items, ${n} steps. Twice the data, twice the work.`,
        visual: visual(n, "lin"),
        vars: [{ name: "steps", value: String(n) }],
      },
      {
        title: "O(n log n): the good sorts",
        kind: "step",
        line: "nlog",
        text: "Merge sort and friends do a linear pass at each of log n levels. It is the usual price of sorting by comparison.",
        visual: visual(n, "nlog"),
        vars: [{ name: "steps", value: String(classes[3].f(n)) }],
      },
      {
        title: "O(n²): a loop inside a loop",
        kind: "step",
        line: "quad",
        text: `Comparing every item with every other item costs ${n} × ${n} = ${n * n} steps. Twice the data means four times the work.`,
        visual: visual(n, "quad"),
        vars: [{ name: "steps", value: String(n * n) }],
        predict: {
          question:
            "If n goes from 1,000 to 2,000, how much more work does an O(n²) algorithm do?",
          options: ["2× more", "4× more", "Same amount"],
          answer: 1,
          explain: "(2n)² = 4n², so the work quadruples.",
        },
      },
      {
        title: "Compare them side by side",
        kind: "result",
        text: "Change n in the input box and replay. The small classes barely move while O(n²) explodes. Most interview optimisations turn an O(n²) idea into O(n) or O(n log n).",
        visual: visual(n),
        note: "Big-O drops constants: 3n + 7 is still O(n).",
      },
    ];
    return frames;
  },
  takeaways: [
    "Big-O describes how work grows with input size n, not raw speed.",
    "Constants and small terms are dropped: 2n + 5 is O(n).",
    "O(1) < O(log n) < O(n) < O(n log n) < O(n²) for large n.",
  ],
  practice: ["Sum of Two Numbers", "Plus One"],
};

export default lesson;
