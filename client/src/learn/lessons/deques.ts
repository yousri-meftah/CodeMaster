import type { Lesson, SequenceVisual } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { o, opsInput, type Op } from "./ops";

const verbs = [
  { name: "pushfront", arg: true },
  { name: "pushback", arg: true },
  { name: "popfront", arg: false },
  { name: "popback", arg: false },
];

const lesson: Lesson<Op[]> = {
  slug: "deques",
  chapter: "stacks-queues",
  title: "Deques",
  tagline: "A double-ended queue: add or remove at either end in O(1).",
  minutes: 4,
  level: "Beginner",
  complexity: { time: "O(1) at both ends", space: "O(n)" },
  input: opsInput(
    "Operations",
    verbs,
    [
      o("pushback", 5),
      o("pushback", 9),
      o("pushfront", 2),
      o("pushfront", 7),
      o("popback"),
      o("popfront"),
      o("pushback", 4),
    ],
    [
      {
        label: "Both ends",
        value: [
          o("pushback", 5),
          o("pushback", 9),
          o("pushfront", 2),
          o("pushfront", 7),
          o("popback"),
          o("popfront"),
          o("pushback", 4),
        ],
      },
      {
        label: "Use as a stack",
        value: [
          o("pushback", 1),
          o("pushback", 2),
          o("pushback", 3),
          o("popback"),
          o("popback"),
        ],
      },
    ],
  ),
  code: {
    python: `
{init}from collections import deque
{init}d = deque()
{pf}d.appendleft(x)   # push front
{pb}d.append(x)       # push back
{of}d.popleft()       # pop front
{ob}d.pop()           # pop back`,
    javascript: `
{init}// JS has no built-in deque; a ring buffer or two stacks work.
{init}const d = new Deque();
{pf}d.pushFront(x);
{pb}d.pushBack(x);
{of}d.popFront();
{ob}d.popBack();`,
    java: `
{init}Deque<Integer> d = new ArrayDeque<>();
{pf}d.offerFirst(x);
{pb}d.offerLast(x);
{of}d.pollFirst();
{ob}d.pollLast();`,
    cpp: `
{init}std::deque<int> d;
{pf}d.push_front(x);
{pb}d.push_back(x);
{of}d.pop_front();
{ob}d.pop_back();`,
  },
  trace: (ops) => {
    const r = new Recorder();
    const items: { id: string; label: string }[] = [];
    let uid = 0;
    const view = (extra: Partial<SequenceVisual> = {}): SequenceVisual => ({
      kind: "sequence",
      mode: "deque",
      items: [...items],
      ...extra,
    });
    r.push({
      title: "Doors at both ends",
      kind: "idea",
      line: "init",
      text: "A deque is a queue and a stack in one. Use only the back and it is a stack; push back and pop front and it is a queue.",
      visual: view(),
    });
    ops.forEach((op, k) => {
      const front = op.op.endsWith("front");
      if (op.op.startsWith("push")) {
        const it = { id: `d${uid++}`, label: `${op.arg}` };
        if (front) items.unshift(it);
        else items.push(it);
        r.push({
          title: `${op.op} ${op.arg}`,
          kind: "step",
          line: front ? "pf" : "pb",
          text: `${op.arg} joins at the ${front ? "front" : "back"}.`,
          visual: view({
            incoming: `${op.arg}`,
            marks: { [front ? 0 : items.length - 1]: "active" },
          }),
          vars: vars({ size: items.length }),
        });
        return;
      }
      if (!items.length) {
        r.push({
          title: `${op.op} on empty`,
          kind: "step",
          line: front ? "of" : "ob",
          text: "The deque is empty, so there is nothing to pop.",
          visual: view(),
        });
        return;
      }
      const at = front ? 0 : items.length - 1;
      const v = items[at].label;
      r.push({
        title: op.op,
        kind: "step",
        line: front ? "of" : "ob",
        text: `Remove from the ${front ? "front" : "back"}.`,
        visual: view({ marks: { [at]: "swap" } }),
        predict:
          items.length > 1
            ? r.maybeAsk(1, () =>
                ask(
                  `What does ${op.op} return?`,
                  v,
                  [items[front ? items.length - 1 : 0].label],
                  `The ${front ? "front" : "back"} end currently holds ${v}.`,
                  k,
                ),
              )
            : undefined,
      });
      items.splice(at, 1);
      r.push({
        title: `${op.op} → ${v}`,
        kind: "step",
        line: front ? "of" : "ob",
        text: `${v} is gone. ${items.length ? `Front is ${items[0].label}, back is ${items[items.length - 1].label}.` : "Empty again."}`,
        visual: view({ outgoing: v }),
      });
    });
    r.push({
      title: "Flexible at both ends",
      kind: "result",
      line: "init",
      text: `Final deque, front to back: ${items.length ? items.map((i) => i.label).join(", ") : "empty"}. Deques power sliding-window tricks, which the monotonic queue lesson builds on.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "Four O(1) operations: push and pop at each end.",
    "A deque can act as a stack or a queue.",
    "It is the engine behind monotonic queues.",
  ],
  practice: ["Design Circular Deque"],
};
export default lesson;
