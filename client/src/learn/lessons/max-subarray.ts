import type { Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { parseNumberList } from "./parse";

const lesson: Lesson<number[]> = {
  slug: "max-subarray",
  chapter: "arrays-strings",
  title: "Maximum subarray",
  tagline: "Keep extending a run while it helps; restart the moment it hurts.",
  minutes: 5,
  level: "Intermediate",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    note: "Often called Kadane's algorithm.",
  },
  input: {
    label: "Numbers (negatives allowed)",
    hint: "3 to 12 whole numbers from −20 to 20. Example: −2, 1, −3, 4, −1, 2, 1, −5, 4",
    defaultValue: [-2, 1, -3, 4, -1, 2, 1, -5, 4],
    presets: [
      { label: "Mixed", value: [-2, 1, -3, 4, -1, 2, 1, -5, 4] },
      { label: "Restart helps", value: [5, -9, 3, 4, -1, 6, -2] },
      { label: "All negative", value: [-6, -2, -8, -3] },
    ],
    format: (v) => v.join(", "),
    parse: (text) => {
      const parts = text
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((p) => p.replace("−", "-"));
      const v = parts.map(Number);
      if (v.length < 3 || v.length > 12)
        return { error: "Use 3 to 12 numbers." };
      if (v.some((x) => !Number.isInteger(x) || x < -20 || x > 20))
        return { error: "Whole numbers from −20 to 20 only." };
      return { value: v };
    },
    freeText: true,
  },
  code: {
    python: `
{def}def max_subarray(a):
{init}    cur = best = a[0]
{loop}    for x in a[1:]:
{choose}        cur = max(x, cur + x)     # extend or restart
{best}        best = max(best, cur)
{done}    return best`,
    javascript: `
{def}function maxSubarray(a) {
{init}  let cur = a[0], best = a[0];
{loop}  for (let i = 1; i < a.length; i++) {
{choose}    cur = Math.max(a[i], cur + a[i]);
{best}    best = Math.max(best, cur);
{loop}  }
{done}  return best;
{def}}`,
    java: `
{def}int maxSubarray(int[] a) {
{init}    int cur = a[0], best = a[0];
{loop}    for (int i = 1; i < a.length; i++) {
{choose}        cur = Math.max(a[i], cur + a[i]);
{best}        best = Math.max(best, cur);
{loop}    }
{done}    return best;
{def}}`,
    cpp: `
{def}int maxSubarray(const vector<int>& a) {
{init}    int cur = a[0], best = a[0];
{loop}    for (size_t i = 1; i < a.size(); i++) {
{choose}        cur = max(a[i], cur + a[i]);
{best}        best = max(best, cur);
{loop}    }
{done}    return best;
{def}}`,
  },
  trace: (a) => {
    const r = new Recorder();
    const items = a.map((value, id) => ({ id, value, label: `${value}` }));
    let start = 0;
    let cur = a[0];
    let best = a[0];
    let bestRange: [number, number] = [0, 0];
    const view = (
      i: number,
      extra: Record<number, "compare" | "found"> = {},
    ) => {
      const marks: Record<number, "active" | "compare" | "found" | "dim"> = {};
      a.forEach((_, k) => (marks[k] = k >= start && k <= i ? "active" : "dim"));
      return {
        kind: "array" as const,
        mode: "cells" as const,
        items,
        marks: { ...marks, ...extra },
        pointers: [
          { label: "run start", index: start, tone: "muted" as const },
          { label: "i", index: i },
        ],
      };
    };
    r.push({
      title: "Start a run",
      kind: "idea",
      line: "init",
      text: `cur is the best sum of a run ending at the current index; best is the best seen anywhere. Both start at a[0] = ${a[0]}.`,
      visual: view(0),
      vars: vars({ cur, best }),
    });
    for (let i = 1; i < a.length; i++) {
      const extend = cur + a[i];
      const restart = a[i] > extend;
      r.push({
        title: `Index ${i}: ${a[i]}`,
        kind: "step",
        line: "choose",
        text: `Either extend the current run (${cur} + ${a[i]} = ${extend}) or start fresh at ${a[i]}.`,
        visual: view(i - 1, { [i]: "compare" }),
        vars: vars({ cur, "a[i]": a[i], extend }),
        predict: r.maybeAsk(2, () =>
          cur < 0 || i === 1
            ? ask(
                `Extend to ${extend} or restart at ${a[i]}?`,
                restart ? "Restart" : "Extend",
                [restart ? "Extend" : "Restart"],
                restart
                  ? `The old run sums to ${cur}, which is negative: dragging it along only lowers the total.`
                  : `The old run is worth ${cur} ≥ 0, so keeping it can only help.`,
                i,
              )
            : undefined,
        ),
      });
      if (restart) start = i;
      cur = Math.max(a[i], extend);
      const improved = cur > best;
      if (improved) {
        best = cur;
        bestRange = [start, i];
      }
      r.push({
        title: restart ? "Restart here" : "Extend the run",
        kind: "step",
        line: improved ? "best" : "choose",
        text: `cur = ${cur}.${improved ? ` That beats best, so best = ${best}.` : ` best stays ${best}.`}`,
        visual: view(i),
        vars: vars({ cur, best }),
      });
    }
    const marks: Record<number, "found"> = {};
    for (let k = bestRange[0]; k <= bestRange[1]; k++) marks[k] = "found";
    r.push({
      title: `Best sum: ${best}`,
      kind: "result",
      line: "done",
      text: `The best run is indices ${bestRange[0]}..${bestRange[1]}. One pass, constant memory.`,
      visual: { kind: "array", mode: "cells", items, marks },
      vars: vars({ best }),
    });
    return r.frames;
  },
  verify: (a, frames) => {
    let best = -Infinity;
    for (let i = 0; i < a.length; i++) {
      let s = 0;
      for (let j = i; j < a.length; j++) best = Math.max(best, (s += a[j]));
    }
    return frames[frames.length - 1].title === `Best sum: ${best}`
      ? null
      : `expected ${best}`;
  },
  takeaways: [
    "A run with a negative total never helps what comes next: drop it.",
    "Track the best run ending here and the best overall.",
    "O(n) instead of checking all O(n²) ranges.",
  ],
  practice: ["Max Consecutive Ones"],
};
export default lesson;
