import type { GridVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

type Iv = { name: string; s: number; e: number };

const lesson: Lesson<Iv[]> = {
  slug: "interval-scheduling",
  chapter: "greedy",
  title: "Interval scheduling",
  tagline:
    "To fit the most meetings in one room, always take the one that ends first.",
  minutes: 6,
  level: "Intermediate",
  complexity: {
    time: "O(n log n)",
    space: "O(1)",
    note: "Sorting by end time dominates.",
  },
  input: presetInput("Meetings", "Requests for one room (start–end).", [
    {
      label: "Busy day",
      value: [
        { name: "A", s: 0, e: 6 },
        { name: "B", s: 1, e: 3 },
        { name: "C", s: 2, e: 5 },
        { name: "D", s: 4, e: 7 },
        { name: "E", s: 5, e: 9 },
        { name: "F", s: 8, e: 10 },
        { name: "G", s: 6, e: 11 },
      ],
    },
    {
      label: "Long meeting trap",
      value: [
        { name: "A", s: 0, e: 10 },
        { name: "B", s: 1, e: 3 },
        { name: "C", s: 3, e: 5 },
        { name: "D", s: 5, e: 7 },
        { name: "E", s: 7, e: 9 },
      ],
    },
  ]),
  code: {
    python: `
{sort}meetings.sort(key=lambda m: m.end)       # earliest finish first
{init}chosen, free_at = [], 0
{loop}for m in meetings:
{take}    if m.start >= free_at:                # room is free: take it
{take}        chosen.append(m); free_at = m.end
{skip}    # else: overlaps the last chosen meeting, skip
{done}return chosen`,
    javascript: `
{sort}meetings.sort((a, b) => a.end - b.end);
{init}const chosen = []; let freeAt = 0;
{loop}for (const m of meetings) {
{take}  if (m.start >= freeAt) { chosen.push(m); freeAt = m.end; }
{skip}  // else: overlaps, skip
{loop}}
{done}return chosen;`,
    java: `
{sort}meetings.sort(Comparator.comparingInt(m -> m.end));
{init}List<Meeting> chosen = new ArrayList<>(); int freeAt = 0;
{loop}for (Meeting m : meetings) {
{take}    if (m.start >= freeAt) { chosen.add(m); freeAt = m.end; }
{skip}    // else: overlaps, skip
{loop}}
{done}return chosen;`,
    cpp: `
{sort}sort(meetings.begin(), meetings.end(), [](auto& a, auto& b) { return a.end < b.end; });
{init}vector<Meeting> chosen; int freeAt = 0;
{loop}for (auto& m : meetings) {
{take}    if (m.start >= freeAt) { chosen.push_back(m); freeAt = m.end; }
{skip}    // else: overlaps, skip
{loop}}
{done}return chosen;`,
  },
  trace: (input) => {
    const r = new Recorder();
    const ivs = [...input].sort((a, b) => a.e - b.e || a.s - b.s);
    const T = Math.max(...ivs.map((i) => i.e));
    const status: Record<string, "found" | "dim" | "active" | "compare"> = {};
    const view = (rowsOf: Iv[], line?: number): GridVisual => {
      const marks: GridVisual["marks"] = {};
      rowsOf.forEach((iv, r2) => {
        for (let t = iv.s; t < iv.e; t++)
          marks[`${r2},${t}`] = status[iv.name] ?? "sorted";
      });
      return {
        kind: "grid",
        cells: rowsOf.map(() => Array.from({ length: T }, () => null)),
        rowLabels: rowsOf.map((iv) => `${iv.name} ${iv.s}–${iv.e}`),
        colLabels: Array.from({ length: T }, (_, t) => `${t}`),
        marks,
        side: [
          {
            label: "chosen",
            value:
              ivs
                .filter((i) => status[i.name] === "found")
                .map((i) => i.name)
                .join(" ") || "none",
          },
          ...(line !== undefined
            ? [{ label: "room free at", value: `${line}` }]
            : []),
        ],
      };
    };
    r.push({
      title: "One room, many requests",
      kind: "idea",
      line: "sort",
      text: "Each row is a meeting on a timeline. Greedy rule: sort by end time and keep taking the next meeting that starts after the last one you took ends. Finishing early leaves the most room for the rest.",
      visual: view(input),
    });
    r.push({
      title: "Sorted by end time",
      kind: "step",
      line: "sort",
      text: `Order: ${ivs.map((i) => `${i.name}(ends ${i.e})`).join(", ")}.`,
      visual: view(ivs, 0),
    });
    let freeAt = 0;
    let asked = false;
    ivs.forEach((iv) => {
      const ok = iv.s >= freeAt;
      status[iv.name] = "active";
      const predict =
        !asked && freeAt > 0
          ? ((asked = true),
            ask(
              `The room is free from ${freeAt}. Meeting ${iv.name} runs ${iv.s}–${iv.e}. Take it?`,
              ok ? "Yes" : "No, it overlaps",
              [ok ? "No, it overlaps" : "Yes"],
              ok
                ? `${iv.s} ≥ ${freeAt}, so it fits after the last chosen meeting.`
                : `It starts at ${iv.s}, before the room is free at ${freeAt}.`,
            ))
          : undefined;
      r.push({
        title: `Check ${iv.name} (${iv.s}–${iv.e})`,
        kind: "step",
        line: "loop",
        text: `Does ${iv.name} start at or after ${freeAt}?`,
        visual: view(ivs, freeAt),
        predict,
      });
      status[iv.name] = ok ? "found" : "dim";
      const prev = freeAt;
      if (ok) freeAt = iv.e;
      r.push({
        title: ok ? `Take ${iv.name}` : `Skip ${iv.name}`,
        kind: "step",
        line: ok ? "take" : "skip",
        text: ok
          ? `${iv.s} ≥ ${prev}: it fits. The room is now busy until ${iv.e}.`
          : `It overlaps the last chosen meeting, so skip it.`,
        visual: view(ivs, freeAt),
      });
    });
    const chosen = ivs.filter((i) => status[i.name] === "found");
    r.push({
      title: `${chosen.length} meetings fit`,
      kind: "result",
      line: "done",
      text: `Chosen: ${chosen.map((i) => `${i.name} ${i.s}–${i.e}`).join(", ")}. Swapping any choice for one that ends later can only leave less time, so earliest-finish is optimal. (Picking the shortest or earliest-starting meeting can fail.)`,
      visual: view(ivs, freeAt),
    });
    return r.frames;
  },
  takeaways: [
    "Sort by end time.",
    "Take each meeting that starts after the last chosen one ends.",
    "Earliest finish leaves the most room: provably optimal.",
  ],
  practice: [
    "Non-overlapping Intervals",
    "Minimum Number of Arrows to Burst Balloons",
  ],
};
export default lesson;
