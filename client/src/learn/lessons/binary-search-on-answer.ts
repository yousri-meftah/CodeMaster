import type { ArrayVisual, Lesson } from "../types";
import { ask, presetInput, Recorder, vars } from "./helpers";

type In = { piles: number[]; hours: number };

const hoursAt = (piles: number[], s: number) =>
  piles.reduce((t, p) => t + Math.ceil(p / s), 0);

const lesson: Lesson<In> = {
  slug: "binary-search-on-answer",
  chapter: "searching-sorting",
  title: "Binary search on the answer",
  tagline:
    "When 'is speed X enough?' flips from no to yes once, binary search the speed itself.",
  minutes: 7,
  level: "Intermediate",
  complexity: {
    time: "O(n log M)",
    space: "O(1)",
    note: "M is the largest possible answer.",
  },
  input: presetInput(
    "Problem",
    "Piles of tasks; finish within the hour limit at the slowest steady speed.",
    [
      {
        label: "Piles 3 6 7 11, 8 hours",
        value: { piles: [3, 6, 7, 11], hours: 8 },
      },
      {
        label: "Piles 4 9 12, 6 hours",
        value: { piles: [4, 9, 12], hours: 6 },
      },
    ],
  ),
  code: {
    python: `
{feas}def enough(speed):                        # can we finish in time?
{feas}    return sum(ceil(p / speed) for p in piles) <= hours
{init}lo, hi = 1, max(piles)
{loop}while lo < hi:
{mid}    mid = (lo + hi) // 2
{yes}    if enough(mid): hi = mid                # works: try slower
{no}    else: lo = mid + 1                      # too slow: go faster
{done}return lo`,
    javascript: `
{feas}const enough = (s) => piles.reduce((t, p) => t + Math.ceil(p / s), 0) <= hours;
{init}let lo = 1, hi = Math.max(...piles);
{loop}while (lo < hi) {
{mid}  const mid = (lo + hi) >> 1;
{yes}  if (enough(mid)) hi = mid;
{no}  else lo = mid + 1;
{loop}}
{done}return lo;`,
    java: `
{feas}boolean enough(int s) { long t = 0; for (int p : piles) t += (p + s - 1) / s; return t <= hours; }
{init}int lo = 1, hi = Arrays.stream(piles).max().getAsInt();
{loop}while (lo < hi) {
{mid}    int mid = (lo + hi) / 2;
{yes}    if (enough(mid)) hi = mid;
{no}    else lo = mid + 1;
{loop}}
{done}return lo;`,
    cpp: `
{feas}auto enough = [&](int s) { long t = 0; for (int p : piles) t += (p + s - 1) / s; return t <= hours; };
{init}int lo = 1, hi = *max_element(piles.begin(), piles.end());
{loop}while (lo < hi) {
{mid}    int mid = (lo + hi) / 2;
{yes}    if (enough(mid)) hi = mid;
{no}    else lo = mid + 1;
{loop}}
{done}return lo;`,
  },
  trace: ({ piles, hours }) => {
    const r = new Recorder();
    const M = Math.max(...piles);
    const items = Array.from({ length: M }, (_, i) => ({
      id: i,
      value: i + 1,
    }));
    const known: Record<number, "found" | "swap"> = {};
    const view = (lo: number, hi: number, mid?: number): ArrayVisual => ({
      kind: "array",
      mode: "cells",
      items,
      range: [lo - 1, hi - 1],
      marks: { ...known, ...(mid ? { [mid - 1]: "active" as const } : {}) },
      pointers: [
        { label: "lo", index: lo - 1, tone: "muted" },
        { label: "hi", index: hi - 1, tone: "muted" },
        ...(mid
          ? [{ label: "mid", index: mid - 1, tone: "primary" as const }]
          : []),
      ],
    });
    r.push({
      title: "Search the speeds, not the data",
      kind: "idea",
      line: "feas",
      text: `Piles ${piles.join(", ")}; at speed s a pile of p takes ⌈p/s⌉ hours. We need ≤ ${hours} hours. If speed s works, every faster speed works too. That one-way flip is all binary search needs.`,
      visual: view(1, M),
    });
    let lo = 1;
    let hi = M;
    r.push({
      title: `Speeds 1 to ${M}`,
      kind: "step",
      line: "init",
      text: `Speed ${M} always works (one hour per pile). Speed 1 is the slowest possible. The answer is somewhere in between.`,
      visual: view(lo, hi),
    });
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const t = hoursAt(piles, mid);
      const ok = t <= hours;
      r.push({
        title: `Try speed ${mid}`,
        kind: "step",
        line: "mid",
        text: `At speed ${mid}: ${piles.map((p) => `⌈${p}/${mid}⌉`).join(" + ")} = ${t} hours.`,
        visual: view(lo, hi, mid),
        vars: vars({ lo, hi, mid, hours: t }),
        predict: r.maybeAsk(2, () =>
          ask(
            `Speed ${mid} needs ${t} hours; the limit is ${hours}. Where does the search go next?`,
            ok ? `Slower: hi = ${mid}` : `Faster: lo = ${mid + 1}`,
            [ok ? `Faster: lo = ${mid + 1}` : `Slower: hi = ${mid}`],
            ok
              ? `${t} ≤ ${hours}, so ${mid} works. Keep it as a candidate and look for something slower.`
              : `${t} > ${hours}, so ${mid} and anything slower fail.`,
          ),
        ),
      });
      if (ok) {
        for (let s = mid; s <= hi; s++) known[s - 1] = "found";
        hi = mid;
      } else {
        for (let s = lo; s <= mid; s++) known[s - 1] = "swap";
        lo = mid + 1;
      }
      r.push({
        title: ok ? `${mid} works` : `${mid} is too slow`,
        kind: "step",
        line: ok ? "yes" : "no",
        text: ok
          ? `${t} ≤ ${hours}. Speeds ${mid}..${M} all work; keep searching below.`
          : `${t} > ${hours}. Speeds 1..${mid} all fail; search above.`,
        visual: view(lo, hi),
      });
    }
    r.push({
      title: `Slowest speed: ${lo}`,
      kind: "result",
      line: "done",
      text: `lo met hi at ${lo} (${hoursAt(piles, lo)} hours). We tested about log₂ ${M} speeds instead of all ${M}.`,
      visual: view(lo, lo),
    });
    return r.frames;
  },
  legend: { found: "Fast enough", swap: "Too slow", active: "Testing" },
  verify: ({ piles, hours }, frames) => {
    let s = 1;
    while (hoursAt(piles, s) > hours) s++;
    return frames[frames.length - 1].title === `Slowest speed: ${s}`
      ? null
      : "wrong";
  },
  takeaways: [
    "If 'X works' implies 'anything bigger works', binary search X.",
    "Write a yes/no check, then search for the first yes.",
    "Cost: log(range) checks.",
  ],
  practice: ["Koko Eating Bananas", "Capacity To Ship Packages Within D Days"],
};
export default lesson;
