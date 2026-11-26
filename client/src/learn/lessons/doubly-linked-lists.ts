import type { Lesson, ListVisual } from "../types";
import { ask, numberListInput, Recorder, vars } from "./helpers";

const lesson: Lesson<number[]> = {
  slug: "doubly-linked-lists",
  chapter: "linked-lists",
  title: "Doubly linked lists",
  tagline:
    "Each node knows its neighbours on both sides, so you can remove it without searching.",
  minutes: 4,
  level: "Beginner",
  complexity: {
    time: "O(1) remove given the node",
    space: "O(n) + one extra pointer per node",
  },
  input: numberListInput(
    "Values",
    [10, 20, 30, 40, 50],
    [
      { label: "5 nodes", value: [10, 20, 30, 40, 50] },
      { label: "4 nodes", value: [3, 6, 9, 12] },
    ],
    { min: 3, max: 7 },
  ),
  code: {
    python: `
{node}class Node:
{node}    def __init__(self, val): self.val, self.prev, self.next = val, None, None
{remove}def remove(node):
{remove}    node.prev.next = node.next      # left neighbour skips it
{remove}    node.next.prev = node.prev      # right neighbour skips it
{back}node = tail
{back}while node: node = node.prev      # walk backwards`,
    javascript: `
{node}class Node { constructor(val) { this.val = val; this.prev = null; this.next = null; } }
{remove}function remove(node) {
{remove}  node.prev.next = node.next;
{remove}  node.next.prev = node.prev;
{remove}}
{back}for (let n = tail; n; n = n.prev) { /* backwards */ }`,
    java: `
{node}class Node { int val; Node prev, next; }
{remove}void remove(Node node) {
{remove}    node.prev.next = node.next;
{remove}    node.next.prev = node.prev;
{remove}}
{back}for (Node n = tail; n != null; n = n.prev) { /* backwards */ }`,
    cpp: `
{node}struct Node { int val; Node *prev, *next; };
{remove}void remove(Node* node) {
{remove}    node->prev->next = node->next;
{remove}    node->next->prev = node->prev;
{remove}}
{back}for (Node* n = tail; n; n = n->prev) { /* backwards */ }`,
  },
  trace: (values) => {
    const r = new Recorder();
    let nodes = values.map((v, i) => ({ id: `n${i}`, value: `${v}` }));
    const view = (
      marks: Record<number, "active" | "found" | "compare" | "swap"> = {},
      pointers?: ListVisual["lists"][0]["pointers"],
    ): ListVisual => ({
      kind: "list",
      lists: [
        {
          nodes: [...nodes],
          prev: true,
          marks,
          pointers: pointers ?? [
            { label: "head", index: 0 },
            { label: "tail", index: nodes.length - 1, tone: "muted" },
          ],
        },
      ],
    });
    r.push({
      title: "Links both ways",
      kind: "idea",
      line: "node",
      text: "Every node has next and prev. We also keep a tail pointer, so both ends are reachable in O(1).",
      visual: view(),
    });
    for (let i = nodes.length - 1; i >= 0; i--) {
      r.push({
        title: `Backwards: ${nodes[i].value}`,
        kind: "step",
        line: "back",
        text:
          i === nodes.length - 1
            ? "Start at tail and follow prev pointers, something a singly linked list cannot do."
            : `Follow prev to ${nodes[i].value}.`,
        visual: view({ [i]: "active" }, [{ label: "node", index: i }]),
      });
      if (i < nodes.length - 2) break;
    }
    const mid = Math.floor(nodes.length / 2);
    r.push({
      title: `Remove ${nodes[mid].value}`,
      kind: "step",
      line: "remove",
      text: `We hold a reference to ${nodes[mid].value}. Its prev (${nodes[mid - 1].value}) and next (${nodes[mid + 1].value}) are right there, no search needed.`,
      visual: view({
        [mid]: "swap",
        [mid - 1]: "compare",
        [mid + 1]: "compare",
      }),
      predict: ask(
        "How many pointers change to remove this node?",
        "2",
        ["1", "4"],
        "prev.next and next.prev: one on each side.",
      ),
      vars: vars({
        "node.prev": nodes[mid - 1].value,
        "node.next": nodes[mid + 1].value,
      }),
    });
    const removed = nodes[mid].value;
    nodes = nodes.filter((_, k) => k !== mid);
    r.push({
      title: "Neighbours joined",
      kind: "result",
      line: "remove",
      text: `${removed} is skipped from both directions. This O(1) removal is why caches (see LRU cache) use doubly linked lists.`,
      visual: view({ [mid - 1]: "found", [mid]: "found" }),
    });
    return r.frames;
  },
  takeaways: [
    "prev + next pointers allow walking both ways.",
    "Remove a known node in O(1): fix its two neighbours.",
    "Costs one extra pointer per node.",
  ],
  practice: ["Plus One"],
};
export default lesson;
