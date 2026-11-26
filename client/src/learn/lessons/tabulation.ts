import type { ArrayVisual, Lesson } from "../types";
import { ask, intInput, Recorder, vars } from "./helpers";

const lesson: Lesson<number> = {
  slug: "tabulation",
  chapter: "dp",
  title: "Tabulation",
  tagline: "Fill a table from the smallest case upward; no recursion needed.",
  minutes: 5,
  level: "Intermediate",
  complexity: { time: "O(n)", space: "O(n), or O(1) keeping two values" },
  input: intInput("Stairs (1 or 2 steps at a time)", 6, 2, 10, [4, 6, 8]),
  code: {
    python: `
{init}ways = [0] * (n + 1)
{base}ways[0], ways[1] = 1, 1             # one way to stand still / climb 1
{loop}for i in range(2, n + 1):
{fill}    ways[i] = ways[i - 1] + ways[i - 2]  # last move was 1 or 2 steps
{done}return ways[n]`,
    javascript: `
{init}const ways = Array(n + 1).fill(0);
{base}ways[0] = 1; ways[1] = 1;
{loop}for (let i = 2; i <= n; i++)
{fill}  ways[i] = ways[i - 1] + ways[i - 2];
{done}return ways[n];`,
    java: `
{init}long[] ways = new long[n + 1];
{base}ways[0] = 1; ways[1] = 1;
{loop}for (int i = 2; i <= n; i++)
{fill}    ways[i] = ways[i - 1] + ways[i - 2];
{done}return ways[n];`,
    cpp: `
{init}vector<long long> ways(n + 1);
{base}ways[0] = 1; ways[1] = 1;
{loop}for (int i = 2; i <= n; i++)
{fill}    ways[i] = ways[i - 1] + ways[i - 2];
{done}return ways[n];`,
  },
  trace: (n) => {
    const r = new Recorder();
    const ways: (number | null)[] = Array(n + 1).fill(null);
    const view = (
      marks: ArrayVisual["marks"] = {},
      ptr?: number,
    ): ArrayVisual => ({
      kind: "array",
      mode: "cells",
      items: ways.map((w, i) => ({
        id: i,
        value: w ?? 0,
        label: w === null ? "" : `${w}`,
      })),
      marks: {
        ...Object.fromEntries(
          ways
            .map((w, i) => [i, w === null ? undefined : "sorted"])
            .filter(([, m]) => m),
        ),
        ...marks,
      },
      pointers:
        ptr === undefined ? [] : [{ label: "i", index: ptr, tone: "primary" }],
      caption: "index = step number, value = number of ways to reach it",
    });
    r.push({
      title: `Ways to climb ${n} stairs`,
      kind: "idea",
      line: "init",
      text: "You may climb 1 or 2 steps at a time. Any route to step i ends with a 1-step from i−1 or a 2-step from i−2, so ways[i] = ways[i−1] + ways[i−2]. Fill a table from the bottom.",
      visual: view(),
    });
    ways[0] = 1;
    ways[1] = 1;
    r.push({
      title: "Base cases",
      kind: "step",
      line: "base",
      text: "One way to be at step 0 (do nothing) and one way to reach step 1.",
      visual: view({ 0: "found", 1: "found" }),
    });
    for (let i = 2; i <= n; i++) {
      const v = ways[i - 1]! + ways[i - 2]!;
      const predict =
        i === Math.min(4, n)
          ? r.maybeAsk(1, () =>
              ask(
                `ways[${i - 1}] = ${ways[i - 1]}, ways[${i - 2}] = ${ways[i - 2]}. What is ways[${i}]?`,
                `${v}`,
                [
                  `${ways[i - 1]! * 2 + 1}`,
                  `${ways[i - 1]! + 1}`,
                  `${ways[i - 2]! * ways[i - 1]! + 2}`,
                ].filter((x) => x !== `${v}`),
                `Add the two cells before it: ${ways[i - 1]} + ${ways[i - 2]} = ${v}.`,
              ),
            )
          : undefined;
      if (predict)
        r.push({
          title: `Fill ways[${i}]`,
          kind: "step",
          line: "fill",
          text: "Which two cells does it depend on?",
          visual: view({ [i - 1]: "compare", [i - 2]: "compare" }, i),
          predict,
        });
      ways[i] = v;
      r.push({
        title: `ways[${i}] = ${v}`,
        kind: "step",
        line: "fill",
        text: `${ways[i - 1]} + ${ways[i - 2]} = ${v}. Every cell it needs is already filled, which is why we go left to right.`,
        visual: view(
          { [i]: "found", [i - 1]: "compare", [i - 2]: "compare" },
          i,
        ),
        vars: vars({ i, "ways[i-1]": ways[i - 1], "ways[i-2]": ways[i - 2] }),
      });
    }
    r.push({
      title: `${ways[n]} ways`,
      kind: "result",
      line: "done",
      text: `ways[${n}] = ${ways[n]}. Bottom-up DP: no recursion, no stack, each cell computed once. Only the last two cells are ever read, so you could keep just two variables.`,
      visual: view({ [n]: "found" }),
    });
    return r.frames;
  },
  legend: { compare: "Read from", found: "Just filled", sorted: "Filled" },
  takeaways: [
    "Define the table: what does cell i mean?",
    "Write the recurrence and the base cases.",
    "Fill in an order where every dependency is ready.",
  ],
  practice: ["Climbing Stairs", "Min Cost Climbing Stairs"],
};
export default lesson;
