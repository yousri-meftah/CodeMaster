import type { Lesson, ListVisual } from "../types";
import { ask, numberListInput, Recorder, vars } from "./helpers";

type N = { id: string; value: string };

const lesson: Lesson<number[]> = {
  slug: "linked-lists",
  chapter: "linked-lists",
  title: "Singly linked lists",
  tagline:
    "Nodes joined by next pointers: insert and delete by rewiring, not shifting.",
  minutes: 5,
  level: "Beginner",
  complexity: { time: "O(1) at a known node · O(n) to find it", space: "O(n)" },
  input: numberListInput(
    "Starting values",
    [12, 7, 25, 3],
    [
      { label: "4 nodes", value: [12, 7, 25, 3] },
      { label: "6 nodes", value: [5, 18, 2, 40, 9, 31] },
    ],
    { min: 3, max: 7 },
  ),
  code: {
    python: `
{node}class Node:
{node}    def __init__(self, val, nxt=None): self.val, self.next = val, nxt
{head}def push_front(head, val):
{head}    return Node(val, head)          # new node points at old head
{after}def insert_after(node, val):
{after}    node.next = Node(val, node.next)
{find}def delete(head, val):
{find}    prev, cur = None, head
{find}    while cur and cur.val != val: prev, cur = cur, cur.next
{unlink}    if prev: prev.next = cur.next     # skip over cur
{unlink}    else: head = cur.next
{unlink}    return head`,
    javascript: `
{node}class Node { constructor(val, next = null) { this.val = val; this.next = next; } }
{head}const pushFront = (head, val) => new Node(val, head);
{after}function insertAfter(node, val) { node.next = new Node(val, node.next); }
{find}function remove(head, val) {
{find}  let prev = null, cur = head;
{find}  while (cur && cur.val !== val) { prev = cur; cur = cur.next; }
{unlink}  if (prev) prev.next = cur.next; else head = cur.next;
{unlink}  return head;
{find}}`,
    java: `
{node}class Node { int val; Node next; Node(int v, Node n) { val = v; next = n; } }
{head}Node pushFront(Node head, int val) { return new Node(val, head); }
{after}void insertAfter(Node node, int val) { node.next = new Node(val, node.next); }
{find}Node remove(Node head, int val) {
{find}    Node prev = null, cur = head;
{find}    while (cur != null && cur.val != val) { prev = cur; cur = cur.next; }
{unlink}    if (prev != null) prev.next = cur.next; else head = cur.next;
{unlink}    return head;
{find}}`,
    cpp: `
{node}struct Node { int val; Node* next; };
{head}Node* pushFront(Node* head, int val) { return new Node{val, head}; }
{after}void insertAfter(Node* node, int val) { node->next = new Node{val, node->next}; }
{find}Node* remove(Node* head, int val) {
{find}    Node *prev = nullptr, *cur = head;
{find}    while (cur && cur->val != val) { prev = cur; cur = cur->next; }
{unlink}    if (prev) prev->next = cur->next; else head = cur->next;
{unlink}    return head;
{find}}`,
  },
  trace: (values) => {
    const r = new Recorder();
    let nodes: N[] = values.map((v, i) => ({ id: `n${i}`, value: `${v}` }));
    const view = (
      marks: Record<
        number,
        "active" | "found" | "compare" | "swap" | "dim"
      > = {},
      pointers: ListVisual["lists"][0]["pointers"] = [
        { label: "head", index: 0 },
      ],
    ): ListVisual => ({
      kind: "list",
      lists: [{ nodes: [...nodes], marks, pointers }],
    });
    r.push({
      title: "A chain of nodes",
      kind: "idea",
      line: "node",
      text: `Each node stores a value and a pointer to the next node. The list is known only through head; the last node points to null.`,
      visual: view(),
    });
    nodes = [{ id: "new1", value: "1" }, ...nodes];
    r.push({
      title: "Push 1 at the front",
      kind: "step",
      line: "head",
      text: "Create a node whose next is the old head, then make head point at it. Nothing else moves: O(1).",
      visual: view({ 0: "found" }),
      predict: ask(
        "How many existing nodes had to move to insert at the front?",
        "None",
        ["All of them", "One"],
        "Only one pointer changed. Compare that with an array, where every element shifts.",
      ),
    });
    const at = 1;
    nodes = [
      ...nodes.slice(0, at + 1),
      { id: "new2", value: "99" },
      ...nodes.slice(at + 1),
    ];
    r.push({
      title: `Insert 99 after ${nodes[at].value}`,
      kind: "step",
      line: "after",
      text: `The new node takes over ${nodes[at].value}'s old next pointer, then ${nodes[at].value}.next points to it. Two pointer writes.`,
      visual: view({ [at]: "active", [at + 1]: "found" }),
    });
    const target = nodes[nodes.length - 2];
    for (let i = 0; i < nodes.length - 1; i++) {
      const hit = nodes[i].value === target.value;
      r.push({
        title: hit ? `Found ${target.value}` : `Walk: ${nodes[i].value}`,
        kind: "step",
        line: "find",
        text: hit
          ? `cur is the node to delete; prev is the node just before it.`
          : `To delete ${target.value} we first have to find it: ${nodes[i].value} isn't it, move on.`,
        visual: view(
          {
            [i]: hit ? "swap" : "compare",
            ...(i > 0 ? { [i - 1]: "active" } : {}),
          },
          [
            { label: "head", index: 0 },
            ...(i > 0
              ? [{ label: "prev", index: i - 1, tone: "muted" as const }]
              : []),
            { label: "cur", index: i, tone: "accent" as const },
          ],
        ),
        vars: vars({ looking_for: target.value }),
      });
      if (hit) {
        nodes = nodes.filter((_, k) => k !== i);
        r.push({
          title: `Unlink ${target.value}`,
          kind: "step",
          line: "unlink",
          text: `prev.next = cur.next skips over the node. It is no longer reachable, so it's gone from the list.`,
          visual: view({ [i - 1]: "active", [i]: "found" }),
        });
        break;
      }
    }
    r.push({
      title: "Rewire, don't shift",
      kind: "result",
      line: "unlink",
      text: "Inserting or deleting at a known node is O(1); the cost is finding the node, which is O(n). That's the trade-off with arrays.",
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "A node = value + next pointer; the list is reached through head.",
    "Insert/delete is a couple of pointer writes once you are at the right node.",
    "Finding a position still needs a walk: O(n).",
  ],
  practice: ["Plus One"],
};
export default lesson;
