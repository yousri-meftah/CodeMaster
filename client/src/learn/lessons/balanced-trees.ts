import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { type BNode, height, inorder, treeVisual } from "./tree-utils";

const bf = (n: BNode | null) => (n ? height(n.left) - height(n.right) : 0);

const lesson: Lesson<number[]> = {
  slug: "balanced-trees",
  chapter: "trees",
  title: "Balanced trees (AVL)",
  tagline: "Rotate after inserts so the tree never turns into a long chain.",
  minutes: 8,
  level: "Advanced",
  complexity: {
    time: "O(log n) insert / search",
    space: "O(n)",
    note: "Height stays below about 1.44 log n.",
  },
  input: presetInput("Insert order", "Values inserted one by one.", [
    { label: "Sorted 1 to 7", value: [1, 2, 3, 4, 5, 6, 7] },
    { label: "Left-left (30, 20, 10)", value: [30, 20, 10] },
    { label: "Left-right (30, 10, 20)", value: [30, 10, 20] },
  ]),
  code: {
    python: `
{bf}def balance(n): return height(n.left) - height(n.right)
{rotr}def rotate_right(y):
{rotr}    x = y.left; y.left = x.right; x.right = y; return x
{rotl}def rotate_left(x):
{rotl}    y = x.right; x.right = y.left; y.left = x; return y
{ins}def insert(n, v):
{ins}    if not n: return Node(v)
{ins}    if v < n.val: n.left = insert(n.left, v)
{ins}    else: n.right = insert(n.right, v)
{check}    b = balance(n)
{ll}    if b > 1 and v < n.left.val: return rotate_right(n)
{rr}    if b < -1 and v > n.right.val: return rotate_left(n)
{lr}    if b > 1: n.left = rotate_left(n.left); return rotate_right(n)
{rl}    if b < -1: n.right = rotate_right(n.right); return rotate_left(n)
{ok}    return n`,
    javascript: `
{bf}const balance = (n) => height(n.left) - height(n.right);
{rotr}function rotateRight(y) { const x = y.left; y.left = x.right; x.right = y; return x; }
{rotl}function rotateLeft(x) { const y = x.right; x.right = y.left; y.left = x; return y; }
{ins}function insert(n, v) {
{ins}  if (!n) return new Node(v);
{ins}  if (v < n.val) n.left = insert(n.left, v); else n.right = insert(n.right, v);
{check}  const b = balance(n);
{ll}  if (b > 1 && v < n.left.val) return rotateRight(n);
{rr}  if (b < -1 && v > n.right.val) return rotateLeft(n);
{lr}  if (b > 1) { n.left = rotateLeft(n.left); return rotateRight(n); }
{rl}  if (b < -1) { n.right = rotateRight(n.right); return rotateLeft(n); }
{ok}  return n;
{ins}}`,
    java: `
{bf}int balance(Node n) { return height(n.left) - height(n.right); }
{rotr}Node rotateRight(Node y) { Node x = y.left; y.left = x.right; x.right = y; return x; }
{rotl}Node rotateLeft(Node x) { Node y = x.right; x.right = y.left; y.left = x; return y; }
{ins}Node insert(Node n, int v) {
{ins}    if (n == null) return new Node(v);
{ins}    if (v < n.val) n.left = insert(n.left, v); else n.right = insert(n.right, v);
{check}    int b = balance(n);
{ll}    if (b > 1 && v < n.left.val) return rotateRight(n);
{rr}    if (b < -1 && v > n.right.val) return rotateLeft(n);
{lr}    if (b > 1) { n.left = rotateLeft(n.left); return rotateRight(n); }
{rl}    if (b < -1) { n.right = rotateRight(n.right); return rotateLeft(n); }
{ok}    return n;
{ins}}`,
    cpp: `
{bf}int balance(Node* n) { return height(n->left) - height(n->right); }
{rotr}Node* rotateRight(Node* y) { Node* x = y->left; y->left = x->right; x->right = y; return x; }
{rotl}Node* rotateLeft(Node* x) { Node* y = x->right; x->right = y->left; y->left = x; return y; }
{ins}Node* insert(Node* n, int v) {
{ins}    if (!n) return new Node{v};
{ins}    if (v < n->val) n->left = insert(n->left, v); else n->right = insert(n->right, v);
{check}    int b = balance(n);
{ll}    if (b > 1 && v < n->left->val) return rotateRight(n);
{rr}    if (b < -1 && v > n->right->val) return rotateLeft(n);
{lr}    if (b > 1) { n->left = rotateLeft(n->left); return rotateRight(n); }
{rl}    if (b < -1) { n->right = rotateRight(n->right); return rotateLeft(n); }
{ok}    return n;
{ins}}`,
  },
  trace: (values) => {
    const r = new Recorder();
    let root: BNode | null = null;
    const subs = () =>
      Object.fromEntries(
        inorder(root).map((n) => [n.id, `${bf(n) > 0 ? "+" : ""}${bf(n)}`]),
      );
    const view = (
      marks: Record<string, "active" | "found" | "swap" | "compare"> = {},
    ) => treeVisual(root, { marks, sub: subs() });
    r.push({
      title: "Balance factor",
      kind: "idea",
      line: "bf",
      text: "Under each node is its balance factor: left height minus right height. AVL trees keep every factor at -1, 0 or +1. When an insert pushes one to ±2, a rotation fixes it.",
      visual: treeVisual(null),
    });
    const rotR = (y: BNode) => {
      const x = y.left!;
      y.left = x.right;
      x.right = y;
      return x;
    };
    const rotL = (x: BNode) => {
      const y = x.right!;
      x.right = y.left;
      y.left = x;
      return y;
    };
    const setChild = (parent: BNode | null, old: BNode, nw: BNode) => {
      if (!parent) root = nw;
      else if (parent.left === old) parent.left = nw;
      else parent.right = nw;
    };
    values.forEach((v, k) => {
      const nn: BNode = { id: `v${v}`, val: v, left: null, right: null };
      const path: BNode[] = [];
      if (!root) root = nn;
      else {
        let cur: BNode = root;
        for (;;) {
          path.push(cur);
          if (v < cur.val) {
            if (!cur.left) {
              cur.left = nn;
              break;
            }
            cur = cur.left;
          } else {
            if (!cur.right) {
              cur.right = nn;
              break;
            }
            cur = cur.right;
          }
        }
      }
      const bad = [...path].reverse().find((p) => Math.abs(bf(p)) > 1);
      r.push({
        title: `Insert ${v}`,
        kind: "step",
        line: "ins",
        text: bad
          ? `${v} goes in like a normal BST insert. Walking back up, ${bad.val} now has balance ${bf(bad) > 0 ? "+" : ""}${bf(bad)}.`
          : `${v} goes in like a normal BST insert. Every balance factor is still within -1..+1.`,
        visual: view({
          [nn.id]: "found",
          ...(bad ? { [bad.id]: "swap" as const } : {}),
        }),
        predict: bad
          ? r.maybeAsk(1, () =>
              ask(
                `${bad.val} has balance ${bf(bad) > 0 ? "+" : ""}${bf(bad)}. Is the tree still a valid AVL tree?`,
                "No, it needs a rotation",
                ["Yes, ±2 is allowed"],
                "AVL allows only -1, 0 and +1. Anything beyond means one side is two levels taller, so we rotate.",
                k,
              ),
            )
          : undefined,
      });
      if (!bad) return;
      const parent = path[path.indexOf(bad) - 1] ?? null;
      const b = bf(bad);
      if (b > 1) {
        if (v < bad.left!.val) {
          const nr = rotR(bad);
          setChild(parent, bad, nr);
          r.push({
            title: `Rotate right at ${bad.val}`,
            kind: "step",
            line: "ll",
            text: `Left-left shape. Rotate right: ${nr.val} moves up, ${bad.val} becomes its right child.`,
            visual: view({ [nr.id]: "active", [bad.id]: "found" }),
          });
        } else {
          const mid = bad.left!;
          bad.left = rotL(mid);
          r.push({
            title: `Rotate left at ${mid.val}`,
            kind: "step",
            line: "lr",
            text: `Left-right zig-zag. First rotate left at ${mid.val} to turn it into a straight left-left line.`,
            visual: view({ [bad.left.id]: "active", [mid.id]: "compare" }),
          });
          const nr = rotR(bad);
          setChild(parent, bad, nr);
          r.push({
            title: `Rotate right at ${bad.val}`,
            kind: "step",
            line: "lr",
            text: `Now rotate right at ${bad.val}. ${nr.val} ends up on top with ${nr.left!.val} and ${nr.right!.val} as children.`,
            visual: view({ [nr.id]: "active" }),
          });
        }
      } else {
        if (v > bad.right!.val) {
          const nr = rotL(bad);
          setChild(parent, bad, nr);
          r.push({
            title: `Rotate left at ${bad.val}`,
            kind: "step",
            line: "rr",
            text: `Right-right shape. Rotate left: ${nr.val} moves up, ${bad.val} becomes its left child.`,
            visual: view({ [nr.id]: "active", [bad.id]: "found" }),
          });
        } else {
          const mid = bad.right!;
          bad.right = rotR(mid);
          r.push({
            title: `Rotate right at ${mid.val}`,
            kind: "step",
            line: "rl",
            text: `Right-left zig-zag. First rotate right at ${mid.val} to straighten it.`,
            visual: view({ [bad.right.id]: "active", [mid.id]: "compare" }),
          });
          const nr = rotL(bad);
          setChild(parent, bad, nr);
          r.push({
            title: `Rotate left at ${bad.val}`,
            kind: "step",
            line: "rl",
            text: `Now rotate left at ${bad.val}. ${nr.val} ends up on top.`,
            visual: view({ [nr.id]: "active" }),
          });
        }
      }
    });
    const h = height(root);
    r.push({
      title: `Height ${h} for ${values.length} nodes`,
      kind: "result",
      line: "ok",
      text: `A plain BST fed ${values.join(", ")} could reach height ${values.length}. With rotations it is ${h}, so search stays O(log n).`,
      visual: view(),
    });
    return r.frames;
  },
  verify: (_v, frames) => {
    const settled = frames.filter(
      (f, i) =>
        i === frames.length - 1 || frames[i + 1].title.startsWith("Insert"),
    );
    return settled.every(
      (f) =>
        f.visual.kind !== "tree" ||
        f.visual.nodes.every((n) => !n.sub || Math.abs(Number(n.sub)) <= 1),
    )
      ? null
      : "unbalanced after rotation";
  },
  takeaways: [
    "Balance factor = left height − right height.",
    "Straight line: one rotation. Zig-zag: two.",
    "Rotations are O(1) and keep the BST order.",
  ],
  practice: [
    "Balanced Binary Tree",
    "Convert Sorted Array to Binary Search Tree",
  ],
};
export default lesson;
