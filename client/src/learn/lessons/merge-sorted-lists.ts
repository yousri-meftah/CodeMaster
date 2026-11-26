import type { ListVisual } from "../types";
import type { Lesson } from "../types";
import { ask, presetInput, Recorder, vars } from "./helpers";

type In = { a: number[]; b: number[] };

const lesson: Lesson<In> = {
  slug: "merge-sorted-lists",
  chapter: "linked-lists",
  title: "Merging sorted lists",
  tagline: "Two sorted chains become one by always taking the smaller head.",
  minutes: 5,
  level: "Intermediate",
  complexity: {
    time: "O(n + m)",
    space: "O(1)",
    note: "Nodes are relinked, not copied.",
  },
  input: presetInput("Lists", "Two sorted lists to merge.", [
    { label: "1 4 7 + 2 3 8", value: { a: [1, 4, 7], b: [2, 3, 8] } },
    { label: "1 2 + 5 6 9", value: { a: [1, 2], b: [5, 6, 9] } },
    { label: "3 3 5 + 3 4", value: { a: [3, 3, 5], b: [3, 4] } },
  ]),
  code: {
    python: `
{def}def merge(a, b):
{init}    dummy = tail = Node(0)
{loop}    while a and b:
{cmp}        if a.val <= b.val:
{takeA}            tail.next, a = a, a.next
{else}        else:
{takeB}            tail.next, b = b, b.next
{move}        tail = tail.next
{rest}    tail.next = a or b
{done}    return dummy.next`,
    javascript: `
{def}function merge(a, b) {
{init}  const dummy = new Node(0); let tail = dummy;
{loop}  while (a && b) {
{cmp}    if (a.val <= b.val) {
{takeA}      tail.next = a; a = a.next;
{else}    } else {
{takeB}      tail.next = b; b = b.next;
{else}    }
{move}    tail = tail.next;
{loop}  }
{rest}  tail.next = a ?? b;
{done}  return dummy.next;
{def}}`,
    java: `
{def}Node merge(Node a, Node b) {
{init}    Node dummy = new Node(0), tail = dummy;
{loop}    while (a != null && b != null) {
{cmp}        if (a.val <= b.val) {
{takeA}            tail.next = a; a = a.next;
{else}        } else {
{takeB}            tail.next = b; b = b.next;
{else}        }
{move}        tail = tail.next;
{loop}    }
{rest}    tail.next = (a != null) ? a : b;
{done}    return dummy.next;
{def}}`,
    cpp: `
{def}Node* merge(Node* a, Node* b) {
{init}    Node dummy(0); Node* tail = &dummy;
{loop}    while (a && b) {
{cmp}        if (a->val <= b->val) {
{takeA}            tail->next = a; a = a->next;
{else}        } else {
{takeB}            tail->next = b; b = b->next;
{else}        }
{move}        tail = tail->next;
{loop}    }
{rest}    tail->next = a ? a : b;
{done}    return dummy.next;
{def}}`,
  },
  trace: ({ a, b }) => {
    const r = new Recorder();
    const A = a.map((v, i) => ({ id: `a${i}`, value: `${v}` }));
    const B = b.map((v, i) => ({ id: `b${i}`, value: `${v}` }));
    const out: { id: string; value: string }[] = [];
    let i = 0;
    let j = 0;
    const view = (
      marks: {
        a?: Record<number, "active" | "compare" | "found">;
        b?: Record<number, "active" | "compare" | "found">;
      } = {},
    ): ListVisual => ({
      kind: "list",
      lists: [
        {
          label: "A",
          nodes: A,
          marks: Object.fromEntries(
            A.map((_, k) => [k, k < i ? "dim" : marks.a?.[k]]).filter(
              ([, m]) => m,
            ),
          ),
          pointers: [
            { label: "a", index: i < A.length ? i : null, tone: "primary" },
          ],
        },
        {
          label: "B",
          nodes: B,
          marks: Object.fromEntries(
            B.map((_, k) => [k, k < j ? "dim" : marks.b?.[k]]).filter(
              ([, m]) => m,
            ),
          ),
          pointers: [
            { label: "b", index: j < B.length ? j : null, tone: "accent" },
          ],
        },
        {
          label: "Merged",
          nodes: [{ id: "dummy", value: "•" }, ...out],
          marks: {
            0: "dim",
            ...(out.length ? { [out.length]: "found" as const } : {}),
          },
          pointers: [{ label: "tail", index: out.length, tone: "muted" }],
        },
      ],
    });
    r.push({
      title: "Two sorted chains",
      kind: "idea",
      line: "init",
      text: "Both lists are already sorted. A dummy node (•) gives the merged list a fixed starting point, and tail marks where the next node goes.",
      visual: view(),
    });
    while (i < a.length && j < b.length) {
      const takeA = a[i] <= b[j];
      r.push({
        title: `Compare ${a[i]} and ${b[j]}`,
        kind: "step",
        line: "cmp",
        text: `Look at the two heads: ${a[i]} from A and ${b[j]} from B.`,
        visual: view({ a: { [i]: "compare" }, b: { [j]: "compare" } }),
        vars: vars({ "a.val": a[i], "b.val": b[j] }),
        predict: r.maybeAsk(2, () =>
          a[i] === b[j]
            ? undefined
            : ask(
                `Which node is linked next: ${a[i]} or ${b[j]}?`,
                `${Math.min(a[i], b[j])}`,
                [`${Math.max(a[i], b[j])}`],
                "The smaller head always goes next. Everything behind it is even larger, so nothing smaller can appear later.",
              ),
        ),
      });
      if (takeA) {
        out.push({ id: A[i].id, value: A[i].value });
        i++;
      } else {
        out.push({ id: B[j].id, value: B[j].value });
        j++;
      }
      r.push({
        title: `Link ${out[out.length - 1].value}`,
        kind: "step",
        line: takeA ? "takeA" : "takeB",
        text: `${out[out.length - 1].value} is ${takeA ? (a[i - 1] === b[j] ? "equal, and A wins ties so the merge stays stable" : "smaller") : "smaller"}. Hook it after tail and advance ${takeA ? "a" : "b"}.`,
        visual: view(),
      });
    }
    const restFromA = i < a.length;
    const rest = restFromA ? A.slice(i) : B.slice(j);
    if (rest.length) {
      r.push({
        title: "One list ran out",
        kind: "step",
        line: "rest",
        text: `${restFromA ? "B" : "A"} is empty. The rest of ${restFromA ? "A" : "B"} (${rest.map((n) => n.value).join(", ")}) is already sorted, so link it in one move.`,
        visual: view(
          restFromA
            ? { a: Object.fromEntries(rest.map((_, k) => [i + k, "active"])) }
            : { b: Object.fromEntries(rest.map((_, k) => [j + k, "active"])) },
        ),
      });
      out.push(...rest.map((n) => ({ ...n })));
      if (restFromA) i = a.length;
      else j = b.length;
    }
    const merged = out.map((n) => n.value).join(" → ");
    r.push({
      title: "Merged",
      kind: "result",
      line: "done",
      text: `Return dummy.next: ${merged}. Each node was looked at once, and no new nodes were made.`,
      visual: view(),
    });
    return r.frames;
  },
  verify: ({ a, b }, frames) => {
    const last = frames[frames.length - 1].visual as ListVisual;
    const got = last.lists[2].nodes.slice(1).map((n) => Number(n.value));
    const want = [...a, ...b].sort((x, y) => x - y);
    return got.join() === want.join() ? null : `merged ${got} != ${want}`;
  },
  takeaways: [
    "Always link the smaller head.",
    "A dummy node removes the empty-list special case.",
    "When one list ends, attach the rest of the other.",
  ],
  practice: ["Merge Two Sorted Lists"],
};
export default lesson;
