import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { type BNode, fromLevelOrder, treeVisual } from "./tree-utils";

type In = { tree: (number | null)[]; p: number; q: number };
const TREE = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4];

const lesson: Lesson<In> = {
  slug: "lowest-common-ancestor",
  chapter: "trees",
  title: "Lowest common ancestor",
  tagline: "The deepest node that has both targets underneath it.",
  minutes: 6,
  level: "Intermediate",
  complexity: { time: "O(n)", space: "O(h)" },
  input: presetInput("Targets", "Which two nodes to connect.", [
    { label: "7 and 4", value: { tree: TREE, p: 7, q: 4 } },
    { label: "6 and 4", value: { tree: TREE, p: 6, q: 4 } },
    { label: "5 and 4", value: { tree: TREE, p: 5, q: 4 } },
    { label: "6 and 8", value: { tree: TREE, p: 6, q: 8 } },
  ]),
  code: {
    python: `
{def}def lca(node, p, q):
{base}    if node is None or node.val in (p, q):
{base}        return node                       # found a target (or nothing)
{rec}    left = lca(node.left, p, q)
{rec}    right = lca(node.right, p, q)
{both}    if left and right: return node        # targets on both sides
{one}    return left or right                  # pass up whatever was found`,
    javascript: `
{def}function lca(node, p, q) {
{base}  if (!node || node.val === p || node.val === q) return node;
{rec}  const left = lca(node.left, p, q);
{rec}  const right = lca(node.right, p, q);
{both}  if (left && right) return node;
{one}  return left ?? right;
{def}}`,
    java: `
{def}Node lca(Node node, int p, int q) {
{base}    if (node == null || node.val == p || node.val == q) return node;
{rec}    Node left = lca(node.left, p, q);
{rec}    Node right = lca(node.right, p, q);
{both}    if (left != null && right != null) return node;
{one}    return left != null ? left : right;
{def}}`,
    cpp: `
{def}Node* lca(Node* node, int p, int q) {
{base}    if (!node || node->val == p || node->val == q) return node;
{rec}    Node* left = lca(node->left, p, q);
{rec}    Node* right = lca(node->right, p, q);
{both}    if (left && right) return node;
{one}    return left ? left : right;
{def}}`,
  },
  trace: ({ tree, p, q }) => {
    const r = new Recorder();
    const root = fromLevelOrder(tree)!;
    const ids: Record<number, string> = {};
    (function idx(n: BNode | null) {
      if (!n) return;
      ids[n.val] = n.id;
      idx(n.left);
      idx(n.right);
    })(root);
    const sub: Record<string, string> = {};
    const done = new Set<string>();
    const targets = { [ids[p]]: "pivot" as const, [ids[q]]: "pivot" as const };
    const marks = (
      extra: Record<string, "active" | "found" | "compare"> = {},
    ) => ({
      ...Object.fromEntries([...done].map((d) => [d, "dim" as const])),
      ...targets,
      ...extra,
    });
    // expected answer
    const anc = (
      n: BNode | null,
      v: number,
      path: BNode[] = [],
    ): BNode[] | null => {
      if (!n) return null;
      if (n.val === v) return [...path, n];
      return anc(n.left, v, [...path, n]) ?? anc(n.right, v, [...path, n]);
    };
    const pa = anc(root, p)!;
    const qa = anc(root, q)!;
    let answer = root;
    for (let i = 0; i < Math.min(pa.length, qa.length) && pa[i] === qa[i]; i++)
      answer = pa[i];
    r.push({
      title: `Ancestor of ${p} and ${q}`,
      kind: "idea",
      line: "def",
      text: `Ask every subtree one question: "do you contain ${p} or ${q}?" The first node where the answers come from both sides is the lowest common ancestor.`,
      visual: treeVisual(root, { marks: marks() }),
    });
    let asked = false;
    const go = (n: BNode | null): BNode | null => {
      if (!n) return null;
      if (n.val === p || n.val === q) {
        sub[n.id] = `→${n.val}`;
        done.add(n.id);
        r.push({
          title: `${n.val} is a target`,
          kind: "step",
          line: "base",
          text: `${n.val} is one of the targets, so return it straight away without looking below. If the other target is underneath, ${n.val} is the answer anyway.`,
          visual: treeVisual(root, {
            marks: marks({ [n.id]: "found" }),
            sub: { ...sub },
          }),
        });
        return n;
      }
      const L = go(n.left);
      const R = go(n.right);
      const res = L && R ? n : (L ?? R);
      sub[n.id] = res ? `→${res.val}` : "→∅";
      const predict =
        !asked && (L || R)
          ? ((asked = true),
            ask(
              `${n.val} gets ${L ? L.val : "nothing"} from the left and ${R ? R.val : "nothing"} from the right. What does it return?`,
              L && R ? `${n.val} (itself)` : `${(L ?? R)!.val}`,
              [L && R ? `${L.val}` : `${n.val} (itself)`, "nothing"],
              L && R
                ? "One target on each side means this node is where their paths split."
                : "Only one side found something, so pass it up unchanged.",
              n.val,
            ))
          : undefined;
      r.push({
        title: `${n.val} returns ${res ? res.val : "nothing"}`,
        kind: "step",
        line: L && R ? "both" : "one",
        text:
          L && R
            ? `Left found ${L.val}, right found ${R.val}. The targets are on different sides, so ${n.val} is the lowest common ancestor.`
            : res
              ? `Only one side found something (${res.val}). Pass it up.`
              : `Neither side contains ${p} or ${q}.`,
        visual: treeVisual(root, {
          marks: marks({ [n.id]: L && R ? "found" : "active" }),
          sub: { ...sub },
        }),
        predict,
      });
      done.add(n.id);
      return res;
    };
    const res = go(root)!;
    r.push({
      title: `LCA is ${res.val}`,
      kind: "result",
      line: "both",
      text: `The answer bubbled up to the root: ${res.val}. Each node was visited once, so this is O(n).`,
      visual: treeVisual(root, {
        marks: { ...targets, [res.id]: "found" },
        sub: { ...sub },
      }),
    });
    if (res !== answer) throw new Error("lca mismatch");
    return r.frames;
  },
  legend: { pivot: "Target" },
  takeaways: [
    "Each subtree reports whether it holds a target.",
    "Targets on both sides: this node is the answer.",
    "A target that is an ancestor of the other is itself the answer.",
  ],
  practice: ["Lowest Common Ancestor of a Binary Tree"],
};
export default lesson;
