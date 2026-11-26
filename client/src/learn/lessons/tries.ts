import type { Lesson, TreeVisual } from "../types";
import { ask, Recorder } from "./helpers";
import { wordsInput } from "./ops";

type TNode = { id: string; ch: string; end: boolean; kids: Map<string, TNode> };

const layout = (
  root: TNode,
  marks: TreeVisual["marks"] = {},
  output?: TreeVisual["output"],
): TreeVisual => {
  const nodes: TreeVisual["nodes"] = [];
  const edges: [string, string][] = [];
  let leaf = 0;
  const leaves = (function count(n: TNode): number {
    return n.kids.size
      ? [...n.kids.values()].reduce((s, k) => s + count(k), 0)
      : 1;
  })(root);
  const gap = Math.min(12, 88 / Math.max(leaves - 1, 1));
  const x0 = 50 - (gap * (leaves - 1)) / 2;
  let maxDepth = 0;
  const place = (n: TNode, d: number): number => {
    maxDepth = Math.max(maxDepth, d);
    let x: number;
    if (!n.kids.size) x = x0 + gap * leaf++;
    else {
      const xs = [...n.kids.values()].map((k) => {
        edges.push([n.id, k.id]);
        return place(k, d + 1);
      });
      x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    nodes.push({
      id: n.id,
      label: n.ch,
      x,
      y: 7 + d * 14,
      sub: n.end ? "end" : undefined,
    });
    return x;
  };
  place(root, 0);
  return {
    kind: "tree",
    nodes,
    edges,
    marks,
    output,
    height: 7 + maxDepth * 14 + 12,
  };
};

const lesson: Lesson<string[]> = {
  slug: "tries",
  chapter: "trees",
  title: "Tries",
  tagline: "A tree of letters where words with the same start share a path.",
  minutes: 6,
  level: "Intermediate",
  complexity: {
    time: "O(L) per insert / lookup",
    space: "O(total letters)",
    note: "L is the word length, no matter how many words are stored.",
  },
  input: wordsInput(
    "Words",
    ["car", "cat", "cart", "dog", "do"],
    [
      { label: "Shared prefixes", value: ["car", "cat", "cart", "dog", "do"] },
      { label: "Tea time", value: ["tea", "ten", "to", "tee"] },
    ],
    { unique: true, max: 6 },
  ),
  code: {
    python: `
{init}class Node:
{init}    def __init__(self): self.kids, self.end = {}, False
{ins}def insert(root, word):
{ins}    node = root
{walk}    for ch in word:
{walk}        node = node.kids.setdefault(ch, Node())   # reuse or create
{end}    node.end = True                              # a word stops here
{find}def starts_with(root, prefix):
{find}    node = root
{find}    for ch in prefix:
{find}        if ch not in node.kids: return False
{find}        node = node.kids[ch]
{found}    return True`,
    javascript: `
{init}class Node { kids = new Map(); end = false; }
{ins}function insert(root, word) {
{ins}  let node = root;
{walk}  for (const ch of word) {
{walk}    if (!node.kids.has(ch)) node.kids.set(ch, new Node());
{walk}    node = node.kids.get(ch);
{walk}  }
{end}  node.end = true;
{ins}}
{find}function startsWith(root, prefix) {
{find}  let node = root;
{find}  for (const ch of prefix) { node = node.kids.get(ch); if (!node) return false; }
{found}  return true;
{find}}`,
    java: `
{init}class Node { Map<Character, Node> kids = new HashMap<>(); boolean end; }
{ins}void insert(Node root, String word) {
{ins}    Node node = root;
{walk}    for (char ch : word.toCharArray())
{walk}        node = node.kids.computeIfAbsent(ch, c -> new Node());
{end}    node.end = true;
{ins}}
{find}boolean startsWith(Node root, String prefix) {
{find}    Node node = root;
{find}    for (char ch : prefix.toCharArray()) { node = node.kids.get(ch); if (node == null) return false; }
{found}    return true;
{find}}`,
    cpp: `
{init}struct Node { map<char, Node*> kids; bool end = false; };
{ins}void insert(Node* root, const string& word) {
{ins}    Node* node = root;
{walk}    for (char ch : word) {
{walk}        if (!node->kids.count(ch)) node->kids[ch] = new Node();
{walk}        node = node->kids[ch];
{walk}    }
{end}    node->end = true;
{ins}}
{find}bool startsWith(Node* root, const string& prefix) {
{find}    Node* node = root;
{find}    for (char ch : prefix) { if (!node->kids.count(ch)) return false; node = node->kids[ch]; }
{found}    return true;
{find}}`,
  },
  trace: (words) => {
    const r = new Recorder();
    const root: TNode = { id: "root", ch: "•", end: false, kids: new Map() };
    let uid = 0;
    r.push({
      title: "An empty root",
      kind: "idea",
      line: "init",
      text: "Each edge is one letter. A word is a path from the root, and a node marked 'end' says a word finishes there.",
      visual: layout(root),
    });
    words.forEach((w, k) => {
      let node = root;
      const reused: string[] = [];
      const created: string[] = [];
      for (const ch of w) {
        let next = node.kids.get(ch);
        if (next) reused.push(next.id);
        else {
          next = { id: `c${uid++}`, ch, end: false, kids: new Map() };
          node.kids.set(ch, next);
          created.push(next.id);
        }
        node = next;
      }
      const shared = reused.length;
      const predict =
        k > 0 && shared > 0
          ? r.maybeAsk(1, () =>
              ask(
                `How many new nodes does "${w}" need?`,
                `${created.length}`,
                [
                  `${w.length}`,
                  `${created.length + 1}`,
                  `${Math.max(created.length - 1, 0)}`,
                ],
                `The first ${shared} letter${shared === 1 ? " is" : "s are"} already in the trie, so only ${created.length} node${created.length === 1 ? " is" : "s are"} new.`,
                k,
              ),
            )
          : undefined;
      if (predict) {
        // show the trie before this insert by temporarily hiding created nodes
        const hide = new Set(created);
        const prune = (n: TNode): TNode => ({
          ...n,
          kids: new Map(
            [...n.kids]
              .filter(([, c]) => !hide.has(c.id))
              .map(([ch2, c]) => [ch2, prune(c)]),
          ),
        });
        r.push({
          title: `Insert "${w}"?`,
          kind: "step",
          line: "walk",
          text: `Before adding "${w}", look for the part that is already there.`,
          visual: layout(prune(root)),
          predict,
        });
      }
      node.end = true;
      r.push({
        title: `Insert "${w}"`,
        kind: "step",
        line: created.length ? "walk" : "end",
        text: shared
          ? `"${w.slice(0, shared)}" already exists, so follow it. ${created.length ? `Add ${created.length} new node${created.length === 1 ? "" : "s"} for "${w.slice(shared)}".` : "No new nodes; just mark the end."}`
          : `Nothing shared yet. Create ${w.length} nodes: ${w.split("").join(" → ")}.`,
        visual: layout(root, {
          ...Object.fromEntries(reused.map((id) => [id, "compare" as const])),
          ...Object.fromEntries(created.map((id) => [id, "found" as const])),
        }),
      });
    });
    const prefix = words[0].slice(0, 2);
    const matches = words.filter((w) => w.startsWith(prefix));
    let node = root;
    const ids: string[] = [];
    for (const ch of prefix) {
      node = node.kids.get(ch)!;
      ids.push(node.id);
    }
    r.push({
      title: `Words starting with "${prefix}"`,
      kind: "step",
      line: "found",
      text: `Walk ${prefix.length} letters to the "${prefix}" node. Everything below it starts with "${prefix}": ${matches.join(", ")}. No other words were looked at.`,
      visual: layout(
        root,
        { ...Object.fromEntries(ids.map((id) => [id, "active" as const])) },
        { label: "matches", items: matches },
      ),
    });
    const total = (function count(n: TNode): number {
      return [...n.kids.values()].reduce((s, c) => s + 1 + count(c), 0);
    })(root);
    r.push({
      title: "Shared prefixes, shared work",
      kind: "result",
      line: "end",
      text: `${words.length} words, ${words.reduce((s, w) => s + w.length, 0)} letters, but only ${total} nodes. Lookups cost the length of the word, not the number of words.`,
      visual: layout(root),
    });
    return r.frames;
  },
  takeaways: [
    "One node per letter; shared prefixes share nodes.",
    "Mark where words end, because one word can be a prefix of another.",
    "Autocomplete = walk the prefix, then list everything below.",
  ],
  practice: ["Implement Trie (Prefix Tree)", "Word Search II"],
};
export default lesson;
