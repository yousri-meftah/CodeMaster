import type { ArrayVisual, Lesson } from "../types";
import { ask, numberListInput, Recorder, vars } from "./helpers";

const lesson: Lesson<number[]> = {
  slug: "monotonic-stack",
  chapter: "stacks-queues",
  title: "Monotonic stack",
  tagline: "Find the next greater element for every value in one pass.",
  minutes: 6,
  level: "Intermediate",
  complexity: {
    time: "O(n)",
    space: "O(n)",
    note: "Each index is pushed once and popped at most once.",
  },
  input: numberListInput(
    "Values",
    [2, 7, 3, 5, 4, 6, 8],
    [
      { label: "Mixed", value: [2, 7, 3, 5, 4, 6, 8] },
      { label: "Falling", value: [9, 7, 5, 3] },
      { label: "Temperatures", value: [73, 74, 75, 71, 69, 72, 76] },
    ],
    { min: 3, max: 9 },
  ),
  code: {
    python: `
{def}def next_greater(a):
{init}    ans, stack = [-1] * len(a), []   # stack holds indices
{loop}    for i, x in enumerate(a):
{while}        while stack and a[stack[-1]] < x:
{pop}            ans[stack.pop()] = x     # x is their answer
{push}        stack.append(i)
{done}    return ans`,
    javascript: `
{def}function nextGreater(a) {
{init}  const ans = Array(a.length).fill(-1), stack = [];
{loop}  for (let i = 0; i < a.length; i++) {
{while}    while (stack.length && a[stack.at(-1)] < a[i]) {
{pop}      ans[stack.pop()] = a[i];
{while}    }
{push}    stack.push(i);
{loop}  }
{done}  return ans;
{def}}`,
    java: `
{def}int[] nextGreater(int[] a) {
{init}    int[] ans = new int[a.length]; Arrays.fill(ans, -1);
{init}    Deque<Integer> stack = new ArrayDeque<>();
{loop}    for (int i = 0; i < a.length; i++) {
{while}        while (!stack.isEmpty() && a[stack.peek()] < a[i]) {
{pop}            ans[stack.pop()] = a[i];
{while}        }
{push}        stack.push(i);
{loop}    }
{done}    return ans;
{def}}`,
    cpp: `
{def}vector<int> nextGreater(const vector<int>& a) {
{init}    vector<int> ans(a.size(), -1); vector<int> st;
{loop}    for (int i = 0; i < (int)a.size(); i++) {
{while}        while (!st.empty() && a[st.back()] < a[i]) {
{pop}            ans[st.back()] = a[i]; st.pop_back();
{while}        }
{push}        st.push_back(i);
{loop}    }
{done}    return ans;
{def}}`,
  },
  trace: (a) => {
    const r = new Recorder();
    const ans = a.map(() => -1);
    const stack: number[] = [];
    const items = a.map((v, i) => ({ id: i, value: v }));
    const view = (
      i: number | null,
      marks: ArrayVisual["marks"] = {},
    ): ArrayVisual => {
      const m: ArrayVisual["marks"] = {};
      a.forEach((_, k) => {
        if (ans[k] !== -1) m[k] = "sorted";
        else if (stack.includes(k)) m[k] = "pivot";
      });
      return {
        kind: "array",
        mode: "bars",
        items,
        marks: { ...m, ...marks },
        pointers: i === null ? [] : [{ label: "i", index: i, tone: "primary" }],
        buffer: {
          label: "stack (waiting, bottom → top)",
          items: stack.length
            ? stack.map((k) => ({ id: 100 + k, value: a[k] }))
            : [null],
        },
        caption: `answers: [${ans.join(", ")}]`,
      };
    };
    r.push({
      title: "Who is waiting for a taller value?",
      kind: "idea",
      line: "init",
      text: "Scan left to right. The stack holds values still waiting for something bigger. It always stays in falling order from bottom to top, which is why it is called monotonic.",
      visual: view(null),
    });
    a.forEach((x, i) => {
      let count = 0;
      for (let t = stack.length - 1; t >= 0 && a[stack[t]] < x; t--) count++;
      const predict = stack.length
        ? r.maybeAsk(2, () =>
            ask(
              `${x} arrives. How many waiting values does it answer?`,
              `${count}`,
              ["0", "1", "2", `${stack.length}`]
                .filter((v) => v !== `${count}`)
                .slice(0, 2),
              `It pops every waiting value smaller than ${x}, from the top down, and stops at the first one that is bigger or equal. That gives ${count}.`,
              i,
            ),
          )
        : undefined;
      r.push({
        title: `Read ${x}`,
        kind: "step",
        line: "loop",
        text: stack.length
          ? `Compare ${x} with the top of the stack (${a[stack[stack.length - 1]]}).`
          : `The stack is empty, so ${x} has nobody to answer.`,
        visual: view(i, {
          [i]: "active",
          ...(stack.length
            ? { [stack[stack.length - 1]]: "compare" as const }
            : {}),
        }),
        vars: vars({ i, x }),
        predict,
      });
      while (stack.length && a[stack[stack.length - 1]] < x) {
        const j = stack[stack.length - 1];
        stack.pop();
        ans[j] = x;
        r.push({
          title: `${x} answers ${a[j]}`,
          kind: "step",
          line: "pop",
          text: `${a[j]} < ${x}, so the next greater element for ${a[j]} is ${x}. Pop it.`,
          visual: view(i, { [i]: "active", [j]: "found" }),
        });
      }
      stack.push(i);
      r.push({
        title: `Push ${x}`,
        kind: "step",
        line: "push",
        text: `${x} now waits for its own answer.${stack.length > 1 ? ` It is smaller than or equal to ${a[stack[stack.length - 2]]} below it, so the order still falls.` : ""}`,
        visual: view(i, { [i]: "pivot" }),
      });
    });
    r.push({
      title: "Leftovers get -1",
      kind: "result",
      line: "done",
      text: `Values still on the stack (${stack.map((k) => a[k]).join(", ")}) never saw anything bigger. Answers: [${ans.join(", ")}].`,
      visual: view(null),
    });
    return r.frames;
  },
  verify: (a, frames) => {
    const want = a.map((x, i) => a.slice(i + 1).find((y) => y > x) ?? -1);
    return frames[frames.length - 1].text.includes(`[${want.join(", ")}]`)
      ? null
      : "wrong answers";
  },
  legend: {
    pivot: "Waiting on stack",
    sorted: "Answered",
    found: "Just answered",
  },
  takeaways: [
    "The stack holds unanswered items in falling order.",
    "A new value pops everything smaller than it.",
    "Each index is pushed and popped once: O(n).",
  ],
  practice: ["Daily Temperatures", "Next Greater Element I"],
};
export default lesson;
