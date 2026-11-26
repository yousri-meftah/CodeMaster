import type { Lesson, SequenceVisual } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { o, opsInput, type Op } from "./ops";

const lesson: Lesson<Op[]> = {
  slug: "stacks",
  chapter: "stacks-queues",
  title: "Stacks",
  tagline: "Last in, first out: you only ever touch the top.",
  minutes: 4,
  level: "Beginner",
  complexity: { time: "O(1) push / pop / peek", space: "O(n)" },
  input: opsInput(
    "Operations",
    [
      { name: "push", arg: true },
      { name: "pop", arg: false },
      { name: "peek", arg: false },
    ],
    [
      o("push", 4),
      o("push", 8),
      o("push", 15),
      o("pop"),
      o("push", 16),
      o("peek"),
      o("pop"),
      o("pop"),
    ],
    [
      {
        label: "Mixed",
        value: [
          o("push", 4),
          o("push", 8),
          o("push", 15),
          o("pop"),
          o("push", 16),
          o("peek"),
          o("pop"),
          o("pop"),
        ],
      },
      {
        label: "Undo history",
        value: [
          o("push", 1),
          o("push", 2),
          o("push", 3),
          o("pop"),
          o("pop"),
          o("push", 9),
        ],
      },
      { label: "Pop too far", value: [o("push", 5), o("pop"), o("pop")] },
    ],
  ),
  code: {
    python: `
{init}stack = []                 # a Python list works as a stack
{push}stack.append(x)            # push onto the top
{pop}top = stack.pop()          # remove and return the top
{peek}top = stack[-1]            # look without removing
{empty}if not stack: ...          # popping an empty stack is an error`,
    javascript: `
{init}const stack = [];
{push}stack.push(x);              // push onto the top
{pop}const top = stack.pop();    // remove and return the top
{peek}const top = stack.at(-1);   // look without removing
{empty}if (stack.length === 0) {}  // nothing to pop`,
    java: `
{init}Deque<Integer> stack = new ArrayDeque<>();
{push}stack.push(x);              // push onto the top
{pop}int top = stack.pop();      // remove and return the top
{peek}int top = stack.peek();     // look without removing
{empty}if (stack.isEmpty()) {}     // nothing to pop`,
    cpp: `
{init}std::stack<int> st;
{push}st.push(x);                 // push onto the top
{pop}int top = st.top(); st.pop();
{peek}int top = st.top();         // look without removing
{empty}if (st.empty()) {}          // nothing to pop`,
  },
  trace: (ops) => {
    const r = new Recorder();
    const items: { id: string; label: string }[] = [];
    let uid = 0;
    const view = (extra: Partial<SequenceVisual> = {}): SequenceVisual => ({
      kind: "sequence",
      mode: "stack",
      items: [...items],
      ...extra,
    });
    r.push({
      title: "A pile of plates",
      kind: "idea",
      line: "init",
      text: "A stack only lets you add or remove at the top. Whatever went in last comes out first (LIFO).",
      visual: view(),
    });
    ops.forEach((op, k) => {
      if (op.op === "push") {
        items.push({ id: `s${uid++}`, label: `${op.arg}` });
        r.push({
          title: `push ${op.arg}`,
          kind: "step",
          line: "push",
          text: `${op.arg} goes on top. Nothing underneath moves.`,
          visual: view({ incoming: `${op.arg}` }),
          vars: vars({ size: items.length, top: op.arg }),
        });
        return;
      }
      if (!items.length) {
        r.push({
          title: `${op.op} on empty`,
          kind: "step",
          line: "empty",
          text: `The stack is empty, so ${op.op} has nothing to return. Real code would raise an error here, so always check first.`,
          visual: view(),
          predict: r.maybeAsk(1, () =>
            ask(
              `The stack is empty. What happens on ${op.op}?`,
              "An error (check isEmpty first)",
              ["It returns 0", "It returns the last popped value"],
              "There is no top to return. Python raises IndexError, Java throws, C++ is undefined behaviour.",
              k,
            ),
          ),
        });
        return;
      }
      const top = items[items.length - 1].label;
      if (op.op === "peek") {
        r.push({
          title: `peek → ${top}`,
          kind: "step",
          line: "peek",
          text: `peek reads the top (${top}) and leaves it in place.`,
          visual: view({ marks: { [items.length - 1]: "found" } }),
        });
        return;
      }
      const wrong = items.length > 1 ? [items[0].label] : [];
      r.push({
        title: `pop`,
        kind: "step",
        line: "pop",
        text: `pop removes whatever is on top.`,
        visual: view({ marks: { [items.length - 1]: "swap" } }),
        predict: wrong.length
          ? r.maybeAsk(1, () =>
              ask(
                "Which value does this pop return?",
                top,
                [...wrong, ...(items.length > 2 ? [items[1].label] : [])],
                `${top} was pushed most recently, so it is on top. The first value pushed (${items[0].label}) is at the bottom and comes out last.`,
                k,
              ),
            )
          : undefined,
      });
      items.pop();
      r.push({
        title: `pop → ${top}`,
        kind: "step",
        line: "pop",
        text: `${top} is removed. ${items.length ? `${items[items.length - 1].label} is the new top.` : "The stack is empty now."}`,
        visual: view({ outgoing: top }),
        vars: vars({ size: items.length, returned: top }),
      });
    });
    r.push({
      title: "Last in, first out",
      kind: "result",
      line: "init",
      text: `Final stack, bottom to top: ${items.length ? items.map((i) => i.label).join(", ") : "empty"}. Every operation touched only the top, so each was O(1).`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "Push and pop happen at the same end.",
    "The last value pushed is the first popped.",
    "Use stacks for undo, nesting and 'most recent' questions.",
  ],
  practice: ["Valid Parentheses", "Min Stack"],
};
export default lesson;
