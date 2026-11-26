import type { ArrayVisual, Lesson } from "../types";
import { ask, numberListInput, Recorder, vars } from "./helpers";

const K = 3;

const lesson: Lesson<number[]> = {
  slug: "monotonic-queue",
  chapter: "stacks-queues",
  title: "Monotonic queue",
  tagline:
    "The maximum of every sliding window, without rescanning the window.",
  minutes: 7,
  level: "Advanced",
  complexity: { time: "O(n)", space: "O(k)" },
  input: numberListInput(
    "Values (window of 3)",
    [1, 3, 2, 5, 4, 1, 6, 2],
    [
      { label: "Mixed", value: [1, 3, 2, 5, 4, 1, 6, 2] },
      { label: "Falling", value: [9, 8, 7, 6, 5] },
      { label: "Rising", value: [1, 2, 3, 4, 5, 6] },
    ],
    { min: 4, max: 9 },
  ),
  code: {
    python: `
{def}def window_max(a, k):
{init}    dq, out = deque(), []          # dq holds indices
{loop}    for i, x in enumerate(a):
{back}        while dq and a[dq[-1]] <= x:
{back}            dq.pop()                 # smaller values can never win
{push}        dq.append(i)
{front}        if dq[0] <= i - k:
{front}            dq.popleft()             # slid out of the window
{emit}        if i >= k - 1:
{emit}            out.append(a[dq[0]])     # front is the max
{done}    return out`,
    javascript: `
{def}function windowMax(a, k) {
{init}  const dq = [], out = [];   // use a real deque for O(1) shift
{loop}  for (let i = 0; i < a.length; i++) {
{back}    while (dq.length && a[dq.at(-1)] <= a[i]) dq.pop();
{push}    dq.push(i);
{front}    if (dq[0] <= i - k) dq.shift();
{emit}    if (i >= k - 1) out.push(a[dq[0]]);
{loop}  }
{done}  return out;
{def}}`,
    java: `
{def}List<Integer> windowMax(int[] a, int k) {
{init}    Deque<Integer> dq = new ArrayDeque<>(); List<Integer> out = new ArrayList<>();
{loop}    for (int i = 0; i < a.length; i++) {
{back}        while (!dq.isEmpty() && a[dq.peekLast()] <= a[i]) dq.pollLast();
{push}        dq.offerLast(i);
{front}        if (dq.peekFirst() <= i - k) dq.pollFirst();
{emit}        if (i >= k - 1) out.add(a[dq.peekFirst()]);
{loop}    }
{done}    return out;
{def}}`,
    cpp: `
{def}vector<int> windowMax(const vector<int>& a, int k) {
{init}    deque<int> dq; vector<int> out;
{loop}    for (int i = 0; i < (int)a.size(); i++) {
{back}        while (!dq.empty() && a[dq.back()] <= a[i]) dq.pop_back();
{push}        dq.push_back(i);
{front}        if (dq.front() <= i - k) dq.pop_front();
{emit}        if (i >= k - 1) out.push_back(a[dq.front()]);
{loop}    }
{done}    return out;
{def}}`,
  },
  trace: (a) => {
    const r = new Recorder();
    const dq: number[] = [];
    const out: number[] = [];
    const items = a.map((v, i) => ({ id: i, value: v }));
    const view = (
      i: number | null,
      marks: Record<number, "active" | "compare" | "found" | "swap"> = {},
    ): ArrayVisual => ({
      kind: "array",
      mode: "bars",
      items,
      range: i === null ? undefined : [Math.max(0, i - K + 1), i],
      marks: {
        ...Object.fromEntries(dq.map((k) => [k, "pivot" as const])),
        ...marks,
      },
      pointers: i === null ? [] : [{ label: "i", index: i, tone: "primary" }],
      buffer: {
        label: "deque (front → back)",
        items: dq.length
          ? dq.map((k) => ({ id: 100 + k, value: a[k] }))
          : [null],
      },
      caption: `window maxima: [${out.join(", ")}]`,
    });
    r.push({
      title: `Windows of ${K}`,
      kind: "idea",
      line: "init",
      text: `We want the biggest value in every run of ${K} neighbours. The deque keeps only values that could still become a maximum, in falling order, so the front is always the current max.`,
      visual: view(null),
    });
    a.forEach((x, i) => {
      const drop: number[] = [];
      for (let t = dq.length - 1; t >= 0 && a[dq[t]] <= x; t--)
        drop.push(dq[t]);
      if (drop.length) {
        r.push({
          title: `${x} beats ${drop.map((k) => a[k]).join(", ")}`,
          kind: "step",
          line: "back",
          text: `${x} is newer and at least as big, so ${drop.length === 1 ? "that value" : "those values"} can never be a window max again. Drop from the back.`,
          visual: view(i, {
            [i]: "active",
            ...Object.fromEntries(drop.map((k) => [k, "swap" as const])),
          }),
        });
        dq.splice(dq.length - drop.length, drop.length);
      }
      dq.push(i);
      r.push({
        title: `Add ${x}`,
        kind: "step",
        line: "push",
        text: `Push index ${i} (${x}) on the back. The deque reads ${dq.map((k) => a[k]).join(" ≥ ")}.`,
        visual: view(i, { [i]: "active" }),
        vars: vars({ i, deque: dq.map((k) => a[k]) }),
      });
      if (dq[0] <= i - K) {
        const gone = dq.shift()!;
        r.push({
          title: `${a[gone]} slid out`,
          kind: "step",
          line: "front",
          text: `Index ${gone} is outside the window [${i - K + 1}..${i}], so pop it from the front.`,
          visual: view(i, { [gone]: "swap" }),
        });
      }
      if (i >= K - 1) {
        const m = a[dq[0]];
        const win = a.slice(i - K + 1, i + 1);
        const predict =
          i >= K && new Set(win).size > 1
            ? r.maybeAsk(2, () =>
                ask(
                  `What is the max of window [${win.join(", ")}]?`,
                  `${m}`,
                  win.filter((v) => v !== m).map(String),
                  `The front of the deque is ${m}: the largest value still inside the window.`,
                  i,
                ),
              )
            : undefined;
        if (predict)
          r.push({
            title: "Window full",
            kind: "step",
            line: "emit",
            text: `Window [${win.join(", ")}] is complete. Where should we read its max from?`,
            visual: view(i),
            predict,
          });
        out.push(m);
        r.push({
          title: `Window max ${m}`,
          kind: "step",
          line: "emit",
          text: `Its max is the deque front: ${m}.`,
          visual: view(i, { [dq[0]]: "found" }),
        });
      }
    });
    r.push({
      title: "Every window answered",
      kind: "result",
      line: "done",
      text: `Maxima: [${out.join(", ")}]. Each index entered and left the deque at most once, so the whole scan is O(n) instead of O(n·k).`,
      visual: view(null),
    });
    return r.frames;
  },
  verify: (a, frames) => {
    const want = a.slice(K - 1).map((_, j) => Math.max(...a.slice(j, j + K)));
    return frames[frames.length - 1].text.includes(`[${want.join(", ")}]`)
      ? null
      : "wrong maxima";
  },
  legend: { pivot: "In the deque", found: "Window max", swap: "Dropped" },
  takeaways: [
    "Drop smaller values from the back: they can never win.",
    "Drop expired indices from the front.",
    "The front is always the window maximum.",
  ],
  practice: ["Sliding Window Maximum"],
};
export default lesson;
