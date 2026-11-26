import type { Lesson, TreeVisual } from "../types";
import { ask, numberListInput, Recorder, vars } from "./helpers";

const lesson: Lesson<number[]> = {
  slug: "median-of-a-stream",
  chapter: "heaps",
  title: "Median of a stream",
  tagline:
    "Two heaps hold the smaller half and the larger half; the median sits at their tops.",
  minutes: 7,
  level: "Advanced",
  complexity: { time: "O(log n) add, O(1) median", space: "O(n)" },
  input: numberListInput(
    "Stream",
    [5, 15, 1, 3, 8, 7, 9],
    [
      { label: "Mixed", value: [5, 15, 1, 3, 8, 7, 9] },
      { label: "Rising", value: [1, 2, 3, 4, 5, 6] },
    ],
    { min: 3, max: 9 },
  ),
  code: {
    python: `
{init}low, high = [], []          # low: max-heap (store -x), high: min-heap
{add}def add(x):
{add}    heapq.heappush(low, -x)                          # 1. into low
{move}    heapq.heappush(high, -heapq.heappop(low))        # 2. low's max to high
{fix}    if len(high) > len(low):                         # 3. keep low >= high
{fix}        heapq.heappush(low, -heapq.heappop(high))
{med}def median():
{med}    return -low[0] if len(low) > len(high) else (-low[0] + high[0]) / 2`,
    javascript: `
{init}const low = new MaxHeap(), high = new MinHeap();
{add}function add(x) {
{add}  low.push(x);
{move}  high.push(low.pop());
{fix}  if (high.size > low.size) low.push(high.pop());
{add}}
{med}const median = () => low.size > high.size ? low.peek() : (low.peek() + high.peek()) / 2;`,
    java: `
{init}PriorityQueue<Integer> low = new PriorityQueue<>(Collections.reverseOrder()), high = new PriorityQueue<>();
{add}void add(int x) {
{add}    low.offer(x);
{move}    high.offer(low.poll());
{fix}    if (high.size() > low.size()) low.offer(high.poll());
{add}}
{med}double median() { return low.size() > high.size() ? low.peek() : (low.peek() + high.peek()) / 2.0; }`,
    cpp: `
{init}priority_queue<int> low; priority_queue<int, vector<int>, greater<int>> high;
{add}void add(int x) {
{add}    low.push(x);
{move}    high.push(low.top()); low.pop();
{fix}    if (high.size() > low.size()) { low.push(high.top()); high.pop(); }
{add}}
{med}double median() { return low.size() > high.size() ? low.top() : (low.top() + high.top()) / 2.0; }`,
  },
  trace: (nums) => {
    const r = new Recorder();
    const low: number[] = [];
    const high: number[] = [];
    const fmt = (m: number) => (Number.isInteger(m) ? `${m}` : m.toFixed(1));
    const median = () =>
      low.length > high.length
        ? Math.max(...low)
        : (Math.max(...low) + Math.min(...high)) / 2;
    // Show both halves as a sorted strip: low (max on right) | high (min on left)
    const view = (
      marks: Record<number, "active" | "found" | "compare"> = {},
      caption?: string,
    ): TreeVisual => {
      const l = [...low].sort((a, b) => a - b);
      const h = [...high].sort((a, b) => a - b);
      const items = [...l.map(String), "|", ...h.map(String)];
      const m: Record<number, "active" | "found" | "compare" | "pivot"> = {};
      if (l.length) m[l.length - 1] = "pivot";
      if (h.length) m[l.length + 1] = "pivot";
      Object.assign(m, marks);
      return {
        kind: "tree",
        nodes: [],
        edges: [],
        height: 4,
        array: {
          label: `low half (max-heap, ${l.length})   |   high half (min-heap, ${h.length})`,
          items,
          marks: m,
        },
        caption,
      };
    };
    const pos = (x: number, side: "low" | "high") => {
      const l = [...low].sort((a, b) => a - b);
      const h = [...high].sort((a, b) => a - b);
      return side === "low" ? l.lastIndexOf(x) : l.length + 1 + h.indexOf(x);
    };
    r.push({
      title: "Split the stream in two",
      kind: "idea",
      line: "init",
      text: "Keep the smaller half in a max-heap and the larger half in a min-heap. Their tops (purple) meet in the middle, so the median is always right there. Low may hold one extra value.",
      visual: view(),
    });
    nums.forEach((x, k) => {
      low.push(x);
      const top = Math.max(...low);
      low.splice(low.indexOf(top), 1);
      high.push(top);
      let moved = "";
      if (high.length > low.length) {
        const mn = Math.min(...high);
        high.splice(high.indexOf(mn), 1);
        low.push(mn);
        moved = ` High got bigger than low, so its smallest (${mn}) moves back to low.`;
      }
      const med = median();
      const predict =
        k >= 2
          ? r.maybeAsk(2, () => {
              const wrong = [
                fmt(x),
                fmt(nums.slice(0, k + 1).reduce((s, v) => s + v, 0) / (k + 1)),
                fmt(Math.max(...low)),
              ].filter((w) => w !== fmt(med));
              return ask(
                `After adding ${x}, what is the median?`,
                fmt(med),
                wrong,
                low.length > high.length
                  ? `Low has one extra value, so the median is its top: ${fmt(med)}.`
                  : `The halves are equal, so average the two tops: ${fmt(med)}.`,
                k,
              );
            })
          : undefined;
      if (predict)
        r.push({
          title: `Add ${x}`,
          kind: "step",
          line: "fix",
          text: `${x} is placed and the halves are rebalanced.${moved}`,
          visual: view({
            [low.includes(x) ? pos(x, "low") : pos(x, "high")]: "active",
          }),
          predict,
        });
      r.push({
        title: `Median ${fmt(med)}`,
        kind: "step",
        line: "med",
        text: `${predict ? "" : `Add ${x}: it passes through low, low's max goes to high.${moved} `}${low.length > high.length ? `Low has ${low.length}, high has ${high.length}: the median is low's top, ${fmt(med)}.` : `Both halves have ${low.length}: the median is (${Math.max(...low)} + ${Math.min(...high)}) / 2 = ${fmt(med)}.`}`,
        visual: view({
          [low.includes(x) ? pos(x, "low") : pos(x, "high")]: "found",
        }),
        vars: vars({ x, low: low.length, high: high.length, median: fmt(med) }),
      });
    });
    r.push({
      title: "Always ready",
      kind: "result",
      line: "med",
      text: `After ${nums.length} values the median is ${fmt(median())}. Each add cost a few O(log n) heap moves, and reading the median is O(1).`,
      visual: view(),
    });
    return r.frames;
  },
  legend: { pivot: "Heap top" },
  verify: (nums, frames) => {
    const s = [...nums].sort((a, b) => a - b);
    const n = s.length;
    const m = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
    return frames[frames.length - 1].text.includes(
      `median is ${Number.isInteger(m) ? m : m.toFixed(1)}.`,
    )
      ? null
      : "wrong median";
  },
  takeaways: [
    "Max-heap for the low half, min-heap for the high half.",
    "Rebalance so sizes differ by at most one.",
    "The median is one top, or the average of both.",
  ],
  practice: ["Find Median from Data Stream"],
};
export default lesson;
