import type { Lesson, SequenceVisual } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { o, opsInput, type Op } from "./ops";

const lesson: Lesson<Op[]> = {
  slug: "queues",
  chapter: "stacks-queues",
  title: "Queues",
  tagline: "First in, first out: join at the back, leave from the front.",
  minutes: 4,
  level: "Beginner",
  complexity: { time: "O(1) enqueue / dequeue", space: "O(n)" },
  input: opsInput(
    "Operations",
    [
      { name: "enqueue", arg: true },
      { name: "dequeue", arg: false },
    ],
    [
      o("enqueue", 3),
      o("enqueue", 7),
      o("enqueue", 9),
      o("dequeue"),
      o("enqueue", 2),
      o("dequeue"),
      o("dequeue"),
    ],
    [
      {
        label: "Ticket line",
        value: [
          o("enqueue", 3),
          o("enqueue", 7),
          o("enqueue", 9),
          o("dequeue"),
          o("enqueue", 2),
          o("dequeue"),
          o("dequeue"),
        ],
      },
      {
        label: "Fill then drain",
        value: [
          o("enqueue", 1),
          o("enqueue", 2),
          o("enqueue", 3),
          o("dequeue"),
          o("dequeue"),
          o("dequeue"),
        ],
      },
    ],
  ),
  code: {
    python: `
{init}from collections import deque
{init}q = deque()
{enq}q.append(x)          # join at the back
{deq}front = q.popleft()  # leave from the front, O(1)
{empty}if not q: ...       # nothing waiting`,
    javascript: `
{init}// Arrays shift in O(n); a head index keeps dequeue O(1)
{init}const q = []; let head = 0;
{enq}q.push(x);                 // join at the back
{deq}const front = q[head++];   // leave from the front
{empty}if (head === q.length) {} // nothing waiting`,
    java: `
{init}Queue<Integer> q = new ArrayDeque<>();
{enq}q.offer(x);               // join at the back
{deq}int front = q.poll();     // leave from the front
{empty}if (q.isEmpty()) {}      // nothing waiting`,
    cpp: `
{init}std::queue<int> q;
{enq}q.push(x);                       // join at the back
{deq}int front = q.front(); q.pop();  // leave from the front
{empty}if (q.empty()) {}               // nothing waiting`,
  },
  trace: (ops) => {
    const r = new Recorder();
    const items: { id: string; label: string }[] = [];
    let uid = 0;
    const view = (extra: Partial<SequenceVisual> = {}): SequenceVisual => ({
      kind: "sequence",
      mode: "queue",
      items: [...items],
      ...extra,
    });
    r.push({
      title: "A line at the counter",
      kind: "idea",
      line: "init",
      text: "New arrivals join at the back. The person at the front is served first (FIFO).",
      visual: view(),
    });
    ops.forEach((op, k) => {
      if (op.op === "enqueue") {
        items.push({ id: `q${uid++}`, label: `${op.arg}` });
        r.push({
          title: `enqueue ${op.arg}`,
          kind: "step",
          line: "enq",
          text: `${op.arg} joins at the back.`,
          visual: view({
            incoming: `${op.arg}`,
            marks: { [items.length - 1]: "active" },
          }),
          vars: vars({ size: items.length }),
        });
        return;
      }
      if (!items.length) {
        r.push({
          title: "dequeue on empty",
          kind: "step",
          line: "empty",
          text: "Nobody is waiting, so there is nothing to dequeue. Check before you take.",
          visual: view(),
        });
        return;
      }
      const front = items[0].label;
      r.push({
        title: "dequeue",
        kind: "step",
        line: "deq",
        text: "dequeue takes from the front.",
        visual: view({ marks: { 0: "swap" } }),
        predict:
          items.length > 1
            ? r.maybeAsk(1, () =>
                ask(
                  "Which value comes out?",
                  front,
                  [
                    items[items.length - 1].label,
                    ...(items.length > 2 ? [items[1].label] : []),
                  ],
                  `${front} has waited longest, so it is at the front. A queue is fair: first in, first out.`,
                  k,
                ),
              )
            : undefined,
      });
      items.shift();
      r.push({
        title: `dequeue → ${front}`,
        kind: "step",
        line: "deq",
        text: `${front} leaves. ${items.length ? `${items[0].label} is now at the front.` : "The queue is empty."}`,
        visual: view({ outgoing: front }),
        vars: vars({ size: items.length, returned: front }),
      });
    });
    r.push({
      title: "First in, first out",
      kind: "result",
      line: "init",
      text: `Left in line, front to back: ${items.length ? items.map((i) => i.label).join(", ") : "nobody"}. Queues power BFS, task schedulers and print spoolers.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "Add at the back, remove from the front.",
    "Order of arrival is order of service.",
    "Use a deque or ring buffer so both ends are O(1).",
  ],
  practice: ["Implement Queue using Stacks"],
};
export default lesson;
