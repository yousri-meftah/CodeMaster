import type { Lesson } from "../types";
import { ask, presetInput, Recorder, vars } from "./helpers";
import {
  type BNode,
  fromLevelOrder,
  height,
  inorder,
  treeVisual,
} from "./tree-utils";

const lesson: Lesson<(number | null)[]> = {
  slug: "binary-trees",
  chapter: "trees",
  title: "Binary trees",
  tagline: "Each node has up to two children. Recursion falls out naturally.",
  minutes: 5,
  level: "Beginner",
  complexity: {
    time: "O(n) to visit all",
    space: "O(h) recursion",
    note: "h is the height: log n if balanced, n if it is a chain.",
  },
  input: presetInput("Tree", "Pick a tree shape.", [
    { label: "Bushy", value: [8, 4, 12, 2, 6, 10, 14, 1] },
    { label: "Lopsided", value: [5, 3, 9, 1, null, null, null, 0] },
    { label: "Small", value: [1, 2, 3] },
  ]),
  code: {
    python: `
{node}class Node:
{node}    def __init__(self, val, left=None, right=None):
{node}        self.val, self.left, self.right = val, left, right
{def}def height(node):
{base}    if node is None: return 0          # empty tree
{rec}    left, right = height(node.left), height(node.right)
{ret}    return 1 + max(left, right)`,
    javascript: `
{node}class Node {
{node}  constructor(val, left = null, right = null) { Object.assign(this, { val, left, right }); }
{node}}
{def}function height(node) {
{base}  if (node === null) return 0;
{rec}  const left = height(node.left), right = height(node.right);
{ret}  return 1 + Math.max(left, right);
{def}}`,
    java: `
{node}class Node { int val; Node left, right; Node(int v) { val = v; } }
{def}int height(Node node) {
{base}    if (node == null) return 0;
{rec}    int left = height(node.left), right = height(node.right);
{ret}    return 1 + Math.max(left, right);
{def}}`,
    cpp: `
{node}struct Node { int val; Node *left = nullptr, *right = nullptr; };
{def}int height(Node* node) {
{base}    if (!node) return 0;
{rec}    int left = height(node->left), right = height(node->right);
{ret}    return 1 + std::max(left, right);
{def}}`,
  },
  trace: (values) => {
    const r = new Recorder();
    const root = fromLevelOrder(values)!;
    const all = inorder(root);
    const leaves = all.filter((n) => !n.left && !n.right);
    const H = height(root);
    const sub: Record<string, string> = {};
    r.push({
      title: "Root, children, leaves",
      kind: "idea",
      line: "node",
      text: `${root.val} is the root: the only node with no parent. ${leaves.map((l) => l.val).join(", ")} ${leaves.length === 1 ? "is a leaf" : "are leaves"}: no children. Every other node has a left and/or right child.`,
      visual: treeVisual(root, {
        marks: {
          [root.id]: "active",
          ...Object.fromEntries(leaves.map((l) => [l.id, "sorted" as const])),
        },
      }),
    });
    r.push({
      title: "Height, recursively",
      kind: "idea",
      line: "def",
      text: "The height of a tree is 1 + the taller of its two subtrees. An empty subtree has height 0. We let recursion answer the leaves first and pass results up.",
      visual: treeVisual(root),
    });
    const done: string[] = [];
    const visit = (n: BNode | null): number => {
      if (!n) return 0;
      const l = visit(n.left);
      const rr = visit(n.right);
      const h = 1 + Math.max(l, rr);
      sub[n.id] = `h=${h}`;
      const isRoot = n === root;
      r.push({
        title: `height(${n.val}) = ${h}`,
        kind: isRoot ? "result" : "step",
        line: isRoot ? "ret" : n.left || n.right ? "ret" : "base",
        text:
          n.left || n.right
            ? `Left subtree says ${l}, right says ${rr}. 1 + max(${l}, ${rr}) = ${h}.${isRoot ? ` The whole tree has height ${H}.` : ""}`
            : `${n.val} is a leaf: both children are empty (0), so its height is 1 + 0 = 1.`,
        visual: treeVisual(root, {
          marks: {
            ...Object.fromEntries(done.map((d) => [d, "sorted" as const])),
            [n.id]: "found",
          },
          sub: { ...sub },
        }),
        vars: vars({ node: n.val, left: l, right: rr, height: h }),
        predict: isRoot
          ? undefined
          : n.left && n.right
            ? r.maybeAsk(1, () =>
                ask(
                  `Left subtree of ${n.val} has height ${l}, right has ${rr}. What is height(${n.val})?`,
                  `${h}`,
                  [`${l + rr}`, `${Math.max(l, rr)}`, `${h + 1}`],
                  `Add one for ${n.val} itself to the taller side: 1 + max(${l}, ${rr}) = ${h}.`,
                  n.val,
                ),
              )
            : undefined,
      });
      done.push(n.id);
      return h;
    };
    visit(root);
    const frames = r.frames;
    if (!frames.some((f) => f.predict)) {
      const last = frames[frames.length - 1];
      last.kind = "step";
      frames.push({ ...last, kind: "result", predict: undefined });
      frames[frames.length - 2] = {
        ...last,
        title: "Height of the whole tree",
        text: "Both subtrees of the root are known.",
        predict: ask(
          "What is the height of the whole tree?",
          `${H}`,
          [`${H - 1}`, `${H + 1}`, `${all.length}`],
          `1 + the taller subtree of the root = ${H}.`,
        ),
        visual: treeVisual(root, { sub: { ...sub, [root.id]: "?" } }),
      };
    }
    return frames;
  },
  verify: (values, frames) =>
    frames[frames.length - 1].title.endsWith(
      `= ${height(fromLevelOrder(values))}`,
    )
      ? null
      : "wrong height",
  takeaways: [
    "Every node has at most two children.",
    "Height = 1 + max(left height, right height).",
    "Most tree code is 'solve the children, then combine'.",
  ],
  practice: ["Maximum Depth of Binary Tree", "Same Tree"],
};
export default lesson;
