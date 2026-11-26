import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { type GNode, layoutTree } from "./tree-utils";

const lesson: Lesson<string[]> = {
  slug: "permutations",
  chapter: "backtracking",
  title: "Permutations",
  tagline:
    "Fill one position at a time with an unused item, then undo and try the next.",
  minutes: 6,
  level: "Intermediate",
  complexity: { time: "O(n · n!)", space: "O(n)" },
  input: presetInput("Items", "Generate every ordering.", [
    { label: "1 2 3", value: ["1", "2", "3"] },
    { label: "a b", value: ["a", "b"] },
  ]),
  code: {
    python: `
{def}def permutations(items):
{init}    out, cur, used = [], [], [False] * len(items)
{rec}    def go():
{leaf}        if len(cur) == len(items): out.append(cur[:]); return
{loop}        for i, x in enumerate(items):
{skip}            if used[i]: continue
{take}            used[i] = True; cur.append(x)    # choose
{take}            go()                             # explore
{undo}            cur.pop(); used[i] = False       # un-choose
{done}    go(); return out`,
    javascript: `
{def}function permutations(items) {
{init}  const out = [], cur = [], used = items.map(() => false);
{rec}  const go = () => {
{leaf}    if (cur.length === items.length) { out.push([...cur]); return; }
{loop}    items.forEach((x, i) => {
{skip}      if (used[i]) return;
{take}      used[i] = true; cur.push(x); go();
{undo}      cur.pop(); used[i] = false;
{loop}    });
{rec}  };
{done}  go(); return out;
{def}}`,
    java: `
{rec}void go(List<String> items, boolean[] used, Deque<String> cur, List<List<String>> out) {
{leaf}    if (cur.size() == items.size()) { out.add(new ArrayList<>(cur)); return; }
{loop}    for (int i = 0; i < items.size(); i++) {
{skip}        if (used[i]) continue;
{take}        used[i] = true; cur.addLast(items.get(i)); go(items, used, cur, out);
{undo}        cur.removeLast(); used[i] = false;
{loop}    }
{rec}}
{def}// permutations: call go with an empty cur and all used = false
{init}// List<List<String>> out = new ArrayList<>();
{done}// return out;`,
    cpp: `
{rec}void go(const vector<string>& items, vector<bool>& used, vector<string>& cur, vector<vector<string>>& out) {
{leaf}    if (cur.size() == items.size()) { out.push_back(cur); return; }
{loop}    for (size_t i = 0; i < items.size(); i++) {
{skip}        if (used[i]) continue;
{take}        used[i] = true; cur.push_back(items[i]); go(items, used, cur, out);
{undo}        cur.pop_back(); used[i] = false;
{loop}    }
{rec}}
{def}// permutations: call go with an empty cur and all used = false
{init}// vector<vector<string>> out;
{done}// return out;`,
  },
  trace: (items) => {
    const r = new Recorder();
    const n = items.length;
    const build = (path: string[]): GNode => ({
      id: `p${path.join("")}`,
      label: path.length ? path.join("") : "·",
      kids:
        path.length === n
          ? []
          : items
              .filter((x) => !path.includes(x))
              .map((x) => build([...path, x])),
    });
    const root = build([]);
    const visible = new Set([root.id]);
    const out: string[] = [];
    const view = (
      cur: string,
      marks: Record<string, "active" | "found" | "compare"> = {},
    ) =>
      layoutTree(root, {
        visible: new Set(visible),
        marks: {
          ...Object.fromEntries(
            [...visible].map((v) => [v, "sorted" as const]),
          ),
          ...marks,
          [cur]: marks[cur] ?? "active",
        },
        output: { label: "permutations", items: [...out] },
      });
    let fact = 1;
    for (let i = 2; i <= n; i++) fact *= i;
    r.push({
      title: "Fill the slots",
      kind: "idea",
      line: "def",
      text: `Position 1 has ${n} choices, position 2 has ${n - 1}, and so on: ${Array.from({ length: n }, (_, i) => n - i).join(" × ")} = ${fact} orderings. The tree shows each partial ordering.`,
      visual: view(root.id),
    });
    let asked = false;
    const go = (node: GNode, depth: number) => {
      if (depth === n) {
        out.push(node.label);
        r.push({
          title: `Found ${node.label}`,
          kind: "step",
          line: "leaf",
          text: "Every slot is filled. Record it and back up.",
          visual: view(node.id, { [node.id]: "found" }),
        });
        return;
      }
      node.kids.forEach((k, idx) => {
        visible.add(k.id);
        const added = k.label[k.label.length - 1];
        const predict =
          !asked && depth === 1
            ? ((asked = true),
              ask(
                `At "${node.label}", which items can go next?`,
                items.filter((x) => !node.label.includes(x)).join(", "),
                [
                  items.join(", "),
                  items.filter((x) => node.label.includes(x)).join(", "),
                ],
                `Only unused items: ${node.label} already uses ${node.label.split("").join(", ")}.`,
              ))
            : undefined;
        r.push({
          title: `Choose ${added}`,
          kind: "step",
          line: "take",
          text: `${idx === 0 ? "" : "Undid the previous choice. "}Place ${added} next: "${k.label}".`,
          visual: view(k.id),
          predict,
        });
        go(k, depth + 1);
      });
      if (depth > 0)
        r.push({
          title: `Undo "${node.label}"`,
          kind: "step",
          line: "undo",
          text: `Every option after "${node.label}" is explored. Remove its last item and return.`,
          visual: view(node.id, { [node.id]: "compare" }),
        });
    };
    go(root, 0);
    r.push({
      title: `${out.length} permutations`,
      kind: "result",
      line: "done",
      text: `${out.join(" ")}. n! grows fast: 10 items already give 3,628,800 orderings.`,
      visual: view(root.id, { [root.id]: "found" }),
    });
    return r.frames;
  },
  takeaways: [
    "Each level fills one position with an unused item.",
    "A used[] array (or swapping) tracks what is taken.",
    "n! leaves: only feasible for small n.",
  ],
  practice: ["Permutations", "Permutations II"],
};
export default lesson;
