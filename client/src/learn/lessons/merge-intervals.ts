import type { GridVisual, Lesson } from "../types";
import { ask, presetInput, Recorder, vars } from "./helpers";

type Interval = [number, number];

const fmt = (iv: Interval) => `[${iv[0]},${iv[1]}]`;

const lesson: Lesson<Interval[]> = {
  slug: "merge-intervals",
  chapter: "arrays-strings",
  title: "Merge intervals",
  tagline:
    "Sort by start time, then glue each interval onto the last one if they overlap.",
  minutes: 5,
  level: "Intermediate",
  complexity: { time: "O(n log n)", space: "O(n)" },
  input: {
    ...presetInput(
      "Intervals",
      "Pick a set of meetings, or type pairs like 1-3, 2-6, 8-10.",
      [
        {
          label: "Meetings",
          value: [
            [1, 3],
            [8, 10],
            [2, 6],
            [15, 18],
            [9, 12],
          ] as Interval[],
        },
        {
          label: "Chain",
          value: [
            [1, 4],
            [3, 5],
            [5, 7],
            [10, 11],
          ] as Interval[],
        },
        {
          label: "Nested",
          value: [
            [2, 12],
            [3, 4],
            [6, 9],
            [14, 16],
          ] as Interval[],
        },
      ],
    ),
    format: (v) => v.map(([a, b]) => `${a}-${b}`).join(", "),
    parse: (text) => {
      const parts = text.split(/[,\s]+/).filter(Boolean);
      const out: Interval[] = [];
      for (const p of parts) {
        const m = p.match(/^(\d+)-(\d+)$/);
        if (!m) return { error: `"${p}" should look like 2-6.` };
        const a = +m[1];
        const b = +m[2];
        if (a >= b || b > 20)
          return { error: "Each interval needs start < end ≤ 20." };
        out.push([a, b]);
      }
      if (out.length < 2 || out.length > 7)
        return { error: "Use 2 to 7 intervals." };
      return { value: out };
    },
    freeText: true,
  },
  code: {
    python: `
{sort}def merge(intervals):
{sort}    intervals.sort(key=lambda iv: iv[0])
{init}    out = [intervals[0]]
{loop}    for start, end in intervals[1:]:
{overlap}        if start <= out[-1][1]:
{overlap}            out[-1][1] = max(out[-1][1], end)
{append}        else:
{append}            out.append([start, end])
{done}    return out`,
    javascript: `
{sort}function merge(intervals) {
{sort}  intervals.sort((x, y) => x[0] - y[0]);
{init}  const out = [intervals[0]];
{loop}  for (const [start, end] of intervals.slice(1)) {
{overlap}    const last = out[out.length - 1];
{overlap}    if (start <= last[1]) last[1] = Math.max(last[1], end);
{append}    else out.push([start, end]);
{loop}  }
{done}  return out;
{sort}}`,
    java: `
{sort}List<int[]> merge(int[][] iv) {
{sort}    Arrays.sort(iv, (x, y) -> x[0] - y[0]);
{init}    List<int[]> out = new ArrayList<>(List.of(iv[0]));
{loop}    for (int k = 1; k < iv.length; k++) {
{overlap}        int[] last = out.get(out.size() - 1);
{overlap}        if (iv[k][0] <= last[1]) last[1] = Math.max(last[1], iv[k][1]);
{append}        else out.add(iv[k]);
{loop}    }
{done}    return out;
{sort}}`,
    cpp: `
{sort}vector<array<int,2>> merge(vector<array<int,2>> iv) {
{sort}    sort(iv.begin(), iv.end());
{init}    vector<array<int,2>> out{iv[0]};
{loop}    for (size_t k = 1; k < iv.size(); k++) {
{overlap}        if (iv[k][0] <= out.back()[1]) out.back()[1] = max(out.back()[1], iv[k][1]);
{append}        else out.push_back(iv[k]);
{loop}    }
{done}    return out;
{sort}}`,
  },
  trace: (input) => {
    const r = new Recorder();
    const maxT = Math.max(...input.map((iv) => iv[1]));
    const cols = maxT + 1;
    const timeline = (
      rows: {
        label: string;
        iv: Interval;
        mark?: "active" | "compare" | "found" | "sorted" | "dim";
      }[],
      title: string,
    ): GridVisual => ({
      kind: "grid",
      title,
      cells: rows.map(() => Array.from({ length: cols }, () => null)),
      rowLabels: rows.map((x) => x.label),
      colLabels: Array.from({ length: cols }, (_, i) =>
        i % 2 === 0 ? `${i}` : "",
      ),
      marks: Object.fromEntries(
        rows.flatMap((row, ri) =>
          Array.from({ length: row.iv[1] - row.iv[0] + 1 }, (_, k) => [
            `${ri},${row.iv[0] + k}`,
            row.mark ?? "sorted",
          ]),
        ),
      ),
    });
    const sorted = [...input].sort((a, b) => a[0] - b[0]);
    r.push({
      title: "Overlapping meetings",
      kind: "idea",
      line: "sort",
      text: "Each row is an interval on a timeline. We want the fewest blocks that cover the same times. First, sort by start.",
      visual: timeline(
        input.map((iv) => ({ label: fmt(iv), iv })),
        "input",
      ),
    });
    const out: Interval[] = [[...sorted[0]] as Interval];
    const view = (k: number, mark: "active" | "compare" | "found") =>
      timeline(
        [
          ...sorted.map((iv, i) => ({
            label: fmt(iv),
            iv,
            mark:
              i === k ? mark : i < k ? ("dim" as const) : ("sorted" as const),
          })),
          ...out.map((iv, i) => ({
            label: `out ${i + 1}`,
            iv,
            mark:
              i === out.length - 1 ? ("found" as const) : ("sorted" as const),
          })),
        ],
        "sorted input + merged output",
      );
    r.push({
      title: "Sorted by start",
      kind: "step",
      line: "init",
      text: `Now overlaps can only happen with the most recent output block. Start the output with ${fmt(sorted[0])}.`,
      visual: view(0, "found"),
      vars: vars({ output: out.map(fmt) }),
    });
    for (let k = 1; k < sorted.length; k++) {
      const [s, e] = sorted[k];
      const last = out[out.length - 1];
      const overlap = s <= last[1];
      r.push({
        title: `Check ${fmt(sorted[k])}`,
        kind: "step",
        line: "loop",
        text: `Compare its start ${s} with the end of the last output block ${fmt(last)}.`,
        visual: view(k, "compare"),
        vars: vars({ start: s, "last end": last[1] }),
        predict: r.maybeAsk(2, () =>
          ask(
            `Does ${fmt(sorted[k])} overlap ${fmt(last)}?`,
            overlap ? "Yes, merge" : "No, new block",
            [overlap ? "No, new block" : "Yes, merge"],
            overlap
              ? `${s} ≤ ${last[1]}, so they touch or overlap.`
              : `${s} > ${last[1]}: there is a gap.`,
            k,
          ),
        ),
      });
      if (overlap) last[1] = Math.max(last[1], e);
      else out.push([s, e]);
      r.push({
        title: overlap ? `Merge → ${fmt(last)}` : `New block ${fmt([s, e])}`,
        kind: "step",
        line: overlap ? "overlap" : "append",
        text: overlap
          ? `Extend the end to max(${last[1] === e ? "" : ""}${Math.max(last[1], e)}).`
          : "There is a gap, so this interval starts a new block.",
        visual: view(k, "active"),
        vars: vars({ output: out.map(fmt) }),
      });
    }
    r.push({
      title: `${out.length} merged block${out.length > 1 ? "s" : ""}`,
      kind: "result",
      line: "done",
      text: `Result: ${out.map(fmt).join(", ")}. Sorting costs O(n log n); the merge pass is O(n).`,
      visual: timeline(
        out.map((iv, i) => ({ label: `out ${i + 1}`, iv, mark: "found" })),
        "merged",
      ),
      vars: vars({ output: out.map(fmt) }),
    });
    return r.frames;
  },
  takeaways: [
    "Sort by start so overlaps are always with the last block.",
    "Overlap test: start ≤ last.end.",
    "Merge by extending last.end = max(last.end, end).",
  ],
  practice: ["Construct the Rectangle"],
};
export default lesson;
