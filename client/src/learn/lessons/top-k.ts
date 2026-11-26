import type { Lesson } from "../types";
import { ask, numberListInput, Recorder, vars } from "./helpers";
import { heapVisual } from "./tree-utils";

const K = 3;

const lesson: Lesson<number[]> = {
  slug: "top-k",
  chapter: "heaps",
  title: "Top K elements",
  tagline:
    "Keep a small min-heap of the K best so far; its root is the bar to beat.",
  minutes: 6,
  level: "Intermediate",
  complexity: {
    time: "O(n log k)",
    space: "O(k)",
    note: "Much less than sorting everything when k is small.",
  },
  input: numberListInput(
    "Values (find the top 3)",
    [4, 9, 2, 7, 5, 11, 3, 8],
    [
      { label: "Mixed", value: [4, 9, 2, 7, 5, 11, 3, 8] },
      { label: "Rising", value: [1, 2, 3, 4, 5, 6] },
      { label: "Falling", value: [9, 8, 7, 6, 5, 4] },
    ],
    { min: 4, max: 10 },
  ),
  code: {
    python: `
{def}def top_k(nums, k):
{init}    heap = []                          # min-heap of size k
{loop}    for x in nums:
{fill}        if len(heap) < k: heapq.heappush(heap, x)
{beat}        elif x > heap[0]:              # beats the weakest of the top k
{beat}            heapq.heapreplace(heap, x)
{skip}        # else: x can't be in the top k
{done}    return sorted(heap, reverse=True)`,
    javascript: `
{def}function topK(nums, k) {
{init}  const heap = new MinHeap();
{loop}  for (const x of nums) {
{fill}    if (heap.size < k) heap.push(x);
{beat}    else if (x > heap.peek()) { heap.pop(); heap.push(x); }
{skip}    // else: x can't be in the top k
{loop}  }
{done}  return heap.toArray().sort((a, b) => b - a);
{def}}`,
    java: `
{def}List<Integer> topK(int[] nums, int k) {
{init}    PriorityQueue<Integer> heap = new PriorityQueue<>();   // min-heap
{loop}    for (int x : nums) {
{fill}        if (heap.size() < k) heap.offer(x);
{beat}        else if (x > heap.peek()) { heap.poll(); heap.offer(x); }
{skip}        // else: x can't be in the top k
{loop}    }
{done}    List<Integer> out = new ArrayList<>(heap); out.sort(Collections.reverseOrder()); return out;
{def}}`,
    cpp: `
{def}vector<int> topK(const vector<int>& nums, int k) {
{init}    priority_queue<int, vector<int>, greater<int>> heap;   // min-heap
{loop}    for (int x : nums) {
{fill}        if ((int)heap.size() < k) heap.push(x);
{beat}        else if (x > heap.top()) { heap.pop(); heap.push(x); }
{skip}        // else: x can't be in the top k
{loop}    }
{done}    vector<int> out; while (!heap.empty()) { out.push_back(heap.top()); heap.pop(); }
{done}    reverse(out.begin(), out.end()); return out;
{def}}`,
  },
  trace: (nums) => {
    const r = new Recorder();
    const h: number[] = [];
    const push = (x: number) => {
      h.push(x);
      let i = h.length - 1;
      while (i > 0 && h[(i - 1) >> 1] > h[i]) {
        [h[i], h[(i - 1) >> 1]] = [h[(i - 1) >> 1], h[i]];
        i = (i - 1) >> 1;
      }
    };
    const replaceTop = (x: number) => {
      h[0] = x;
      let i = 0;
      for (;;) {
        let c = i;
        for (const j of [2 * i + 1, 2 * i + 2])
          if (j < h.length && h[j] < h[c]) c = j;
        if (c === i) break;
        [h[i], h[c]] = [h[c], h[i]];
        i = c;
      }
    };
    const view = (
      marks: Record<number, "active" | "found" | "swap" | "compare"> = {},
      cur?: number,
    ) =>
      heapVisual(h, {
        marks,
        arrayLabel: `min-heap of the best ${K}`,
        caption:
          cur === undefined
            ? `input: ${nums.join(", ")}`
            : `input: ${nums.map((v, i) => (i === cur ? `[${v}]` : `${v}`)).join(", ")}`,
      });
    r.push({
      title: `Top ${K} without sorting`,
      kind: "idea",
      line: "init",
      text: `Keep the best ${K} values seen so far in a min-heap. The root is the weakest of them: any new value must beat it to get in.`,
      visual: view(),
    });
    nums.forEach((x, i) => {
      if (h.length < K) {
        push(x);
        r.push({
          title: `Add ${x}`,
          kind: "step",
          line: "fill",
          text: `Fewer than ${K} values kept, so ${x} goes in.`,
          visual: view({ [h.indexOf(x)]: "found" }, i),
          vars: vars({ x, weakest: h[0] }),
        });
        return;
      }
      const beats = x > h[0];
      r.push({
        title: `${x} vs weakest ${h[0]}`,
        kind: "step",
        line: beats ? "beat" : "skip",
        text: `Compare ${x} with the root, ${h[0]}.`,
        visual: view({ 0: "compare" }, i),
        predict: r.maybeAsk(2, () =>
          ask(
            `The top ${K} so far are {${[...h].sort((a, b) => b - a).join(", ")}}. Does ${x} get in?`,
            beats ? `Yes, ${h[0]} drops out` : "No, skip it",
            [beats ? "No, skip it" : `Yes, ${h[0]} drops out`],
            beats
              ? `${x} > ${h[0]}, the weakest of the top ${K}.`
              : `${x} ≤ ${h[0]}, so it is not better than any of the top ${K}.`,
            i,
          ),
        ),
      });
      if (beats) {
        const out = h[0];
        replaceTop(x);
        r.push({
          title: `${x} replaces ${out}`,
          kind: "step",
          line: "beat",
          text: `Pop ${out} and push ${x}. The heap re-settles; the new bar is ${h[0]}.`,
          visual: view({ [h.indexOf(x)]: "found", 0: "active" }, i),
        });
      } else
        r.push({
          title: `Skip ${x}`,
          kind: "step",
          line: "skip",
          text: `${x} is not bigger than ${h[0]}. Nothing changes.`,
          visual: view({}, i),
        });
    });
    const top = [...h].sort((a, b) => b - a);
    r.push({
      title: `Top ${K}: ${top.join(", ")}`,
      kind: "result",
      line: "done",
      text: `Each value cost at most one O(log ${K}) heap operation. For a million values and k = 10, that is far cheaper than sorting.`,
      visual: view(),
    });
    return r.frames;
  },
  verify: (nums, frames) =>
    frames[frames.length - 1].title ===
    `Top ${K}: ${[...nums]
      .sort((a, b) => b - a)
      .slice(0, K)
      .join(", ")}`
      ? null
      : "wrong top k",
  takeaways: [
    "Use a min-heap of size k to find the k largest.",
    "The root is the bar a new value must beat.",
    "O(n log k) time and O(k) memory.",
  ],
  practice: ["Kth Largest Element in an Array", "Top K Frequent Elements"],
};
export default lesson;
