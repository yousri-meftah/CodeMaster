import type { Lesson, SequenceVisual } from "../types";
import { ask, intInput, Recorder, vars } from "./helpers";

const lesson: Lesson<number> = {
  slug: "recursion",
  chapter: "foundations",
  title: "Recursion and the call stack",
  tagline:
    "A function that calls itself, and the stack that remembers where to come back.",
  minutes: 5,
  level: "Beginner",
  complexity: { time: "O(n)", space: "O(n) stack" },
  input: intInput("n for factorial(n)", 4, 1, 7, [3, 4, 6]),
  code: {
    python: `
{def}def factorial(n):
{base}    if n <= 1:
{base}        return 1
{call}    rest = factorial(n - 1)
{ret}    return n * rest`,
    javascript: `
{def}function factorial(n) {
{base}  if (n <= 1) return 1;
{call}  const rest = factorial(n - 1);
{ret}  return n * rest;
{def}}`,
    java: `
{def}long factorial(int n) {
{base}    if (n <= 1) return 1;
{call}    long rest = factorial(n - 1);
{ret}    return n * rest;
{def}}`,
    cpp: `
{def}long long factorial(int n) {
{base}    if (n <= 1) return 1;
{call}    long long rest = factorial(n - 1);
{ret}    return n * rest;
{def}}`,
  },
  trace: (n) => {
    const r = new Recorder();
    const stack: { id: string; label: string }[] = [];
    const results: string[] = [];
    const seq = (incoming?: string, outgoing?: string): SequenceVisual => ({
      kind: "sequence",
      mode: "stack",
      items: [...stack],
      incoming,
      outgoing,
      extra: { label: "returned", items: [...results] },
    });
    r.push({
      title: "A problem that contains itself",
      kind: "idea",
      line: "def",
      text: `${n}! = ${n} × ${Math.max(1, n - 1)}!. To know factorial(${n}) we first need factorial(${n - 1}), and so on down to 1. Each waiting call is saved on the call stack.`,
      visual: seq(),
      vars: vars({ n }),
    });
    for (let k = n; k >= 1; k--) {
      stack.push({ id: `f${k}`, label: `fact(${k})` });
      if (k > 1) {
        r.push({
          title: `Call factorial(${k})`,
          kind: "step",
          line: "call",
          text: `factorial(${k}) is not a base case. It pauses at "rest = factorial(${k - 1})" and a new call is pushed on top.`,
          visual: seq(`fact(${k})`),
          vars: vars({ n: k, "stack depth": stack.length }),
          predict:
            k === n && n >= 3
              ? ask(
                  `factorial(${k}) is now paused. Which call runs next?`,
                  `factorial(${k - 1})`,
                  [`factorial(${k + 1})`, "none, it returns"],
                  "It needs the answer for n − 1 before it can multiply, so it calls factorial(n − 1).",
                  k,
                )
              : undefined,
        });
      } else {
        r.push({
          title: "Base case",
          kind: "step",
          line: "base",
          text: `factorial(1) returns 1 directly. Without a base case the stack would grow forever (a stack overflow).`,
          visual: seq("fact(1)"),
          vars: vars({ n: 1, "stack depth": stack.length }),
        });
      }
    }
    let value = 1;
    for (let k = 1; k <= n; k++) {
      value = k === 1 ? 1 : value * k;
      stack.pop();
      results.push(`${k}! = ${value}`);
      r.push({
        title: k === 1 ? "Pop factorial(1)" : `factorial(${k}) resumes`,
        kind: "step",
        line: k === 1 ? "base" : "ret",
        text:
          k === 1
            ? "The top frame finishes and is popped. Its result goes back to the caller below it."
            : `The paused call gets rest = ${value / k}, returns ${k} × ${value / k} = ${value}, and is popped.`,
        visual: seq(undefined, `${value}`),
        vars: vars({ n: k, returned: value, "stack depth": stack.length }),
      });
    }
    r.push({
      title: `factorial(${n}) = ${value}`,
      kind: "result",
      line: "ret",
      text: `The stack grew to ${n} frames and unwound back to empty. Time is O(n) calls and the stack itself uses O(n) memory.`,
      visual: seq(),
      vars: vars({ result: value }),
      note: "Every recursive solution needs a base case and must move toward it.",
    });
    return r.frames;
  },
  verify: (n, frames) => {
    let f = 1;
    for (let k = 2; k <= n; k++) f *= k;
    return frames[frames.length - 1].title.endsWith(`= ${f}`)
      ? null
      : "wrong factorial";
  },
  takeaways: [
    "A recursive function solves a smaller copy of the same problem.",
    "The call stack stores paused calls until the base case returns.",
    "Depth n means O(n) stack memory.",
  ],
  practice: ["Arranging Coins", "Plus One"],
};
export default lesson;
