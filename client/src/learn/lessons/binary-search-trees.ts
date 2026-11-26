import type { Lesson } from "../types";
import { ask, presetInput, Recorder, vars } from "./helpers";
import { type BNode, buildBST, treeVisual } from "./tree-utils";

type In = { values: number[]; find: number; insert: number };

const lesson: Lesson<In> = {
  slug: "binary-search-trees",
  chapter: "trees",
  title: "Binary search trees",
  tagline:
    "Smaller to the left, larger to the right: every step halves the search.",
  minutes: 6,
  level: "Beginner",
  complexity: {
    time: "O(h) search / insert",
    space: "O(1) iterative",
    note: "h ≈ log n when balanced, n when it degenerates.",
  },
  input: presetInput(
    "Scenario",
    "A tree, a value to find and a value to insert.",
    [
      {
        label: "Find 6, insert 13",
        value: { values: [8, 3, 10, 1, 6, 14, 4, 7], find: 6, insert: 13 },
      },
      {
        label: "Find 5 (missing), insert 5",
        value: { values: [8, 3, 10, 1, 6, 14, 4, 7], find: 5, insert: 5 },
      },
      {
        label: "Find 40, insert 25",
        value: { values: [30, 15, 45, 10, 20, 40, 50], find: 40, insert: 25 },
      },
    ],
  ),
  code: {
    python: `
{def}def search(node, x):
{loop}    while node:
{hit}        if x == node.val: return node
{go}        node = node.left if x < node.val else node.right
{miss}    return None
{ins}def insert(root, x):
{walk}    parent, node = None, root
{walk}    while node:
{walk}        parent, node = node, (node.left if x < node.val else node.right)
{attach}    if x < parent.val: parent.left = Node(x)
{attach}    else: parent.right = Node(x)`,
    javascript: `
{def}function search(node, x) {
{loop}  while (node) {
{hit}    if (x === node.val) return node;
{go}    node = x < node.val ? node.left : node.right;
{loop}  }
{miss}  return null;
{def}}
{ins}function insert(root, x) {
{walk}  let parent = null, node = root;
{walk}  while (node) { parent = node; node = x < node.val ? node.left : node.right; }
{attach}  if (x < parent.val) parent.left = new Node(x); else parent.right = new Node(x);
{ins}}`,
    java: `
{def}Node search(Node node, int x) {
{loop}    while (node != null) {
{hit}        if (x == node.val) return node;
{go}        node = x < node.val ? node.left : node.right;
{loop}    }
{miss}    return null;
{def}}
{ins}void insert(Node root, int x) {
{walk}    Node parent = null, node = root;
{walk}    while (node != null) { parent = node; node = x < node.val ? node.left : node.right; }
{attach}    if (x < parent.val) parent.left = new Node(x); else parent.right = new Node(x);
{ins}}`,
    cpp: `
{def}Node* search(Node* node, int x) {
{loop}    while (node) {
{hit}        if (x == node->val) return node;
{go}        node = x < node->val ? node->left : node->right;
{loop}    }
{miss}    return nullptr;
{def}}
{ins}void insert(Node* root, int x) {
{walk}    Node *parent = nullptr, *node = root;
{walk}    while (node) { parent = node; node = x < node->val ? node->left : node->right; }
{attach}    if (x < parent->val) parent->left = new Node{x}; else parent->right = new Node{x};
{ins}}`,
  },
  trace: ({ values, find, insert }) => {
    const r = new Recorder();
    const root = buildBST(values)!;
    r.push({
      title: "The BST rule",
      kind: "idea",
      line: "def",
      text: "For every node: everything in its left subtree is smaller, everything in its right subtree is larger. So one comparison tells you which half to ignore.",
      visual: treeVisual(root),
    });
    const path: string[] = [];
    let cur: BNode | null = root;
    let k = 0;
    while (cur) {
      const c: BNode = cur;
      const marks = {
        ...Object.fromEntries(path.map((p) => [p, "dim" as const])),
        [c.id]: "compare" as const,
      };
      if (find === c.val) {
        r.push({
          title: `Found ${find}`,
          kind: "step",
          line: "hit",
          text: `${find} == ${c.val}. Found after ${path.length + 1} comparison${path.length ? "s" : ""}.`,
          visual: treeVisual(root, { marks: { ...marks, [c.id]: "found" } }),
        });
        break;
      }
      const left = find < c.val;
      const next = left ? c.left : c.right;
      r.push({
        title: `${find} vs ${c.val}`,
        kind: "step",
        line: "go",
        text: `${find} ${left ? "<" : ">"} ${c.val}, so go ${left ? "left" : "right"}${next ? "" : ", but there is no child there"}.`,
        visual: treeVisual(root, { marks }),
        vars: vars({ x: find, node: c.val }),
        predict:
          k === 0
            ? r.maybeAsk(1, () =>
                ask(
                  `Looking for ${find}. At ${c.val}, which way?`,
                  left ? "Left" : "Right",
                  [left ? "Right" : "Left"],
                  `${find} is ${left ? "smaller" : "larger"} than ${c.val}, and the BST rule puts ${left ? "smaller" : "larger"} values on the ${left ? "left" : "right"}.`,
                  k,
                ),
              )
            : undefined,
      });
      path.push(c.id);
      cur = next;
      k++;
    }
    if (!cur)
      r.push({
        title: `${find} is not here`,
        kind: "step",
        line: "miss",
        text: `We fell off the tree after ${path.length} comparisons. If ${find} existed, it would have been exactly on this path.`,
        visual: treeVisual(root, {
          marks: Object.fromEntries(path.map((p) => [p, "compare" as const])),
        }),
      });
    // insert
    let parent: BNode | null = null;
    let node: BNode | null = root;
    const ipath: string[] = [];
    while (node) {
      parent = node;
      ipath.push(node.id);
      node = insert < node.val ? node.left : node.right;
    }
    const p = parent!;
    r.push({
      title: `Insert ${insert}: walk down`,
      kind: "step",
      line: "walk",
      text: `Insert follows the same path as search: ${ipath.map((id) => values[+id.slice(1)]).join(" → ")}. It ends at an empty child of ${p.val}.`,
      visual: treeVisual(root, {
        marks: Object.fromEntries(ipath.map((id) => [id, "compare" as const])),
      }),
    });
    const nn: BNode = { id: "new", val: insert, left: null, right: null };
    if (insert < p.val) p.left = nn;
    else p.right = nn;
    r.push({
      title: `Attach ${insert}`,
      kind: "result",
      line: "attach",
      text: `${insert} ${insert < p.val ? "<" : "≥"} ${p.val}, so it becomes ${p.val}'s ${insert < p.val ? "left" : "right"} child. Nothing else moves, and the BST rule still holds everywhere.`,
      visual: treeVisual(root, { marks: { new: "found" } }),
    });
    return r.frames;
  },
  takeaways: [
    "Left subtree < node < right subtree.",
    "Search and insert follow one root-to-leaf path: O(h).",
    "Inserting sorted data makes a chain, which is why balancing matters.",
  ],
  practice: ["Search in a Binary Search Tree", "Validate Binary Search Tree"],
};
export default lesson;
