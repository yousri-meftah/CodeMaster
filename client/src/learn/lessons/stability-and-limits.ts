import type { ArrayVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

type Card = { v: number; tag: string };

const lesson: Lesson<Card[]> = {
  slug: "stability-and-limits",
  chapter: "searching-sorting",
  title: "Stability and sorting limits",
  tagline:
    "Stable sorts keep ties in their original order, and comparisons can't beat n log n.",
  minutes: 5,
  level: "Intermediate",
  complexity: {
    time: "Ω(n log n) for comparison sorts",
    space: "—",
    note: "log₂(n!) comparisons are needed to tell all orders apart.",
  },
  input: presetInput(
    "Cards",
    "Values with a letter showing original order among ties.",
    [
      {
        label: "Cards with ties",
        value: [
          { v: 3, tag: "a" },
          { v: 1, tag: "a" },
          { v: 3, tag: "b" },
          { v: 2, tag: "a" },
          { v: 1, tag: "b" },
        ],
      },
      {
        label: "Three of a kind",
        value: [
          { v: 2, tag: "a" },
          { v: 2, tag: "b" },
          { v: 1, tag: "a" },
          { v: 2, tag: "c" },
        ],
      },
    ],
  ),
  code: {
    python: `
{stable}sorted(cards, key=lambda c: c.value)     # Python's sort is stable
{unstable}selection_sort(cards)                  # long-distance swaps: not stable
{why}# stable sort = equal keys keep their input order
{bound}# n! possible orders; each comparison halves them -> log2(n!) ≈ n log n`,
    javascript: `
{stable}cards.sort((x, y) => x.value - y.value);   // stable since ES2019
{unstable}selectionSort(cards);                    // not stable
{why}// stable sort = equal keys keep their input order
{bound}// n! orders, each comparison halves them -> log2(n!) ≈ n log n`,
    java: `
{stable}list.sort(Comparator.comparingInt(c -> c.value));   // objects: stable (TimSort)
{unstable}Arrays.sort(ints);                                // primitives: quicksort, stability irrelevant
{why}// stable sort = equal keys keep their input order
{bound}// n! orders, each comparison halves them -> log2(n!) ≈ n log n`,
    cpp: `
{stable}stable_sort(cards.begin(), cards.end(), byValue);
{unstable}sort(cards.begin(), cards.end(), byValue);       // may reorder ties
{why}// stable sort = equal keys keep their input order
{bound}// n! orders, each comparison halves them -> log2(n!) ≈ n log n`,
  },
  trace: (cards) => {
    const r = new Recorder();
    const toItems = (cs: Card[]) =>
      cs.map((c) => ({
        id: cards.indexOf(c),
        value: c.v,
        label: `${c.v}${c.tag}`,
      }));
    const view = (
      cs: Card[],
      marks: ArrayVisual["marks"] = {},
    ): ArrayVisual => ({
      kind: "array",
      mode: "cells",
      items: toItems(cs),
      marks,
    });
    const tieMarks = (cs: Card[]) => {
      const m: ArrayVisual["marks"] = {};
      cs.forEach((c, i) => {
        if (cs.filter((x) => x.v === c.v).length > 1) m[i] = "compare";
      });
      return m;
    };
    r.push({
      title: "Ties carry history",
      kind: "idea",
      line: "why",
      text: "Cards with the same value are ties. The letter shows their original order: a came before b. A stable sort promises to keep that order.",
      visual: view(cards, tieMarks(cards)),
    });
    const stable = [...cards].sort((x, y) => x.v - y.v);
    r.push({
      title: "Stable sort",
      kind: "step",
      line: "stable",
      text: `Result: ${stable.map((c) => `${c.v}${c.tag}`).join(", ")}. Within each value, a still comes before b.`,
      visual: view(stable, tieMarks(stable)),
    });
    const sel = [...cards];
    for (let i = 0; i < sel.length; i++) {
      let m = i;
      for (let j = i + 1; j < sel.length; j++) if (sel[j].v < sel[m].v) m = j;
      [sel[i], sel[m]] = [sel[m], sel[i]];
    }
    const broken = sel.some(
      (c, i) =>
        sel.findIndex((x) => x.v === c.v && x.tag > c.tag) > -1 &&
        sel.findIndex((x) => x.v === c.v && x.tag > c.tag) < i,
    );
    r.push({
      title: "Selection sort",
      kind: "step",
      line: "unstable",
      text: "Selection sort swaps the minimum into place from far away. That jump can leap over an equal card.",
      visual: view(cards, tieMarks(cards)),
      predict: ask(
        "Will selection sort keep every tie in a-before-b order here?",
        broken ? "No" : "Yes",
        [broken ? "Yes" : "No"],
        broken
          ? `It produces ${sel.map((c) => `${c.v}${c.tag}`).join(", ")}: a long swap moved a later card ahead of an earlier equal one.`
          : "This time no swap happened to jump over an equal card, but selection sort gives no guarantee.",
      ),
    });
    r.push({
      title: broken ? "Ties scrambled" : "Ties survived (by luck)",
      kind: "step",
      line: "unstable",
      text: `Result: ${sel.map((c) => `${c.v}${c.tag}`).join(", ")}. ${broken ? "Some b now comes before its a." : "No guarantee, though: other inputs would scramble them."} Stability matters when you sort by one key after another, e.g. by date, then by name.`,
      visual: view(sel, {
        ...tieMarks(sel),
        ...(broken
          ? Object.fromEntries(
              sel
                .map((c, i) => [
                  i,
                  c.tag !== "a" && sel.findIndex((x) => x.v === c.v) === i
                    ? "swap"
                    : undefined,
                ])
                .filter(([, m]) => m),
            )
          : {}),
      }),
    });
    const n = cards.length;
    const fact = Array.from({ length: n }, (_, i) => i + 1).reduce(
      (a, b) => a * b,
      1,
    );
    r.push({
      title: "The n log n wall",
      kind: "result",
      line: "bound",
      text: `${n} cards can be in ${fact} different orders. Each yes/no comparison at best halves the possibilities, so some input needs at least ⌈log₂ ${fact}⌉ = ${Math.ceil(Math.log2(fact))} comparisons. In general log₂(n!) ≈ n log n: no comparison sort beats that. Radix and counting sort escape it by not comparing.`,
      visual: view(stable),
    });
    return r.frames;
  },
  legend: { compare: "Tied value", swap: "Tie order broken" },
  takeaways: [
    "Stable = equal keys keep their input order.",
    "Merge and insertion sort are stable; selection, heap and quick sort are not.",
    "Comparison sorts need Ω(n log n) comparisons in the worst case.",
  ],
  practice: ["Sort Characters By Frequency"],
};
export default lesson;
