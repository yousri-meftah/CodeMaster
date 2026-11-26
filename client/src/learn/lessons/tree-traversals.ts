import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { type BNode, buildBST, treeVisual } from "./tree-utils";

type Order = "preorder" | "inorder" | "postorder" | "level order";
type In = { order: Order; values: number[] };

const VALUES = [50, 30, 70, 20, 40, 60, 80];

const lesson: Lesson<In> = {
  slug: "tree-traversals",
  chapter: "trees",
  title: "Tree traversals",
  tagline:
    "Four ways to visit every node, and when each one is the right choice.",
  minutes: 7,
  level: "Beginner",
  complexity: { time: "O(n)", space: "O(h) for DFS, O(width) for level order" },
  input: presetInput("Order", "Pick a traversal order.", [
    { label: "Inorder", value: { order: "inorder", values: VALUES } },
    { label: "Preorder", value: { order: "preorder", values: VALUES } },
    { label: "Postorder", value: { order: "postorder", values: VALUES } },
    { label: "Level order", value: { order: "level order", values: VALUES } },
  ]),
  code: {
    python: `
{pre}def preorder(n):
{pre}    if n: visit(n); preorder(n.left); preorder(n.right)
{in}def inorder(n):
{in}    if n: inorder(n.left); visit(n); inorder(n.right)
{post}def postorder(n):
{post}    if n: postorder(n.left); postorder(n.right); visit(n)
{level}def level_order(root):
{level}    q = deque([root])
{level}    while q:
{level}        n = q.popleft(); visit(n)
{level}        q.extend(c for c in (n.left, n.right) if c)`,
    javascript: `
{pre}const preorder = (n) => { if (!n) return; visit(n); preorder(n.left); preorder(n.right); };
{in}const inorder = (n) => { if (!n) return; inorder(n.left); visit(n); inorder(n.right); };
{post}const postorder = (n) => { if (!n) return; postorder(n.left); postorder(n.right); visit(n); };
{level}function levelOrder(root) {
{level}  const q = [root];
{level}  while (q.length) {
{level}    const n = q.shift(); visit(n);
{level}    if (n.left) q.push(n.left); if (n.right) q.push(n.right);
{level}  }
{level}}`,
    java: `
{pre}void preorder(Node n)  { if (n == null) return; visit(n); preorder(n.left); preorder(n.right); }
{in}void inorder(Node n)   { if (n == null) return; inorder(n.left); visit(n); inorder(n.right); }
{post}void postorder(Node n) { if (n == null) return; postorder(n.left); postorder(n.right); visit(n); }
{level}void levelOrder(Node root) {
{level}    Queue<Node> q = new ArrayDeque<>(List.of(root));
{level}    while (!q.isEmpty()) {
{level}        Node n = q.poll(); visit(n);
{level}        if (n.left != null) q.add(n.left); if (n.right != null) q.add(n.right);
{level}    }
{level}}`,
    cpp: `
{pre}void preorder(Node* n)  { if (!n) return; visit(n); preorder(n->left); preorder(n->right); }
{in}void inorder(Node* n)   { if (!n) return; inorder(n->left); visit(n); inorder(n->right); }
{post}void postorder(Node* n) { if (!n) return; postorder(n->left); postorder(n->right); visit(n); }
{level}void levelOrder(Node* root) {
{level}    queue<Node*> q; q.push(root);
{level}    while (!q.empty()) {
{level}        Node* n = q.front(); q.pop(); visit(n);
{level}        if (n->left) q.push(n->left); if (n->right) q.push(n->right);
{level}    }
{level}}`,
  },
  trace: ({ order, values }) => {
    const r = new Recorder();
    const root = buildBST(values)!;
    const seq: BNode[] = [];
    const dfs = (n: BNode | null) => {
      if (!n) return;
      if (order === "preorder") seq.push(n);
      dfs(n.left);
      if (order === "inorder") seq.push(n);
      dfs(n.right);
      if (order === "postorder") seq.push(n);
    };
    if (order === "level order") {
      const q = [root];
      while (q.length) {
        const n = q.shift()!;
        seq.push(n);
        if (n.left) q.push(n.left);
        if (n.right) q.push(n.right);
      }
    } else dfs(root);
    const line =
      order === "preorder"
        ? "pre"
        : order === "inorder"
          ? "in"
          : order === "postorder"
            ? "post"
            : "level";
    const rule: Record<Order, string> = {
      preorder:
        "Visit the node first, then its left subtree, then its right subtree. Good for copying a tree.",
      inorder:
        "Left subtree, then the node, then right subtree. On a search tree this gives sorted order.",
      postorder:
        "Both subtrees first, the node last. Good for deleting a tree or computing sizes.",
      "level order":
        "Row by row from the top, using a queue. Good for 'closest to the root' questions.",
    };
    r.push({
      title: order[0].toUpperCase() + order.slice(1),
      kind: "idea",
      line,
      text: rule[order],
      visual: treeVisual(root, { output: { label: "visited", items: [] } }),
    });
    seq.forEach((n, i) => {
      const out = seq.slice(0, i + 1).map((x) => `${x.val}`);
      const predict =
        i === 2
          ? r.maybeAsk(1, () => {
              const others = [
                ...new Set(seq.slice(i + 1).map((x) => `${x.val}`)),
              ].slice(0, 2);
              return ask(
                `Visited so far: ${seq
                  .slice(0, i)
                  .map((x) => x.val)
                  .join(", ")}. Which node comes next in ${order}?`,
                `${n.val}`,
                others.length ? others : [`${seq[0].val}`],
                rule[order],
                i,
              );
            })
          : undefined;
      if (predict)
        r.push({
          title: "Which is next?",
          kind: "step",
          line,
          text: `Apply the ${order} rule to decide the next visit.`,
          visual: treeVisual(root, {
            marks: Object.fromEntries(
              seq.slice(0, i).map((x) => [x.id, "sorted" as const]),
            ),
            output: { label: "visited", items: out.slice(0, -1) },
          }),
          predict,
        });
      r.push({
        title: `Visit ${n.val}`,
        kind: "step",
        line,
        text: `${n.val} is #${i + 1} in ${order}.`,
        visual: treeVisual(root, {
          marks: {
            ...Object.fromEntries(
              seq.slice(0, i).map((x) => [x.id, "sorted" as const]),
            ),
            [n.id]: "found",
          },
          output: { label: "visited", items: out },
        }),
      });
    });
    r.push({
      title: `${order}: ${seq.map((n) => n.val).join(", ")}`,
      kind: "result",
      line,
      text: `Every node visited exactly once: O(n).${order === "inorder" ? " Notice the output is sorted, because this is a binary search tree." : ""}`,
      visual: treeVisual(root, {
        marks: Object.fromEntries(seq.map((x) => [x.id, "sorted" as const])),
        output: { label: "visited", items: seq.map((x) => `${x.val}`) },
      }),
    });
    return r.frames;
  },
  takeaways: [
    "Pre: node, left, right. In: left, node, right. Post: left, right, node.",
    "Inorder on a BST gives sorted output.",
    "Level order uses a queue instead of recursion.",
  ],
  practice: [
    "Binary Tree Inorder Traversal",
    "Binary Tree Level Order Traversal",
  ],
};
export default lesson;
