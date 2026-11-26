import type { Lesson } from "../types";
import { ask, presetInput, Recorder, vars } from "./helpers";
import { heapVisual } from "./tree-utils";

type In = { values: number[]; lo: number; hi: number };
const BASE = [5, 2, 7, 3, 6, 1, 4, 8];

const lesson: Lesson<In> = {
  slug: "segment-trees",
  chapter: "trees",
  title: "Segment trees",
  tagline:
    "Precompute sums of halves, so any range sum needs only O(log n) pieces.",
  minutes: 8,
  level: "Advanced",
  complexity: {
    time: "O(log n) query / update",
    space: "O(n)",
    note: "Build is O(n).",
  },
  input: presetInput("Query", "Sum of a range of the 8 values.", [
    { label: "sum[2..6]", value: { values: BASE, lo: 2, hi: 6 } },
    { label: "sum[0..3]", value: { values: BASE, lo: 0, hi: 3 } },
    { label: "sum[1..5]", value: { values: BASE, lo: 1, hi: 5 } },
  ]),
  code: {
    python: `
{build}def build(i, l, r):             # node i covers a[l..r]
{build}    if l == r: tree[i] = a[l]; return
{build}    m = (l + r) // 2
{build}    build(2*i+1, l, m); build(2*i+2, m+1, r)
{build}    tree[i] = tree[2*i+1] + tree[2*i+2]
{query}def query(i, l, r, lo, hi):
{out}    if hi < l or r < lo: return 0          # no overlap
{full}    if lo <= l and r <= hi: return tree[i] # fully inside
{split}    m = (l + r) // 2
{split}    return query(2*i+1, l, m, lo, hi) + query(2*i+2, m+1, r, lo, hi)`,
    javascript: `
{build}function build(i, l, r) {
{build}  if (l === r) { tree[i] = a[l]; return; }
{build}  const m = (l + r) >> 1;
{build}  build(2*i+1, l, m); build(2*i+2, m+1, r);
{build}  tree[i] = tree[2*i+1] + tree[2*i+2];
{build}}
{query}function query(i, l, r, lo, hi) {
{out}  if (hi < l || r < lo) return 0;
{full}  if (lo <= l && r <= hi) return tree[i];
{split}  const m = (l + r) >> 1;
{split}  return query(2*i+1, l, m, lo, hi) + query(2*i+2, m+1, r, lo, hi);
{query}}`,
    java: `
{build}void build(int i, int l, int r) {
{build}    if (l == r) { tree[i] = a[l]; return; }
{build}    int m = (l + r) / 2;
{build}    build(2*i+1, l, m); build(2*i+2, m+1, r);
{build}    tree[i] = tree[2*i+1] + tree[2*i+2];
{build}}
{query}int query(int i, int l, int r, int lo, int hi) {
{out}    if (hi < l || r < lo) return 0;
{full}    if (lo <= l && r <= hi) return tree[i];
{split}    int m = (l + r) / 2;
{split}    return query(2*i+1, l, m, lo, hi) + query(2*i+2, m+1, r, lo, hi);
{query}}`,
    cpp: `
{build}void build(int i, int l, int r) {
{build}    if (l == r) { tree[i] = a[l]; return; }
{build}    int m = (l + r) / 2;
{build}    build(2*i+1, l, m); build(2*i+2, m+1, r);
{build}    tree[i] = tree[2*i+1] + tree[2*i+2];
{build}}
{query}int query(int i, int l, int r, int lo, int hi) {
{out}    if (hi < l || r < lo) return 0;
{full}    if (lo <= l && r <= hi) return tree[i];
{split}    int m = (l + r) / 2;
{split}    return query(2*i+1, l, m, lo, hi) + query(2*i+2, m+1, r, lo, hi);
{query}}`,
  },
  trace: ({ values, lo, hi }) => {
    const r = new Recorder();
    const n = values.length;
    const tree: number[] = Array(2 * n - 1).fill(0);
    const range: [number, number][] = Array(2 * n - 1);
    const build = (i: number, l: number, rr: number) => {
      range[i] = [l, rr];
      if (l === rr) {
        tree[i] = values[l];
        return;
      }
      const m = (l + rr) >> 1;
      build(2 * i + 1, l, m);
      build(2 * i + 2, m + 1, rr);
      tree[i] = tree[2 * i + 1] + tree[2 * i + 2];
    };
    build(0, 0, n - 1);
    const sub = (i: number) =>
      range[i][0] === range[i][1]
        ? `[${range[i][0]}]`
        : `[${range[i][0]}-${range[i][1]}]`;
    const view = (
      marks: Record<number, "active" | "found" | "compare" | "dim"> = {},
      out?: string[],
    ) =>
      heapVisual(tree, {
        marks,
        showArray: false,
        sub,
        output: out ? { label: "pieces", items: out } : undefined,
      });
    r.push({
      title: "Sums of halves",
      kind: "idea",
      line: "build",
      text: `Leaves hold the ${n} values. Each parent holds the sum of its two children, so the root is the total (${tree[0]}). Under each node is the index range it covers.`,
      visual: view(),
    });
    const pieces: string[] = [];
    const seen: Record<number, "found" | "compare" | "dim"> = {};
    let asked = false;
    const query = (i: number, l: number, rr: number): number => {
      if (hi < l || rr < lo) {
        seen[i] = "dim";
        r.push({
          title: `${sub(i)}: outside`,
          kind: "step",
          line: "out",
          text: `${sub(i)} does not touch [${lo}-${hi}]. Contribute 0 and stop.`,
          visual: view({ ...seen }, [...pieces]),
        });
        return 0;
      }
      if (lo <= l && rr <= hi) {
        const predict =
          !asked && l !== rr
            ? ((asked = true),
              ask(
                `${sub(i)} lies fully inside [${lo}-${hi}]. Do we need to go deeper?`,
                `No, use its sum (${tree[i]})`,
                ["Yes, visit both children"],
                "A fully covered node already knows the sum of its whole range.",
                i,
              ))
            : undefined;
        seen[i] = "found";
        pieces.push(`${tree[i]}`);
        r.push({
          title: `${sub(i)}: fully inside`,
          kind: "step",
          line: "full",
          text: `${sub(i)} is inside [${lo}-${hi}]. Take its stored sum ${tree[i]} in one step.`,
          visual: view({ ...seen }, [...pieces]),
          predict,
        });
        return tree[i];
      }
      seen[i] = "compare";
      r.push({
        title: `${sub(i)}: partial`,
        kind: "step",
        line: "split",
        text: `${sub(i)} only partly overlaps [${lo}-${hi}]. Ask both children.`,
        visual: view({ ...seen, [i]: "active" } as Record<number, "active">, [
          ...pieces,
        ]),
        vars: vars({ node: sub(i), query: `[${lo}-${hi}]` }),
      });
      const m = (l + rr) >> 1;
      return query(2 * i + 1, l, m) + query(2 * i + 2, m + 1, rr);
    };
    const total = query(0, 0, n - 1);
    const brute = values.slice(lo, hi + 1).reduce((s, v) => s + v, 0);
    if (total !== brute) throw new Error("segment tree sum mismatch");
    r.push({
      title: `sum[${lo}..${hi}] = ${total}`,
      kind: "result",
      line: "query",
      text: `${pieces.join(" + ")} = ${total}, from ${pieces.length} stored piece${pieces.length === 1 ? "" : "s"} instead of adding ${hi - lo + 1} values one by one. For large arrays that is O(log n) instead of O(n).`,
      visual: view(
        {
          ...Object.fromEntries(
            Object.entries(seen).filter(([, m]) => m === "found"),
          ),
        },
        [...pieces],
      ),
    });
    return r.frames;
  },
  takeaways: [
    "Each node stores the sum of a range; children split it in half.",
    "Fully inside: use the stored sum. Outside: 0. Partial: recurse.",
    "Queries and point updates touch O(log n) nodes.",
  ],
  practice: ["Range Sum Query - Mutable"],
};
export default lesson;
