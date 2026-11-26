import type { Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { o, opsInput, type Op } from "./ops";
import { heapVisual } from "./tree-utils";

const lesson: Lesson<Op[]> = {
  slug: "binary-heaps",
  chapter: "heaps",
  title: "Binary heaps",
  tagline:
    "A tree packed into an array where every parent is smaller than its children.",
  minutes: 7,
  level: "Intermediate",
  complexity: { time: "O(log n) push / pop, O(1) peek", space: "O(n)" },
  input: opsInput(
    "Operations (min-heap)",
    [
      { name: "push", arg: true },
      { name: "pop", arg: false },
    ],
    [
      o("push", 8),
      o("push", 5),
      o("push", 9),
      o("push", 2),
      o("push", 7),
      o("pop"),
      o("push", 1),
    ],
    [
      {
        label: "Push and pop",
        value: [
          o("push", 8),
          o("push", 5),
          o("push", 9),
          o("push", 2),
          o("push", 7),
          o("pop"),
          o("push", 1),
        ],
      },
      {
        label: "Falling pushes",
        value: [
          o("push", 9),
          o("push", 7),
          o("push", 5),
          o("push", 3),
          o("push", 1),
        ],
      },
      {
        label: "Drain",
        value: [
          o("push", 4),
          o("push", 6),
          o("push", 2),
          o("push", 8),
          o("pop"),
          o("pop"),
        ],
      },
    ],
    10,
  ),
  code: {
    python: `
{idx}# children of i: 2i+1, 2i+2   parent of i: (i-1)//2
{push}def push(h, x):
{push}    h.append(x); i = len(h) - 1
{up}    while i > 0 and h[(i-1)//2] > h[i]:          # sift up
{up}        h[i], h[(i-1)//2] = h[(i-1)//2], h[i]; i = (i-1)//2
{pop}def pop(h):
{pop}    top = h[0]; h[0] = h[-1]; h.pop(); i = 0   # last leaf to the root
{down}    while (c := smaller_child(h, i)) is not None and h[c] < h[i]:
{down}        h[i], h[c] = h[c], h[i]; i = c         # sift down
{pop}    return top`,
    javascript: `
{idx}// children of i: 2i+1, 2i+2   parent of i: (i-1)>>1
{push}function push(h, x) {
{push}  h.push(x); let i = h.length - 1;
{up}  while (i > 0 && h[(i - 1) >> 1] > h[i]) { swap(h, i, (i - 1) >> 1); i = (i - 1) >> 1; }
{push}}
{pop}function pop(h) {
{pop}  const top = h[0]; h[0] = h.at(-1); h.pop(); let i = 0;
{down}  for (let c; (c = smallerChild(h, i)) !== -1 && h[c] < h[i]; i = c) swap(h, i, c);
{pop}  return top;
{pop}}`,
    java: `
{idx}// children of i: 2i+1, 2i+2   parent of i: (i-1)/2
{push}void push(List<Integer> h, int x) {
{push}    h.add(x); int i = h.size() - 1;
{up}    while (i > 0 && h.get((i-1)/2) > h.get(i)) { Collections.swap(h, i, (i-1)/2); i = (i-1)/2; }
{push}}
{pop}int pop(List<Integer> h) {
{pop}    int top = h.get(0); h.set(0, h.get(h.size()-1)); h.remove(h.size()-1); int i = 0;
{down}    for (int c; (c = smallerChild(h, i)) != -1 && h.get(c) < h.get(i); i = c) Collections.swap(h, i, c);
{pop}    return top;
{pop}}`,
    cpp: `
{idx}// children of i: 2i+1, 2i+2   parent of i: (i-1)/2
{push}void push(vector<int>& h, int x) {
{push}    h.push_back(x); int i = h.size() - 1;
{up}    while (i > 0 && h[(i-1)/2] > h[i]) { swap(h[i], h[(i-1)/2]); i = (i-1)/2; }
{push}}
{pop}int pop(vector<int>& h) {
{pop}    int top = h[0]; h[0] = h.back(); h.pop_back(); int i = 0;
{down}    for (int c; (c = smallerChild(h, i)) != -1 && h[c] < h[i]; i = c) swap(h[i], h[c]);
{pop}    return top;
{pop}}`,
  },
  trace: (ops) => {
    const r = new Recorder();
    const h: number[] = [];
    const ids: string[] = [];
    let uid = 0;
    const view = (
      marks: Record<number, "active" | "compare" | "found" | "swap"> = {},
      out?: string[],
    ) =>
      heapVisual(h, {
        marks,
        ids: [...ids],
        arrayLabel: "stored as an array",
        output: out ? { label: "popped", items: [...out] } : undefined,
      });
    const swap = (a: number, b: number) => {
      [h[a], h[b]] = [h[b], h[a]];
      [ids[a], ids[b]] = [ids[b], ids[a]];
    };
    const popped: string[] = [];
    r.push({
      title: "Heap rule, array layout",
      kind: "idea",
      line: "idx",
      text: "Every parent is ≤ its children, so the minimum is always at the root. The tree is complete, so it fits in an array with no gaps: the children of index i live at 2i+1 and 2i+2.",
      visual: view(),
    });
    ops.forEach((op, k) => {
      if (op.op === "push") {
        h.push(op.arg!);
        ids.push(`x${uid++}`);
        let i = h.length - 1;
        r.push({
          title: `push ${op.arg}`,
          kind: "step",
          line: "push",
          text: `${op.arg} goes in the next free spot (index ${i}) to keep the tree complete.`,
          visual: view({ [i]: "active" }, popped),
          vars: vars({ i }),
        });
        while (i > 0 && h[(i - 1) >> 1] > h[i]) {
          const p = (i - 1) >> 1;
          r.push({
            title: `${h[i]} < parent ${h[p]}`,
            kind: "step",
            line: "up",
            text: `The parent ${h[p]} is bigger, which breaks the rule. Swap them.`,
            visual: view({ [i]: "active", [p]: "compare" }, popped),
            predict: r.maybeAsk(1, () =>
              ask(
                `${h[i]} sits under parent ${h[p]}. What happens?`,
                "Swap them",
                ["Leave it", "Swap with its sibling"],
                `${h[i]} < ${h[p]} breaks the heap rule, so ${h[i]} moves up.`,
                k,
              ),
            ),
          });
          swap(i, p);
          i = p;
          r.push({
            title: "Sift up",
            kind: "step",
            line: "up",
            text: `${h[i]} moved up to index ${i}.`,
            visual: view({ [i]: "found" }, popped),
          });
        }
        return;
      }
      if (!h.length) {
        r.push({
          title: "pop on empty",
          kind: "step",
          line: "pop",
          text: "The heap is empty; nothing to pop.",
          visual: view({}, popped),
        });
        return;
      }
      const top = h[0];
      r.push({
        title: `pop → ${top}`,
        kind: "step",
        line: "pop",
        text: `The minimum is the root: ${top}. Remove it and move the last leaf (${h[h.length - 1]}) into the root so the tree stays complete.`,
        visual: view({ 0: "swap", [h.length - 1]: "compare" }, popped),
      });
      popped.push(`${top}`);
      h[0] = h[h.length - 1];
      ids[0] = ids[ids.length - 1];
      h.pop();
      ids.pop();
      let i = 0;
      r.push({
        title: `${h[0] ?? "nothing"} at the root`,
        kind: "step",
        line: "pop",
        text:
          h.length > 1
            ? `${h[0]} may be too big for the root. Compare it with its children and sift it down.`
            : h.length
              ? "Only one value is left, so it is the root."
              : "The heap is empty now.",
        visual: view(h.length ? { 0: "active" } : {}, popped),
      });
      for (;;) {
        const a = 2 * i + 1;
        const b = a + 1;
        let c = -1;
        if (a < h.length) c = b < h.length && h[b] < h[a] ? b : a;
        if (c === -1 || h[c] >= h[i]) break;
        r.push({
          title: `${h[i]} > child ${h[c]}`,
          kind: "step",
          line: "down",
          text: `Swap with the smaller child (${h[c]}) so the new parent is ≤ both children.`,
          visual: view(
            {
              [i]: "active",
              [c]: "compare",
              ...(c === b
                ? { [a]: "found" as const }
                : b < h.length
                  ? { [b]: "found" as const }
                  : {}),
            },
            popped,
          ),
          predict:
            b < h.length && h[a] !== h[b]
              ? r.maybeAsk(2, () =>
                  ask(
                    `${h[i]} must move down. Swap with ${h[a]} or ${h[b]}?`,
                    `${h[c]}`,
                    [`${h[c === a ? b : a]}`],
                    `The smaller child must go up, or the other child would end up below a bigger parent.`,
                    k,
                  ),
                )
              : undefined,
        });
        swap(i, c);
        i = c;
      }
      if (h.length > 1)
        r.push({
          title: "Heap restored",
          kind: "step",
          line: "down",
          text: `${h[i]} settled at index ${i}. Every parent is ≤ its children again.`,
          visual: view(h.length ? { [i]: "found" } : {}, popped),
        });
    });
    r.push({
      title: h.length ? `Minimum is ${h[0]}` : "Empty heap",
      kind: "result",
      line: "idx",
      text: `Push and pop each walked one root-to-leaf path: about log₂ n swaps. The array is [${h.join(", ")}].`,
      visual: view({}, popped),
    });
    return r.frames;
  },
  takeaways: [
    "Min-heap: every parent ≤ children, so the root is the minimum.",
    "Push: add at the end, sift up.",
    "Pop: move the last leaf to the root, sift down via the smaller child.",
  ],
  practice: ["Kth Largest Element in an Array", "Last Stone Weight"],
};
export default lesson;
