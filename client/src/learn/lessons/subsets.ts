import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { type GNode, layoutTree } from "./tree-utils";

const lesson: Lesson<string[]> = {
  slug: "subsets",
  chapter: "backtracking",
  title: "Subsets",
  tagline:
    "For each item, branch twice: leave it out or take it. Every leaf is one subset.",
  minutes: 6,
  level: "Intermediate",
  complexity: { time: "O(n · 2ⁿ)", space: "O(n) recursion" },
  input: presetInput("Items", "Generate every subset.", [
    { label: "a b c", value: ["a", "b", "c"] },
    { label: "x y", value: ["x", "y"] },
  ]),
  code: {
    python: `
{def}def subsets(items):
{init}    out, cur = [], []
{rec}    def go(i):
{leaf}        if i == len(items): out.append(cur[:]); return
{skip}        go(i + 1)                    # branch 1: leave items[i] out
{take}        cur.append(items[i])         # branch 2: take it
{take}        go(i + 1)
{undo}        cur.pop()                    # undo the choice (backtrack)
{done}    go(0); return out`,
    javascript: `
{def}function subsets(items) {
{init}  const out = [], cur = [];
{rec}  const go = (i) => {
{leaf}    if (i === items.length) { out.push([...cur]); return; }
{skip}    go(i + 1);
{take}    cur.push(items[i]); go(i + 1);
{undo}    cur.pop();
{rec}  };
{done}  go(0); return out;
{def}}`,
    java: `
{def}List<List<String>> subsets(List<String> items) {
{init}    List<List<String>> out = new ArrayList<>(); Deque<String> cur = new ArrayDeque<>();
{done}    go(0, items, cur, out); return out;
{def}}
{rec}void go(int i, List<String> items, Deque<String> cur, List<List<String>> out) {
{leaf}    if (i == items.size()) { out.add(new ArrayList<>(cur)); return; }
{skip}    go(i + 1, items, cur, out);
{take}    cur.addLast(items.get(i)); go(i + 1, items, cur, out);
{undo}    cur.removeLast();
{rec}}`,
    cpp: `
{def}void go(int i, const vector<string>& items, vector<string>& cur, vector<vector<string>>& out) {
{leaf}    if (i == (int)items.size()) { out.push_back(cur); return; }
{skip}    go(i + 1, items, cur, out);
{take}    cur.push_back(items[i]); go(i + 1, items, cur, out);
{undo}    cur.pop_back();
{def}}
{init}// vector<vector<string>> out; vector<string> cur;
{done}// go(0, items, cur, out);`,
  },
  trace: (items) => {
    const r = new Recorder();
    const n = items.length;
    const build = (prefix: string, i: number, chosen: string[]): GNode => ({
      id: `n${prefix}`,
      label: chosen.length ? chosen.join("") : "∅",
      sub:
        i === 0
          ? undefined
          : prefix.endsWith("1")
            ? `+${items[i - 1]}`
            : `−${items[i - 1]}`,
      kids:
        i === n
          ? []
          : [
              build(prefix + "0", i + 1, chosen),
              build(prefix + "1", i + 1, [...chosen, items[i]]),
            ],
    });
    const root = build("", 0, []);
    const visible = new Set<string>();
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
        output: { label: "subsets", items: [...out] },
      });
    visible.add(root.id);
    r.push({
      title: "A tree of yes/no choices",
      kind: "idea",
      line: "def",
      text: `For each of ${items.join(", ")} we decide: leave it out (left branch) or take it (right branch). ${n} decisions give 2^${n} = ${2 ** n} leaves, one per subset.`,
      visual: view(root.id),
    });
    const go = (node: GNode, i: number) => {
      if (i === n) {
        out.push(
          node.label === "∅" ? "{}" : `{${node.label.split("").join(",")}}`,
        );
        r.push({
          title: `Subset ${out[out.length - 1]}`,
          kind: "step",
          line: "leaf",
          text: "All items decided. Record this subset, then go back up.",
          visual: view(node.id, { [node.id]: "found" }),
        });
        return;
      }
      const [L, R] = node.kids;
      visible.add(L.id);
      r.push({
        title: `Skip ${items[i]}`,
        kind: "step",
        line: "skip",
        text: `Leave ${items[i]} out and continue.`,
        visual: view(L.id),
      });
      go(L, i + 1);
      visible.add(R.id);
      const predict =
        i === 0
          ? r.maybeAsk(1, () =>
              ask(
                `We came back to the root and now take ${items[0]}. How many subsets will contain ${items[0]}?`,
                `${2 ** (n - 1)}`,
                [`${n}`, `${2 ** n}`, `${n - 1}`].filter(
                  (x) => x !== `${2 ** (n - 1)}`,
                ),
                `The remaining ${n - 1} item${n === 2 ? "" : "s"} can still be chosen freely: 2^${n - 1} = ${2 ** (n - 1)}.`,
              ),
            )
          : undefined;
      r.push({
        title: `Take ${items[i]}`,
        kind: "step",
        line: "take",
        text: `Back at "${node.label}". Now try the other branch: include ${items[i]}.`,
        visual: view(R.id),
        predict,
      });
      go(R, i + 1);
      r.push({
        title: `Undo ${items[i]}`,
        kind: "step",
        line: "undo",
        text: `Both branches under "${node.label}" are done. Remove ${items[i]} and return.`,
        visual: view(node.id, { [node.id]: "compare" }),
      });
    };
    go(root, 0);
    r.push({
      title: `${out.length} subsets`,
      kind: "result",
      line: "done",
      text: `${out.join(" ")}. Choose, explore, un-choose: that pattern is backtracking.`,
      visual: view(root.id, { [root.id]: "found" }),
    });
    return r.frames;
  },
  takeaways: [
    "Each item gives two branches: out or in.",
    "Leaves = 2ⁿ subsets.",
    "Choose → recurse → undo is the backtracking pattern.",
  ],
  practice: ["Subsets", "Subsets II"],
};
export default lesson;
