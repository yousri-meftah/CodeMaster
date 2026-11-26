import type { Lesson, SequenceVisual } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { o, opsInput, type Op } from "./ops";

const CAP = 6;

const lesson: Lesson<Op[]> = {
  slug: "circular-buffer",
  chapter: "stacks-queues",
  title: "Circular buffer",
  tagline: "A fixed array that wraps around, so a queue never has to shift.",
  minutes: 5,
  level: "Intermediate",
  complexity: { time: "O(1) enqueue / dequeue", space: "O(capacity)" },
  input: opsInput(
    "Operations",
    [
      { name: "enqueue", arg: true },
      { name: "dequeue", arg: false },
    ],
    [
      o("enqueue", 5),
      o("enqueue", 8),
      o("enqueue", 1),
      o("enqueue", 4),
      o("dequeue"),
      o("dequeue"),
      o("enqueue", 7),
      o("enqueue", 2),
      o("enqueue", 6),
      o("dequeue"),
    ],
    [
      {
        label: "Wrap around",
        value: [
          o("enqueue", 5),
          o("enqueue", 8),
          o("enqueue", 1),
          o("enqueue", 4),
          o("dequeue"),
          o("dequeue"),
          o("enqueue", 7),
          o("enqueue", 2),
          o("enqueue", 6),
          o("dequeue"),
        ],
      },
      {
        label: "Fill it up",
        value: [
          o("enqueue", 1),
          o("enqueue", 2),
          o("enqueue", 3),
          o("enqueue", 4),
          o("enqueue", 5),
          o("enqueue", 6),
          o("enqueue", 7),
        ],
      },
    ],
    12,
  ),
  code: {
    python: `
{init}buf, head, size = [None] * CAP, 0, 0
{enq}def enqueue(x):
{full}    if size == CAP: raise OverflowError("full")
{tail}    tail = (head + size) % CAP   # wraps to 0 after the last slot
{write}    buf[tail] = x; size += 1
{deq}def dequeue():
{empty}    if size == 0: raise IndexError("empty")
{read}    x, buf[head] = buf[head], None
{move}    head = (head + 1) % CAP; size -= 1
{read}    return x`,
    javascript: `
{init}const buf = new Array(CAP); let head = 0, size = 0;
{enq}function enqueue(x) {
{full}  if (size === CAP) throw new Error("full");
{tail}  const tail = (head + size) % CAP;  // wraps to 0
{write}  buf[tail] = x; size++;
{enq}}
{deq}function dequeue() {
{empty}  if (size === 0) throw new Error("empty");
{read}  const x = buf[head];
{move}  head = (head + 1) % CAP; size--;
{read}  return x;
{deq}}`,
    java: `
{init}int[] buf = new int[CAP]; int head = 0, size = 0;
{enq}void enqueue(int x) {
{full}    if (size == CAP) throw new IllegalStateException("full");
{tail}    int tail = (head + size) % CAP;   // wraps to 0
{write}    buf[tail] = x; size++;
{enq}}
{deq}int dequeue() {
{empty}    if (size == 0) throw new IllegalStateException("empty");
{read}    int x = buf[head];
{move}    head = (head + 1) % CAP; size--;
{read}    return x;
{deq}}`,
    cpp: `
{init}int buf[CAP]; int head = 0, size = 0;
{enq}void enqueue(int x) {
{full}    if (size == CAP) throw std::runtime_error("full");
{tail}    int tail = (head + size) % CAP;   // wraps to 0
{write}    buf[tail] = x; size++;
{enq}}
{deq}int dequeue() {
{empty}    if (size == 0) throw std::runtime_error("empty");
{read}    int x = buf[head];
{move}    head = (head + 1) % CAP; size--;
{read}    return x;
{deq}}`,
  },
  trace: (ops) => {
    const r = new Recorder();
    const buf: (number | null)[] = Array(CAP).fill(null);
    let head = 0;
    let size = 0;
    const view = (
      marks: Record<number, "active" | "compare"> = {},
      extra: Partial<SequenceVisual> = {},
    ): SequenceVisual => ({
      kind: "sequence",
      mode: "ring",
      capacity: CAP,
      items: buf.map((v, i) => ({ id: i, label: v === null ? "" : `${v}` })),
      marks,
      head,
      tail: (head + size) % CAP,
      ...extra,
    });
    r.push({
      title: "An array bent into a ring",
      kind: "idea",
      line: "init",
      text: `${CAP} fixed slots. head points at the oldest value; tail is where the next one goes. When either reaches slot ${CAP - 1}, it wraps back to 0.`,
      visual: view(),
    });
    let wrapAsked = false;
    ops.forEach((op, k) => {
      if (op.op === "enqueue") {
        if (size === CAP) {
          r.push({
            title: `enqueue ${op.arg}: full`,
            kind: "step",
            line: "full",
            text: `All ${CAP} slots hold values. A plain buffer refuses (some versions overwrite the oldest instead).`,
            visual: view({ [head]: "compare" }),
            predict: !wrapAsked
              ? ((wrapAsked = true),
                ask(
                  `size is ${CAP} and capacity is ${CAP}. What happens to ${op.arg}?`,
                  "It is refused: the buffer is full",
                  [`It goes in slot ${CAP}`, "The array grows"],
                  "A circular buffer has a fixed size. With size == capacity there is no free slot, so enqueue fails.",
                  k,
                ))
              : undefined,
          });
          return;
        }
        const tail = (head + size) % CAP;
        const wraps = tail < head || (tail === 0 && size > 0);
        r.push({
          title: `enqueue ${op.arg}`,
          kind: "step",
          line: "tail",
          text: `tail = (head + size) % ${CAP} = (${head} + ${size}) % ${CAP} = ${tail}.${wraps ? " It wrapped past the end back to the start." : ""}`,
          visual: view({ [tail]: "compare" }),
          predict:
            !wrapAsked && head + size >= CAP
              ? ((wrapAsked = true),
                ask(
                  `head is ${head} and size is ${size}. Which slot does ${op.arg} go into?`,
                  `${tail}`,
                  [`${head + size}`, `${CAP - 1}`, `${head}`].filter(
                    (x) => x !== `${tail}`,
                  ),
                  `(${head} + ${size}) % ${CAP} = ${tail}. Slot ${head + size} does not exist, so the index wraps.`,
                  k,
                ))
              : undefined,
          vars: vars({ head, size, tail }),
        });
        buf[tail] = op.arg!;
        size++;
        r.push({
          title: `Stored ${op.arg} in slot ${tail}`,
          kind: "step",
          line: "write",
          text: `size is now ${size}.`,
          visual: view({ [tail]: "active" }),
        });
        return;
      }
      if (size === 0) {
        r.push({
          title: "dequeue: empty",
          kind: "step",
          line: "empty",
          text: "size is 0, so there is nothing to return.",
          visual: view(),
        });
        return;
      }
      const x = buf[head]!;
      r.push({
        title: "dequeue",
        kind: "step",
        line: "read",
        text: `Read the oldest value at head (slot ${head}): ${x}.`,
        visual: view({ [head]: "compare" }),
        vars: vars({ head, size }),
      });
      buf[head] = null;
      head = (head + 1) % CAP;
      size--;
      r.push({
        title: `dequeue → ${x}`,
        kind: "step",
        line: "move",
        text: `Move head forward to slot ${head}. Nothing else shifts: that is the whole point.`,
        visual: view({}, { outgoing: `${x}` }),
        vars: vars({ head, size }),
      });
    });
    r.push({
      title: "No shifting, ever",
      kind: "result",
      line: "init",
      text: `${size} value${size === 1 ? "" : "s"} stored, head at slot ${head}. Each operation moved one index, so every call was O(1) with no wasted slots.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "Indexes wrap with % capacity.",
    "head is the oldest value; tail = (head + size) % capacity.",
    "Great for fixed-size streams, audio buffers and logs.",
  ],
  practice: ["Design Circular Queue"],
};
export default lesson;
