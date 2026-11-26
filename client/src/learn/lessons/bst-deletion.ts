import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { type BNode, buildBST, treeVisual } from "./tree-utils";

type In = { values: number[]; remove: number };
const BASE = [50, 30, 70, 20, 40, 60, 80, 35, 45, 65];

const lesson: Lesson<In> = {
  slug: "bst-deletion",
  chapter: "trees",
  title: "Deleting from a BST",
  tagline: "Three cases: a leaf, one child, or two children and a successor.",
  minutes: 6,
  level: "Intermediate",
  complexity: { time: "O(h)", space: "O(h) recursive" },
  input: presetInput("Delete", "Which node to remove.", [
    { label: "Two children (30)", value: { values: BASE, remove: 30 } },
    { label: "Leaf (20)", value: { values: BASE, remove: 20 } },
    { label: "One child (60)", value: { values: BASE, remove: 60 } },
    { label: "The root (50)", value: { values: BASE, remove: 50 } },
  ]),
  code: {
    python: `
{def}def delete(node, x):
{find}    if node is None: return None
{find}    if x < node.val: node.left = delete(node.left, x)
{find}    elif x > node.val: node.right = delete(node.right, x)
{case}    else:
{leaf}        if not node.left: return node.right     # leaf or right child only
{one}        if not node.right: return node.left     # left child only
{succ}        s = node.right
{succ}        while s.left: s = s.left                # smallest on the right
{copy}        node.val = s.val
{fix}        node.right = delete(node.right, s.val)
{def}    return node`,
    javascript: `
{def}function del(node, x) {
{find}  if (!node) return null;
{find}  if (x < node.val) node.left = del(node.left, x);
{find}  else if (x > node.val) node.right = del(node.right, x);
{case}  else {
{leaf}    if (!node.left) return node.right;
{one}    if (!node.right) return node.left;
{succ}    let s = node.right;
{succ}    while (s.left) s = s.left;
{copy}    node.val = s.val;
{fix}    node.right = del(node.right, s.val);
{case}  }
{def}  return node;
{def}}`,
    java: `
{def}Node delete(Node node, int x) {
{find}    if (node == null) return null;
{find}    if (x < node.val) node.left = delete(node.left, x);
{find}    else if (x > node.val) node.right = delete(node.right, x);
{case}    else {
{leaf}        if (node.left == null) return node.right;
{one}        if (node.right == null) return node.left;
{succ}        Node s = node.right;
{succ}        while (s.left != null) s = s.left;
{copy}        node.val = s.val;
{fix}        node.right = delete(node.right, s.val);
{case}    }
{def}    return node;
{def}}`,
    cpp: `
{def}Node* del(Node* node, int x) {
{find}    if (!node) return nullptr;
{find}    if (x < node->val) node->left = del(node->left, x);
{find}    else if (x > node->val) node->right = del(node->right, x);
{case}    else {
{leaf}        if (!node->left) return node->right;
{one}        if (!node->right) return node->left;
{succ}        Node* s = node->right;
{succ}        while (s->left) s = s->left;
{copy}        node->val = s->val;
{fix}        node->right = del(node->right, s->val);
{case}    }
{def}    return node;
{def}}`,
  },
  trace: ({ values, remove }) => {
    const r = new Recorder();
    const root = buildBST(values)!;
    let parent: BNode | null = null;
    let t: BNode = root;
    const path: string[] = [];
    while (t.val !== remove) {
      path.push(t.id);
      parent = t;
      t = (remove < t.val ? t.left : t.right)!;
    }
    const kids = (t.left ? 1 : 0) + (t.right ? 1 : 0);
    r.push({
      title: `Delete ${remove}`,
      kind: "idea",
      line: "def",
      text: "Removing a node must keep the BST rule true. First find it, then handle one of three cases depending on how many children it has.",
      visual: treeVisual(root, { marks: { [t.id]: "compare" } }),
    });
    r.push({
      title: `Found ${remove}`,
      kind: "step",
      line: "find",
      text: path.length
        ? `Walk ${path.map((id) => values[+id.slice(1)]).join(" → ")} → ${remove}.`
        : `${remove} is the root.`,
      visual: treeVisual(root, {
        marks: {
          ...Object.fromEntries(path.map((p) => [p, "dim" as const])),
          [t.id]: "active",
        },
      }),
      predict: r.maybeAsk(1, () =>
        ask(
          `How many children does ${remove} have, and which case is this?`,
          kids === 0
            ? "0: just remove it"
            : kids === 1
              ? "1: let the child take its place"
              : "2: replace it with its successor",
          [
            "0: just remove it",
            "1: let the child take its place",
            "2: replace it with its successor",
          ].filter((o) => !o.startsWith(`${kids}`)),
          "Count the children; each count has its own fix.",
          remove,
        ),
      ),
    });
    const replace = (with_: BNode | null) => {
      if (!parent) return with_;
      if (parent.left === t) parent.left = with_;
      else parent.right = with_;
      return root;
    };
    let newRoot: BNode | null = root;
    if (kids === 0) {
      newRoot = replace(null);
      r.push({
        title: "Case 1: a leaf",
        kind: "step",
        line: "leaf",
        text: `${remove} has no children, so simply unhook it from ${parent ? parent.val : "nothing"}.`,
        visual: treeVisual(newRoot),
      });
    } else if (kids === 1) {
      const child = (t.left ?? t.right)!;
      r.push({
        title: "Case 2: one child",
        kind: "step",
        line: t.left ? "one" : "leaf",
        text: `${remove} has a single child, ${child.val}. Everything under ${child.val} is on the same side of ${parent ? parent.val : "the root"} as ${remove} was, so ${child.val} can take its place.`,
        visual: treeVisual(root, {
          marks: { [t.id]: "swap", [child.id]: "active" },
        }),
      });
      newRoot = replace(child);
      r.push({
        title: `${child.val} moves up`,
        kind: "step",
        line: t.left ? "one" : "leaf",
        text: `The whole subtree under ${child.val} shifts up one level.`,
        visual: treeVisual(newRoot, { marks: { [child.id]: "found" } }),
      });
    } else {
      let s = t.right!;
      const sp: string[] = [s.id];
      while (s.left) {
        s = s.left;
        sp.push(s.id);
      }
      r.push({
        title: "Case 3: two children",
        kind: "step",
        line: "succ",
        text: `We need a value that is bigger than everything on the left and smaller than everything else on the right. That is the in-order successor: go right once, then left as far as possible.`,
        visual: treeVisual(root, {
          marks: {
            [t.id]: "swap",
            ...Object.fromEntries(sp.map((id) => [id, "compare" as const])),
          },
        }),
      });
      r.push({
        title: `Successor is ${s.val}`,
        kind: "step",
        line: "copy",
        text: `Copy ${s.val} into ${remove}'s spot. Now there are two ${s.val}s for a moment.`,
        visual: treeVisual(root, {
          marks: { [t.id]: "found", [s.id]: "swap" },
          sub: { [t.id]: `was ${remove}` },
        }),
      });
      const sv = s.val;
      t.val = sv;
      // remove successor (has no left child)
      let sparent: BNode = t;
      let x = t.right!;
      while (x.left) {
        sparent = x;
        x = x.left;
      }
      if (sparent === t) sparent.right = x.right;
      else sparent.left = x.right;
      r.push({
        title: `Remove the old ${sv}`,
        kind: "step",
        line: "fix",
        text: `The successor never has a left child, so deleting it from the right subtree is case 1 or 2.${x.right ? ` Its right child ${x.right.val} moves up.` : ""}`,
        visual: treeVisual(root, { marks: { [t.id]: "found" } }),
      });
      newRoot = root;
    }
    const sorted = (function walk(n: BNode | null, out: number[]): number[] {
      if (n) {
        walk(n.left, out);
        out.push(n.val);
        walk(n.right, out);
      }
      return out;
    })(newRoot, []);
    r.push({
      title: `${remove} is gone`,
      kind: "result",
      line: "def",
      text: `Inorder is still sorted: ${sorted.join(", ")}. The BST rule holds and only one path was touched: O(h).`,
      visual: treeVisual(newRoot),
    });
    return r.frames;
  },
  verify: ({ values, remove }, frames) =>
    frames[frames.length - 1].text.includes(
      values
        .filter((v) => v !== remove)
        .sort((a, b) => a - b)
        .join(", "),
    )
      ? null
      : "not sorted after delete",
  takeaways: [
    "Leaf: just remove it.",
    "One child: the child takes its place.",
    "Two children: copy the in-order successor, then delete that successor.",
  ],
  practice: ["Delete Node in a BST"],
};
export default lesson;
