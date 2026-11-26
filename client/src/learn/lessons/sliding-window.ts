import type { Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { parseNumberList } from "./parse";

type Input = { values: number[]; k: number };

const lesson: Lesson<Input> = {
  slug: "sliding-window",
  chapter: "arrays-strings",
  title: "Sliding window",
  tagline:
    "Reuse the previous window's sum: add the new item, drop the old one.",
  minutes: 5,
  level: "Beginner",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    note: "Recomputing every window from scratch would be O(n·k).",
  },
  input: {
    label: "Numbers | window size k",
    hint: "Find the window of k consecutive numbers with the largest sum. Example: 2, 1, 5, 1, 3, 2 | 3",
    defaultValue: { values: [4, 2, 12, 3, 8, 1, 9, 6, 2], k: 3 },
    presets: [
      { label: "k = 3", value: { values: [4, 2, 12, 3, 8, 1, 9, 6, 2], k: 3 } },
      { label: "k = 2", value: { values: [5, 1, 3, 7, 2, 6], k: 2 } },
      { label: "k = 4", value: { values: [1, 9, 2, 8, 3, 7, 4, 6], k: 4 } },
    ],
    format: (i) => `${i.values.join(", ")} | ${i.k}`,
    parse: (text) => {
      const [a, b] = text.split("|");
      if (b === undefined) return { error: "Add | and a window size." };
      const list = parseNumberList(a, { min: 3, max: 12 });
      if ("error" in list) return { error: list.error ?? "Invalid list" };
      const k = Number(b.trim());
      if (!Number.isInteger(k) || k < 1 || k >= list.value.length)
        return { error: `k must be 1 to ${list.value.length - 1}.` };
      return { value: { values: list.value, k } };
    },
    freeText: true,
  },
  code: {
    python: `
{def}def best_window(a, k):
{first}    window = sum(a[:k])
{first}    best = window
{slide}    for i in range(k, len(a)):
{update}        window += a[i] - a[i - k]
{best}        best = max(best, window)
{done}    return best`,
    javascript: `
{def}function bestWindow(a, k) {
{first}  let window = 0; for (let i = 0; i < k; i++) window += a[i];
{first}  let best = window;
{slide}  for (let i = k; i < a.length; i++) {
{update}    window += a[i] - a[i - k];
{best}    best = Math.max(best, window);
{slide}  }
{done}  return best;
{def}}`,
    java: `
{def}int bestWindow(int[] a, int k) {
{first}    int window = 0; for (int i = 0; i < k; i++) window += a[i];
{first}    int best = window;
{slide}    for (int i = k; i < a.length; i++) {
{update}        window += a[i] - a[i - k];
{best}        best = Math.max(best, window);
{slide}    }
{done}    return best;
{def}}`,
    cpp: `
{def}int bestWindow(const vector<int>& a, int k) {
{first}    int window = accumulate(a.begin(), a.begin() + k, 0);
{first}    int best = window;
{slide}    for (int i = k; i < (int)a.size(); i++) {
{update}        window += a[i] - a[i - k];
{best}        best = max(best, window);
{slide}    }
{done}    return best;
{def}}`,
  },
  trace: ({ values, k }) => {
    const r = new Recorder();
    const items = values.map((value, id) => ({ id, value }));
    const view = (
      lo: number,
      hi: number,
      add?: number,
      drop?: number,
      found?: [number, number],
    ) => {
      const marks: Record<
        number,
        "active" | "compare" | "found" | "swap" | "dim"
      > = {};
      values.forEach(
        (_, i) => (marks[i] = i >= lo && i <= hi ? "active" : "dim"),
      );
      if (add !== undefined) marks[add] = "compare";
      if (drop !== undefined) marks[drop] = "swap";
      if (found) for (let i = found[0]; i <= found[1]; i++) marks[i] = "found";
      return {
        kind: "array" as const,
        mode: "bars" as const,
        items,
        marks,
        pointers: [
          { label: "start", index: lo, tone: "muted" as const },
          { label: "end", index: hi },
        ],
      };
    };
    let window = values.slice(0, k).reduce((s, v) => s + v, 0);
    let best = window;
    let bestAt = 0;
    r.push({
      title: `First window of ${k}`,
      kind: "idea",
      line: "first",
      text: `Add up the first ${k} numbers once: ${values.slice(0, k).join(" + ")} = ${window}. From now on we never re-add a whole window.`,
      visual: view(0, k - 1),
      vars: vars({ window, best }),
    });
    for (let i = k; i < values.length; i++) {
      const lo = i - k + 1;
      const next = window + values[i] - values[i - k];
      r.push({
        title: `Slide to [${lo}..${i}]`,
        kind: "step",
        line: "update",
        text: `${values[i]} enters on the right (orange) and ${values[i - k]} leaves on the left (red). The new sum is ${window} + ${values[i]} − ${values[i - k]}.`,
        visual: view(lo - 1, i, i, i - k),
        vars: vars({ window, entering: values[i], leaving: values[i - k] }),
        predict: r.maybeAsk(1, () =>
          ask(
            `What is the new window sum?`,
            `${next}`,
            [
              `${window + values[i]}`,
              `${next + 1}`,
              `${window - values[i - k]}`,
            ],
            `${window} + ${values[i]} − ${values[i - k]} = ${next}. Two operations, regardless of k.`,
          ),
        ),
      });
      window = next;
      const improved = window > best;
      if (improved) {
        best = window;
        bestAt = lo;
      }
      r.push({
        title: improved ? `New best: ${best}` : `Sum ${window}`,
        kind: "step",
        line: "best",
        text: improved
          ? `${window} beats the previous best, so remember this window.`
          : `${window} is not better than ${best}.`,
        visual: view(lo, i),
        vars: vars({ window, best }),
      });
    }
    r.push({
      title: `Best window sums to ${best}`,
      kind: "result",
      line: "done",
      text: `The best window is indices ${bestAt}..${bestAt + k - 1}. Each step did O(1) work, so the whole scan is O(n).`,
      visual: view(bestAt, bestAt + k - 1, undefined, undefined, [
        bestAt,
        bestAt + k - 1,
      ]),
      vars: vars({ best }),
    });
    return r.frames;
  },
  verify: ({ values, k }, frames) => {
    let best = -Infinity;
    for (let i = 0; i + k <= values.length; i++)
      best = Math.max(
        best,
        values.slice(i, i + k).reduce((s, v) => s + v, 0),
      );
    return frames[frames.length - 1].title === `Best window sums to ${best}`
      ? null
      : `expected ${best}`;
  },
  takeaways: [
    "A window is a contiguous range that moves one step at a time.",
    "Update the running value with what enters and what leaves.",
    "Turns O(n·k) into O(n).",
  ],
  practice: [
    "Max Consecutive Ones",
    "Minimum Changes to Make Alternating Binary String",
  ],
};
export default lesson;
