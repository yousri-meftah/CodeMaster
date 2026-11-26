import type { ArrayVisual, Lesson, ListVisual } from "../types";
import { ask, numberListInput, Recorder, vars } from "./helpers";

const BASE = 1000;
const lesson: Lesson<number[]> = {
  slug: "memory",
  chapter: "foundations",
  title: "Memory: arrays vs references",
  tagline: "Why a[i] is instant but walking a chain of references is not.",
  minutes: 4,
  level: "Beginner",
  complexity: { time: "O(1) index · O(i) chain", space: "O(n)" },
  input: numberListInput(
    "Values to store",
    [7, 3, 9, 4, 6],
    [
      { label: "5 values", value: [7, 3, 9, 4, 6] },
      { label: "8 values", value: [12, 5, 33, 8, 21, 14, 2, 40] },
    ],
    { min: 3, max: 8 },
  ),
  code: {
    python: `
{alloc}nums = [7, 3, 9, 4, 6]        # one contiguous block
{index}x = nums[3]                    # address = base + 3 * size
{node}class Node:
{node}    def __init__(self, val, nxt=None):
{node}        self.val, self.next = val, nxt
{walk}node = head
{walk}for _ in range(3): node = node.next   # follow 3 references`,
    javascript: `
{alloc}const nums = [7, 3, 9, 4, 6];  // one contiguous block
{index}const x = nums[3];             // address = base + 3 * size
{node}class Node {
{node}  constructor(val, next = null) { this.val = val; this.next = next; }
{node}}
{walk}let node = head;
{walk}for (let k = 0; k < 3; k++) node = node.next; // follow 3 references`,
    java: `
{alloc}int[] nums = {7, 3, 9, 4, 6};      // one contiguous block
{index}int x = nums[3];                   // address = base + 3 * 4 bytes
{node}class Node { int val; Node next; Node(int v) { val = v; } }
{walk}Node node = head;
{walk}for (int k = 0; k < 3; k++) node = node.next;`,
    cpp: `
{alloc}int nums[5] = {7, 3, 9, 4, 6};     // one contiguous block
{index}int x = nums[3];                   // *(nums + 3)
{node}struct Node { int val; Node* next; };
{walk}Node* node = head;
{walk}for (int k = 0; k < 3; k++) node = node->next;`,
  },
  trace: (values) => {
    const r = new Recorder();
    const items = values.map((value, id) => ({ id, value }));
    const target = Math.min(3, values.length - 1);
    const arr = (
      marks: ArrayVisual["marks"] = {},
      pointers: ArrayVisual["pointers"] = [],
    ): ArrayVisual => ({
      kind: "array",
      mode: "cells",
      items,
      marks,
      pointers,
    });
    // scattered addresses for the linked version
    const scattered = values.map((_, i) => BASE + 400 + ((i * 7919) % 97) * 8);
    const list = (
      marks: Record<number, "active" | "found" | "compare">,
      at: number | null,
    ): ListVisual => ({
      kind: "list",
      lists: [
        {
          label: "linked nodes (scattered in memory)",
          nodes: values.map((v, i) => ({ id: `n${i}`, value: `${v}` })),
          marks,
          pointers: [{ label: "node", index: at }],
        },
      ],
    });

    r.push({
      title: "An array is one block",
      kind: "idea",
      line: "alloc",
      text: `The ${values.length} numbers sit side by side in memory, starting at address ${BASE}. Each int takes 4 bytes, so element i lives at ${BASE} + 4 × i.`,
      visual: arr(),
      vars: vars({ base: BASE, "size of int": "4 bytes" }),
    });
    r.push({
      title: `Read nums[${target}]`,
      kind: "step",
      line: "index",
      text: `The computer does one multiplication and one addition: ${BASE} + 4 × ${target} = ${BASE + 4 * target}. It jumps straight there. No other element is touched.`,
      visual: arr({ [target]: "found" }, [
        { label: `@${BASE + 4 * target}`, index: target },
      ]),
      vars: vars({
        i: target,
        address: BASE + 4 * target,
        value: values[target],
      }),
      predict: ask(
        `How many elements must be read to fetch nums[${target}]?`,
        "Just 1",
        [`${target + 1}`, "All of them"],
        "The address is computed directly, so indexing is O(1) no matter how big the array is.",
      ),
    });
    r.push({
      title: "References point elsewhere",
      kind: "idea",
      line: "node",
      text: "A linked node holds a value and the address of the next node. The nodes can be anywhere in memory, so there is no formula to jump to the 4th one.",
      visual: list({}, 0),
      vars: vars({ "node 0 at": scattered[0], "node 1 at": scattered[1] }),
    });
    for (let k = 0; k <= target; k++) {
      r.push({
        title: k === 0 ? "Start at the head" : `Follow next (${k})`,
        kind: "step",
        line: "walk",
        text:
          k === 0
            ? `To reach the value at position ${target} we must start at the head (address ${scattered[0]}).`
            : `Read node.next and jump to address ${scattered[k]}. That is ${k} hop${k > 1 ? "s" : ""} so far.`,
        visual: list(
          (() => {
            const m: Record<number, "active" | "found" | "compare"> = {};
            for (let j = 0; j < k; j++) m[j] = "compare";
            m[k] = k === target ? "found" : "active";
            return m;
          })(),
          k,
        ),
        vars: vars({ position: k, address: scattered[k], value: values[k] }),
      });
    }
    r.push({
      title: "Index vs chain",
      kind: "result",
      line: "walk",
      text: `Array: 1 step to reach position ${target}. Linked list: ${target + 1} steps. Arrays win at random access; linked lists win when you insert or remove in the middle, which the next chapters show.`,
      visual: arr({ [target]: "found" }),
      note: "Contiguous memory is also cache-friendly, which makes arrays fast in practice too.",
    });
    return r.frames;
  },
  takeaways: [
    "Array elements are contiguous, so a[i] is one address computation: O(1).",
    "References (pointers) let nodes live anywhere, but reaching node i takes i hops.",
    "Choose the layout by the operation you do most.",
  ],
  practice: ["Plus One", "Max Consecutive Ones"],
};
export default lesson;
