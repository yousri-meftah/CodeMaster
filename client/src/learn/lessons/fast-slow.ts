import type { Lesson, ListVisual } from "../types";
import { ask, presetInput, Recorder, vars } from "./helpers";

type Input = { values: number[]; cycleTo: number | null };

const lesson: Lesson<Input> = {
  slug: "fast-slow",
  chapter: "linked-lists",
  title: "Fast and slow pointers",
  tagline:
    "One pointer moves 1 step, the other 2. If they ever meet, the list has a loop.",
  minutes: 5,
  level: "Intermediate",
  complexity: { time: "O(n)", space: "O(1)" },
  input: presetInput("List", "Choose a list with or without a loop.", [
    { label: "Has a loop", value: { values: [3, 8, 1, 6, 4, 9], cycleTo: 2 } },
    {
      label: "No loop",
      value: { values: [2, 7, 5, 11, 4, 6, 13], cycleTo: null },
    },
    { label: "Loop to the head", value: { values: [5, 1, 9, 2], cycleTo: 0 } },
  ]),
  code: {
    python: `
{def}def has_cycle(head):
{init}    slow = fast = head
{loop}    while fast and fast.next:
{move}        slow = slow.next
{move}        fast = fast.next.next
{meet}        if slow is fast: return True
{end}    return False`,
    javascript: `
{def}function hasCycle(head) {
{init}  let slow = head, fast = head;
{loop}  while (fast && fast.next) {
{move}    slow = slow.next;
{move}    fast = fast.next.next;
{meet}    if (slow === fast) return true;
{loop}  }
{end}  return false;
{def}}`,
    java: `
{def}boolean hasCycle(Node head) {
{init}    Node slow = head, fast = head;
{loop}    while (fast != null && fast.next != null) {
{move}        slow = slow.next;
{move}        fast = fast.next.next;
{meet}        if (slow == fast) return true;
{loop}    }
{end}    return false;
{def}}`,
    cpp: `
{def}bool hasCycle(Node* head) {
{init}    Node *slow = head, *fast = head;
{loop}    while (fast && fast->next) {
{move}        slow = slow->next;
{move}        fast = fast->next->next;
{meet}        if (slow == fast) return true;
{loop}    }
{end}    return false;
{def}}`,
  },
  trace: ({ values, cycleTo }) => {
    const r = new Recorder();
    const n = values.length;
    const nodes = values.map((v, i) => ({ id: `n${i}`, value: `${v}` }));
    const nxt = (i: number | null): number | null =>
      i === null ? null : i + 1 < n ? i + 1 : cycleTo;
    const view = (
      s: number | null,
      f: number | null,
      meet = false,
    ): ListVisual => ({
      kind: "list",
      lists: [
        {
          nodes,
          cycleTo: cycleTo ?? undefined,
          marks: meet && s !== null ? { [s]: "found" } : {},
          pointers: [
            { label: "slow", index: s, tone: "primary" },
            { label: "fast", index: f, tone: "accent" },
          ],
        },
      ],
    });
    let slow: number | null = 0;
    let fast: number | null = 0;
    r.push({
      title: "Two runners",
      kind: "idea",
      line: "init",
      text: `Both start at the head. ${cycleTo !== null ? `The last node points back to ${values[cycleTo]} (the ↺ box), making a loop.` : "This list ends in null."} A visited-set would need O(n) memory; two pointers need none.`,
      visual: view(0, 0),
    });
    let step = 0;
    while (fast !== null && nxt(fast) !== null) {
      step++;
      slow = nxt(slow);
      fast = nxt(nxt(fast));
      const meet = slow === fast;
      r.push({
        title: `Step ${step}`,
        kind: "step",
        line: meet ? "meet" : "move",
        text: meet
          ? `slow and fast are both at ${values[slow!]}. Fast could only catch up by going around a loop.`
          : `slow moves 1 to ${values[slow!]}; fast moves 2 to ${fast === null ? "null" : values[fast]}.`,
        visual: view(slow, fast, meet),
        vars: vars({
          slow: values[slow!],
          fast: fast === null ? "null" : values[fast],
        }),
        predict:
          step === 1
            ? ask(
                cycleTo !== null
                  ? "There is a loop. Can fast ever reach null?"
                  : "There is no loop. What happens to fast eventually?",
                cycleTo !== null ? "No, it circles forever" : "It reaches null",
                [
                  cycleTo !== null ? "Yes, at the end" : "It meets slow",
                  cycleTo !== null
                    ? "It stops at the head"
                    : "It goes back to head",
                ],
                cycleTo !== null
                  ? "With a loop there is no end, so fast keeps circling until it laps slow."
                  : "Fast hits the end of the list first and the loop stops.",
              )
            : undefined,
      });
      if (meet) {
        r.push({
          title: "Loop detected",
          kind: "result",
          line: "meet",
          text: `They met after ${step} steps. Inside a loop the gap shrinks by 1 every step, so they always meet within one lap.`,
          visual: view(slow, fast, true),
        });
        return r.frames;
      }
    }
    r.push({
      title: "No loop",
      kind: "result",
      line: "end",
      text: "fast reached the end (null), so the list must be a straight line.",
      visual: view(slow, fast),
    });
    return r.frames;
  },
  verify: ({ cycleTo }, frames) =>
    (cycleTo !== null) === (frames[frames.length - 1].title === "Loop detected")
      ? null
      : "wrong cycle answer",
  takeaways: [
    "fast moves 2, slow moves 1.",
    "They meet only if there's a loop.",
    "Same trick finds the middle node: when fast ends, slow is halfway.",
  ],
  practice: ["Plus One"],
};
export default lesson;
