import type { Lesson, ListVisual } from "../types";
import { ask, numberListInput, Recorder, vars } from "./helpers";

const lesson: Lesson<number[]> = {
  slug: "reversing-a-list",
  chapter: "linked-lists",
  title: "Reversing a list",
  tagline:
    "Flip each next pointer while three pointers keep you from losing the rest.",
  minutes: 5,
  level: "Intermediate",
  complexity: { time: "O(n)", space: "O(1)" },
  input: numberListInput(
    "Values",
    [1, 2, 3, 4, 5],
    [
      { label: "5 nodes", value: [1, 2, 3, 4, 5] },
      { label: "3 nodes", value: [7, 14, 21] },
    ],
    { min: 2, max: 7 },
  ),
  code: {
    python: `
{def}def reverse(head):
{init}    prev, cur = None, head
{loop}    while cur:
{save}        nxt = cur.next       # remember the rest
{flip}        cur.next = prev      # flip the arrow
{step}        prev, cur = cur, nxt
{done}    return prev`,
    javascript: `
{def}function reverse(head) {
{init}  let prev = null, cur = head;
{loop}  while (cur) {
{save}    const nxt = cur.next;
{flip}    cur.next = prev;
{step}    prev = cur; cur = nxt;
{loop}  }
{done}  return prev;
{def}}`,
    java: `
{def}Node reverse(Node head) {
{init}    Node prev = null, cur = head;
{loop}    while (cur != null) {
{save}        Node nxt = cur.next;
{flip}        cur.next = prev;
{step}        prev = cur; cur = nxt;
{loop}    }
{done}    return prev;
{def}}`,
    cpp: `
{def}Node* reverse(Node* head) {
{init}    Node *prev = nullptr, *cur = head;
{loop}    while (cur) {
{save}        Node* nxt = cur->next;
{flip}        cur->next = prev;
{step}        prev = cur; cur = nxt;
{loop}    }
{done}    return prev;
{def}}`,
  },
  trace: (values) => {
    const r = new Recorder();
    const n = values.length;
    const nodes = values.map((v, i) => ({ id: `n${i}`, value: `${v}` }));
    const next: (number | null)[] = values.map((_, i) =>
      i + 1 < n ? i + 1 : null,
    );
    const view = (
      prev: number | null,
      cur: number | null,
      nxt?: number | null,
      marks: Record<number, "active" | "found" | "compare"> = {},
    ): ListVisual => ({
      kind: "list",
      lists: [
        {
          nodes,
          next: [...next],
          marks,
          pointers: [
            { label: "prev", index: prev, tone: "muted" },
            { label: "cur", index: cur, tone: "primary" },
            ...(nxt !== undefined
              ? [{ label: "nxt", index: nxt, tone: "accent" as const }]
              : []),
          ],
        },
      ],
    });
    let prev: number | null = null;
    let cur: number | null = 0;
    r.push({
      title: "Arrows point right",
      kind: "idea",
      line: "init",
      text: "Goal: make every arrow point left, so the last node becomes the head. prev starts at null, cur at the head.",
      visual: view(null, 0),
    });
    let k = 0;
    while (cur !== null) {
      const nxt: number | null = next[cur];
      r.push({
        title: "Save the rest",
        kind: "step",
        line: "save",
        text:
          nxt !== null
            ? `Before touching ${values[cur]}.next, save it in nxt (${values[nxt]}). Otherwise the rest of the list would be lost.`
            : `${values[cur]} is the last node; nxt is null.`,
        visual: view(prev, cur, nxt, { [cur]: "active" }),
      });
      next[cur] = prev;
      r.push({
        title: `Flip ${values[cur]}`,
        kind: "step",
        line: "flip",
        text: `${values[cur]}.next now points to ${prev === null ? "null" : values[prev]}.`,
        visual: view(prev, cur, nxt, { [cur]: "found" }),
        predict:
          k === 1
            ? ask(
                "After the flip, where do prev and cur move?",
                `prev → ${values[cur]}, cur → ${nxt === null ? "null" : values[nxt]}`,
                [
                  `prev → ${prev === null ? "null" : values[prev]}, cur → ${values[cur]}`,
                  `prev → ${nxt === null ? "null" : values[nxt]}, cur → ${values[cur]}`,
                ],
                "Both step one node forward along the original order: prev = cur, cur = nxt.",
              )
            : undefined,
      });
      prev = cur;
      cur = nxt;
      k++;
      r.push({
        title: "Step forward",
        kind: "step",
        line: "step",
        text:
          cur === null
            ? "cur fell off the end, so we are done."
            : `prev = ${values[prev]}, cur = ${values[cur]}.`,
        visual: view(prev, cur),
        vars: vars({
          prev: values[prev],
          cur: cur === null ? "null" : values[cur],
        }),
      });
    }
    r.push({
      title: `New head: ${values[n - 1]}`,
      kind: "result",
      line: "done",
      text: `Every arrow is flipped and prev holds the new head (${values[n - 1]}). One pass, three pointers, no extra list.`,
      visual: view(prev, null),
    });
    return r.frames;
  },
  takeaways: [
    "Save next, flip, step: in that order.",
    "prev ends up as the new head.",
    "O(n) time, O(1) extra space.",
  ],
  practice: ["Plus One"],
};
export default lesson;
