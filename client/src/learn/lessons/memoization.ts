import type { Lesson } from "../types";
import { ask, intInput, Recorder } from "./helpers";
import { type GNode, layoutTree } from "./tree-utils";

const lesson: Lesson<number> = {
  slug: "memoization",
  chapter: "dp",
  title: "Memoization",
  tagline:
    "Remember answers to subproblems so the recursion never solves the same thing twice.",
  minutes: 6,
  level: "Intermediate",
  complexity: { time: "O(n) with memo, O(2ⁿ) without", space: "O(n)" },
  input: intInput("n (Fibonacci)", 5, 3, 5, [3, 4, 5]),
  code: {
    python: `
{def}memo = {}
{fib}def fib(n):
{base}    if n < 2: return n
{hit}    if n in memo: return memo[n]          # answered before: reuse
{rec}    memo[n] = fib(n - 1) + fib(n - 2)     # solve once, store
{ret}    return memo[n]`,
    javascript: `
{def}const memo = new Map();
{fib}function fib(n) {
{base}  if (n < 2) return n;
{hit}  if (memo.has(n)) return memo.get(n);
{rec}  memo.set(n, fib(n - 1) + fib(n - 2));
{ret}  return memo.get(n);
{fib}}`,
    java: `
{def}Map<Integer, Long> memo = new HashMap<>();
{fib}long fib(int n) {
{base}    if (n < 2) return n;
{hit}    if (memo.containsKey(n)) return memo.get(n);
{rec}    memo.put(n, fib(n - 1) + fib(n - 2));
{ret}    return memo.get(n);
{fib}}`,
    cpp: `
{def}unordered_map<int, long long> memo;
{fib}long long fib(int n) {
{base}    if (n < 2) return n;
{hit}    if (memo.count(n)) return memo[n];
{rec}    memo[n] = fib(n - 1) + fib(n - 2);
{ret}    return memo[n];
{fib}}`,
  },
  trace: (n) => {
    const r = new Recorder();
    let uid = 0;
    const full = (k: number): GNode => ({
      id: `f${uid++}`,
      label: `${k}`,
      kids: k < 2 ? [] : [full(k - 1), full(k - 2)],
    });
    const tree = full(n);
    const calls = (k: number): number =>
      k < 2 ? 1 : 1 + calls(k - 1) + calls(k - 2);
    const total = calls(n);
    const dupMarks: Record<string, "swap"> = {};
    const seenK = new Set<string>();
    const walkDup = (t: GNode) => {
      if (seenK.has(t.label) && Number(t.label) >= 2) dupMarks[t.id] = "swap";
      seenK.add(t.label);
      t.kids.forEach(walkDup);
    };
    walkDup(tree);
    r.push({
      title: `fib(${n}) without memory`,
      kind: "idea",
      line: "fib",
      text: `Each node is a call fib(k). Plain recursion makes ${total} calls. The red ones recompute a value that was already computed somewhere else in the tree.`,
      visual: layoutTree(tree, { marks: dupMarks, dy: 11 }),
    });
    r.push({
      title: "Wasted work",
      kind: "step",
      line: "rec",
      text: `fib(${n - 2}) alone is computed ${(function c(
        k: number,
        t: number,
      ): number {
        return k === t ? 1 : k < 2 ? 0 : c(k - 1, t) + c(k - 2, t);
      })(n, n - 2)} times. The waste roughly doubles with each extra n.`,
      visual: layoutTree(tree, { marks: dupMarks, dy: 11 }),
      predict: ask(
        `Plain recursion: how many calls does fib(${n + 1}) make? (fib(${n}) made ${total}.)`,
        `${calls(n + 1)}`,
        [`${total + 1}`, `${total * 2 + 2}`, `${n + 1}`].filter(
          (x) => x !== `${calls(n + 1)}`,
        ),
        `calls(${n + 1}) = 1 + calls(${n}) + calls(${n - 1}) = 1 + ${total} + ${calls(n - 1)} = ${calls(n + 1)}. It grows like Fibonacci itself.`,
      ),
    });
    // memoized trace
    uid = 0;
    const memo = new Map<number, number>();
    const visible = new Set<string>();
    const root: GNode = { id: "m0", label: `${n}`, kids: [] };
    const nodeMarks: Record<string, "active" | "found" | "compare" | "sorted"> =
      {};
    let mcalls = 0;
    const memoCaption = () =>
      `memo: { ${[...memo.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([k, v]) => `${k}:${v}`)
        .join(", ")} }`;
    const view = () => ({
      ...layoutTree(root, {
        visible: new Set(visible),
        marks: { ...nodeMarks },
        dy: 11,
      }),
      caption: memoCaption(),
    });
    const go = (node: GNode, k: number): number => {
      mcalls++;
      visible.add(node.id);
      if (k < 2) {
        nodeMarks[node.id] = "sorted";
        return k;
      }
      if (memo.has(k)) {
        nodeMarks[node.id] = "compare";
        r.push({
          title: `fib(${k}) from memo`,
          kind: "step",
          line: "hit",
          text: `fib(${k}) = ${memo.get(k)} is already stored. Return it at once, no subtree needed.`,
          visual: view(),
        });
        return memo.get(k)!;
      }
      nodeMarks[node.id] = "active";
      const a: GNode = { id: `m${++uid}`, label: `${k - 1}`, kids: [] };
      const b: GNode = { id: `m${++uid}`, label: `${k - 2}`, kids: [] };
      node.kids.push(a, b);
      const v = go(a, k - 1) + go(b, k - 2);
      memo.set(k, v);
      nodeMarks[node.id] = "found";
      r.push({
        title: `Store fib(${k}) = ${v}`,
        kind: "step",
        line: "rec",
        text: `Computed once, saved in the memo.`,
        visual: view(),
      });
      return v;
    };
    r.push({
      title: "Now with a memo",
      kind: "step",
      line: "def",
      text: "Same recursion, plus a dictionary. Before computing fib(k), check whether it is already known.",
      visual: {
        ...layoutTree({ id: "m0", label: `${n}`, kids: [] }),
        caption: "memo: { }",
      },
    });
    const v = go(root, n);
    r.push({
      title: `fib(${n}) = ${v} in ${mcalls} calls`,
      kind: "result",
      line: "ret",
      text: `${mcalls} calls instead of ${total}. Each fib(k) is solved once, so the work is O(n). That is dynamic programming, top-down.`,
      visual: view(),
    });
    return r.frames;
  },
  legend: {},
  takeaways: [
    "Overlapping subproblems = the same call happens many times.",
    "Store each answer the first time; look it up after.",
    "Turns exponential recursion into linear time here.",
  ],
  practice: ["Climbing Stairs", "Fibonacci Number"],
};
export default lesson;
