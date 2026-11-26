import type { Lesson, TreeVisual } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

type HNode = { id: string; w: number; ch?: string; l?: HNode; r?: HNode };

const layoutForest = (
  forest: HNode[],
  marks: TreeVisual["marks"] = {},
  output?: TreeVisual["output"],
  codes?: Record<string, string>,
): TreeVisual => {
  const nodes: TreeVisual["nodes"] = [];
  const edges: [string, string][] = [];
  const leaves = forest.reduce((s, t) => s + countLeaves(t), 0);
  const gap = Math.min(14, 90 / Math.max(leaves - 1, 1));
  const x0 = 50 - (gap * (leaves - 1)) / 2;
  let i = 0;
  let maxD = 0;
  const place = (n: HNode, d: number): number => {
    maxD = Math.max(maxD, d);
    let x: number;
    if (!n.l || !n.r) x = x0 + gap * i++;
    else {
      edges.push([n.id, n.l.id], [n.id, n.r.id]);
      x = (place(n.l, d + 1) + place(n.r, d + 1)) / 2;
    }
    nodes.push({
      id: n.id,
      label: n.ch ? `${n.ch}:${n.w}` : `${n.w}`,
      x,
      y: 8 + d * 13,
      sub: n.ch && codes?.[n.ch] ? codes[n.ch] : undefined,
    });
    return x;
  };
  forest.forEach((t) => place(t, 0));
  return {
    kind: "tree",
    nodes,
    edges,
    marks,
    output,
    height: 8 + maxD * 13 + 12,
  };
};
function countLeaves(n: HNode): number {
  return n.l && n.r ? countLeaves(n.l) + countLeaves(n.r) : 1;
}

const lesson: Lesson<Record<string, number>> = {
  slug: "huffman-coding",
  chapter: "greedy",
  title: "Huffman coding",
  tagline:
    "Merge the two rarest symbols again and again to build the shortest prefix code.",
  minutes: 8,
  level: "Advanced",
  complexity: {
    time: "O(n log n)",
    space: "O(n)",
    note: "n = number of distinct symbols.",
  },
  input: presetInput(
    "Letter counts",
    "How often each letter appears in a message.",
    [
      {
        label: "a5 b2 c1 d1 e3",
        value: { a: 5, b: 2, c: 1, d: 1, e: 3 } as Record<string, number>,
      },
      {
        label: "Four equal",
        value: { w: 2, x: 2, y: 2, z: 2 } as Record<string, number>,
      },
      {
        label: "One dominant",
        value: { e: 9, t: 3, s: 2, q: 1 } as Record<string, number>,
      },
    ],
  ),
  code: {
    python: `
{init}heap = [(count, Leaf(ch)) for ch, count in freq.items()]
{init}heapq.heapify(heap)
{loop}while len(heap) > 1:
{pop}    w1, a = heapq.heappop(heap)        # two rarest
{pop}    w2, b = heapq.heappop(heap)
{merge}    heapq.heappush(heap, (w1 + w2, Node(a, b)))
{codes}# left edge = 0, right edge = 1; a leaf's path is its code`,
    javascript: `
{init}const heap = new MinHeap(Object.entries(freq).map(([ch, w]) => ({ w, ch })));
{loop}while (heap.size > 1) {
{pop}  const a = heap.pop(), b = heap.pop();
{merge}  heap.push({ w: a.w + b.w, left: a, right: b });
{loop}}
{codes}// left edge = 0, right edge = 1; a leaf's path is its code`,
    java: `
{init}PriorityQueue<Node> heap = new PriorityQueue<>(Comparator.comparingInt(n -> n.w)); freq.forEach((ch, w) -> heap.add(new Node(ch, w)));
{loop}while (heap.size() > 1) {
{pop}    Node a = heap.poll(), b = heap.poll();
{merge}    heap.add(new Node(a.w + b.w, a, b));
{loop}}
{codes}// left edge = 0, right edge = 1; a leaf's path is its code`,
    cpp: `
{init}priority_queue<Node*, vector<Node*>, ByWeight> heap; for (auto [ch, w] : freq) heap.push(new Node{w, ch});
{loop}while (heap.size() > 1) {
{pop}    Node* a = heap.top(); heap.pop(); Node* b = heap.top(); heap.pop();
{merge}    heap.push(new Node{a->w + b->w, 0, a, b});
{loop}}
{codes}// left edge = 0, right edge = 1; a leaf's path is its code`,
  },
  trace: (freq) => {
    const r = new Recorder();
    let uid = 0;
    let forest: HNode[] = Object.entries(freq).map(([ch, w]) => ({
      id: `l${ch}`,
      w,
      ch,
    }));
    const sortF = () =>
      forest.sort((a, b) => a.w - b.w || a.id.localeCompare(b.id));
    sortF();
    r.push({
      title: "Every letter is a tiny tree",
      kind: "idea",
      line: "init",
      text: "Frequent letters should get short codes, rare ones long codes. Start with one single-node tree per letter, weighted by its count.",
      visual: layoutForest(forest),
    });
    let step = 0;
    while (forest.length > 1) {
      sortF();
      const [a, b] = forest;
      const distinct =
        new Set([
          `${a.w} and ${b.w}`,
          `${forest[forest.length - 1].w} and ${forest[forest.length - 2].w}`,
        ]).size > 1;
      const predict =
        step === 0
          ? r.maybeAsk(1, () =>
              distinct
                ? ask(
                    `Weights: ${forest.map((t) => t.w).join(", ")}. Which two trees merge first?`,
                    `${a.w} and ${b.w}`,
                    [
                      `${forest[forest.length - 1].w} and ${forest[forest.length - 2].w}`,
                      `${a.w} and ${forest[forest.length - 1].w}`,
                    ],
                    "Always the two smallest weights: rare letters end up deepest, with the longest codes.",
                  )
                : ask(
                    `All weights are ${a.w}. What weight does the merged tree get?`,
                    `${a.w + b.w}`,
                    [`${a.w}`, `${a.w * 3}`],
                    "A merged tree weighs the sum of its two children.",
                  ),
            )
          : undefined;
      r.push({
        title: `Pick ${a.w} and ${b.w}`,
        kind: "step",
        line: "pop",
        text: `The two lightest trees weigh ${a.w} and ${b.w}.`,
        visual: layoutForest(forest, { [a.id]: "compare", [b.id]: "compare" }),
        predict,
      });
      const m: HNode = { id: `m${uid++}`, w: a.w + b.w, l: a, r: b };
      forest = [m, ...forest.slice(2)];
      sortF();
      step++;
      r.push({
        title: `Merge → ${m.w}`,
        kind: "step",
        line: "merge",
        text: `Join them under a new node of weight ${a.w} + ${b.w} = ${m.w}. ${forest.length} tree${forest.length === 1 ? "" : "s"} left.`,
        visual: layoutForest(forest, { [m.id]: "found" }),
      });
    }
    const codes: Record<string, string> = {};
    const walk = (n: HNode, c: string) => {
      if (n.ch) codes[n.ch] = c || "0";
      else {
        walk(n.l!, c + "0");
        walk(n.r!, c + "1");
      }
    };
    walk(forest[0], "");
    const bits = Object.entries(freq).reduce(
      (s, [ch, w]) => s + w * codes[ch].length,
      0,
    );
    const total = Object.values(freq).reduce((s, w) => s + w, 0);
    const fixed = Math.ceil(Math.log2(Object.keys(freq).length));
    r.push({
      title: "Read off the codes",
      kind: "step",
      line: "codes",
      text: `Left = 0, right = 1. ${Object.keys(freq)
        .sort()
        .map((ch) => `${ch} = ${codes[ch]}`)
        .join(
          ", ",
        )}. No code is a prefix of another, so the bits decode without separators.`,
      visual: layoutForest(forest, {}, undefined, codes),
    });
    r.push({
      title: `${bits} bits instead of ${total * fixed}`,
      kind: "result",
      line: "codes",
      text: `The message has ${total} letters. A fixed ${fixed}-bit code needs ${total * fixed} bits; Huffman needs ${bits}. Merging the two rarest each time is provably optimal.`,
      visual: layoutForest(
        forest,
        {},
        {
          label: "codes",
          items: Object.keys(freq)
            .sort()
            .map((ch) => `${ch}=${codes[ch]}`),
        },
        codes,
      ),
    });
    return r.frames;
  },
  takeaways: [
    "Repeatedly merge the two lightest trees.",
    "Path to a leaf (0 = left, 1 = right) is its code.",
    "Frequent symbols get short codes; no code is a prefix of another.",
  ],
  practice: [],
};
export default lesson;
