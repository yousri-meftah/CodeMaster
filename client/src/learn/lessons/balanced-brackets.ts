import type { Frame, Lesson, StackVisual } from "../types";

const PAIRS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
const OPEN = new Set(["(", "[", "{"]);

const lesson: Lesson<string> = {
  slug: "balanced-brackets",
  chapter: "stacks-queues",
  title: "Balanced Brackets",
  tagline: "Use a stack to check that every bracket is closed in the right order.",
  minutes: 4,
  level: "Beginner",
  complexity: { time: "O(n)", space: "O(n)" },
  input: {
    label: "Bracket string",
    hint: "Up to 16 characters using ( ) [ ] { }.",
    defaultValue: "{[()()]}",
    presets: [
      { label: "Balanced", value: "{[()()]}" },
      { label: "Wrong order", value: "([)]" },
      { label: "Left open", value: "(()[" },
    ],
    format: (s) => s,
    parse: (text) => {
      const s = text.replace(/\s+/g, "");
      if (!s.length || s.length > 16) return { error: "Use 1 to 16 bracket characters." };
      if (!/^[()[\]{}]+$/.test(s)) return { error: "Only ( ) [ ] { } are allowed." };
      return { value: s };
    },
    freeText: true,
  },
  code: {
    python: `
{def}def is_balanced(s):
{init}    pairs = {")": "(", "]": "[", "}": "{"}
{init}    stack = []
{loop}    for ch in s:
{push}        if ch not in pairs:
{push}            stack.append(ch)
{check}        elif not stack or stack.pop() != pairs[ch]:
{fail}            return False
{end}    return not stack`,
    javascript: `
{def}function isBalanced(s) {
{init}  const pairs = { ")": "(", "]": "[", "}": "{" };
{init}  const stack = [];
{loop}  for (const ch of s) {
{push}    if (!(ch in pairs)) stack.push(ch);
{check}    else if (stack.pop() !== pairs[ch])
{fail}      return false;
{loop}  }
{end}  return stack.length === 0;
{def}}`,
    java: `
{def}boolean isBalanced(String s) {
{init}    Map<Character, Character> pairs = Map.of(')', '(', ']', '[', '}', '{');
{init}    ArrayDeque<Character> stack = new ArrayDeque<>();
{loop}    for (char ch : s.toCharArray()) {
{push}        if (!pairs.containsKey(ch)) stack.push(ch);
{check}        else if (stack.isEmpty() || stack.pop() != pairs.get(ch))
{fail}            return false;
{loop}    }
{end}    return stack.isEmpty();
{def}}`,
    cpp: `
{def}bool isBalanced(const string& s) {
{init}    map<char, char> pairs{{')', '('}, {']', '['}, {'}', '{'}};
{init}    vector<char> stack;
{loop}    for (char ch : s) {
{push}        if (!pairs.count(ch)) { stack.push_back(ch); continue; }
{check}        if (stack.empty() || stack.back() != pairs[ch])
{fail}            return false;
{check}        stack.pop_back();
{loop}    }
{end}    return stack.empty();
{def}}`,
  },
  trace: (s) => {
    const stack: string[] = [];
    const frames: Frame[] = [];
    const visual = (cursor: number, status: StackVisual["status"] = "running"): StackVisual => ({
      kind: "stack",
      input: s,
      cursor,
      stack: [...stack],
      status,
    });
    const vars = (i: number) => [
      { name: "i", value: String(i) },
      { name: "stack", value: stack.length ? stack.join(" ") : "empty" },
    ];
    let predicted = false;

    frames.push({
      title: "Last opened, first closed",
      kind: "idea",
      line: "init",
      text: "Each closing bracket must match the most recent bracket that is still open. \"Most recent\" is exactly what a stack gives us: push openers, pop on closers.",
      visual: visual(-1),
      vars: vars(-1),
    });

    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (OPEN.has(ch)) {
        stack.push(ch);
        frames.push({
          title: `Push ${ch}`,
          kind: "step",
          line: "push",
          text: `${ch} opens something, so it goes on top of the stack and waits for its partner.`,
          visual: visual(i),
          vars: vars(i),
        });
        continue;
      }
      const top = stack[stack.length - 1];
      const predict =
        !predicted && top !== undefined
          ? {
              question: `The closer is ${ch} and the top of the stack is ${top}. Is this a valid pair?`,
              options: ["Yes, pop it", "No, fail"],
              answer: top === PAIRS[ch] ? 0 : 1,
              explain: `${ch} needs ${PAIRS[ch]} on top. The top is ${top}.`,
            }
          : undefined;
      if (predict) predicted = true;
      frames.push({
        title: `Read ${ch}`,
        kind: "step",
        line: "check",
        text: top
          ? `${ch} is a closer. It has to match the most recent opener, which is the top of the stack: ${top}.`
          : `${ch} is a closer, but the stack is empty: there is no opener waiting for it.`,
        visual: visual(i),
        vars: vars(i),
        predict,
      });
      if (top === PAIRS[ch]) {
        frames.push({
          title: `${ch} meets ${top}`,
          kind: "step",
          line: "check",
          text: `The top is ${top}, the partner of ${ch}. Pop it: that pair is closed.`,
          visual: visual(i, "match"),
          vars: vars(i),
        });
        stack.pop();
        frames.push({
          title: "Pair removed",
          kind: "step",
          line: "check",
          text: stack.length ? `${stack[stack.length - 1]} is back on top, still waiting.` : "The stack is empty again.",
          visual: visual(i),
          vars: vars(i),
        });
      } else {
        frames.push({
          title: top ? `${ch} cannot close ${top}` : `${ch} has nothing to close`,
          kind: "result",
          line: "fail",
          text: top
            ? `${ch} needs ${PAIRS[ch]} on top, but the most recent opener is ${top}. The brackets cross, so the string is not balanced.`
            : `The stack is empty, so this ${ch} closes something that was never opened. Not balanced.`,
          visual: visual(i, "invalid"),
          vars: vars(i),
        });
        return frames;
      }
    }

    frames.push({
      title: stack.length ? "Left open" : "Balanced",
      kind: "result",
      line: "end",
      text: stack.length
        ? `We reached the end but ${stack.join(" ")} ${stack.length > 1 ? "are" : "is"} still on the stack: never closed, so not balanced.`
        : "Every opener found its partner in the right order and the stack is empty: balanced.",
      visual: visual(s.length, stack.length ? "invalid" : "valid"),
      vars: vars(s.length),
    });
    return frames;
  },
  takeaways: [
    "A stack remembers what is still open, most recent on top.",
    "Fail early on a wrong closer; at the end the stack must be empty.",
    "One pass over the string: O(n) time.",
  ],
  practice: ["Valid Parentheses"],
};

export default lesson;
