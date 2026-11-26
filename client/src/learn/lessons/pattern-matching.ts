import type { GridVisual, Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";

type Input = { text: string; pattern: string };

const parse = (t: string): { value: Input } | { error: string } => {
  const [a, b] = t.split("|").map((s) => (s ?? "").trim().toUpperCase());
  if (!a || !b) return { error: "Use: TEXT | PATTERN" };
  if (!/^[A-Z]+$/.test(a + b)) return { error: "Letters only." };
  if (a.length > 14 || b.length > a.length || b.length < 2)
    return {
      error:
        "Text up to 14 letters; pattern 2+ letters and not longer than the text.",
    };
  return { value: { text: a, pattern: b } };
};

export const matchInput = (
  def: Input,
  presets: { label: string; value: Input }[],
) => ({
  label: "Text | pattern",
  hint: "Letters only. Example: ABABDABACD | ABAC",
  defaultValue: def,
  presets,
  format: (i: Input) => `${i.text} | ${i.pattern}`,
  parse,
  freeText: true,
});

export const textGrid = (
  text: string,
  pattern: string,
  shift: number,
  marks: GridVisual["marks"],
): GridVisual => ({
  kind: "grid",
  cells: [
    text.split(""),
    text
      .split("")
      .map((_, i) =>
        i >= shift && i < shift + pattern.length ? pattern[i - shift] : null,
      ),
  ],
  rowLabels: ["text", "pattern"],
  colLabels: text.split("").map((_, i) => `${i}`),
  marks,
});

const lesson: Lesson<Input> = {
  slug: "pattern-matching",
  chapter: "arrays-strings",
  title: "Pattern matching",
  tagline: "Slide the pattern along the text and compare letter by letter.",
  minutes: 5,
  level: "Beginner",
  complexity: {
    time: "O(n·m)",
    space: "O(1)",
    note: "n = text length, m = pattern length.",
  },
  input: matchInput({ text: "CABCABABD", pattern: "ABAB" }, [
    { label: "Found", value: { text: "CABCABABD", pattern: "ABAB" } },
    { label: "Not found", value: { text: "HELLOWORLD", pattern: "WORM" } },
    { label: "Repetitive", value: { text: "AAAAAB", pattern: "AAB" } },
  ]),
  code: {
    python: `
{def}def find(text, pat):
{shift}    for s in range(len(text) - len(pat) + 1):
{cmp}        j = 0
{cmp}        while j < len(pat) and text[s + j] == pat[j]:
{cmp}            j += 1
{found}        if j == len(pat): return s
{none}    return -1`,
    javascript: `
{def}function find(text, pat) {
{shift}  for (let s = 0; s + pat.length <= text.length; s++) {
{cmp}    let j = 0;
{cmp}    while (j < pat.length && text[s + j] === pat[j]) j++;
{found}    if (j === pat.length) return s;
{shift}  }
{none}  return -1;
{def}}`,
    java: `
{def}int find(String text, String pat) {
{shift}    for (int s = 0; s + pat.length() <= text.length(); s++) {
{cmp}        int j = 0;
{cmp}        while (j < pat.length() && text.charAt(s + j) == pat.charAt(j)) j++;
{found}        if (j == pat.length()) return s;
{shift}    }
{none}    return -1;
{def}}`,
    cpp: `
{def}int find(const string& text, const string& pat) {
{shift}    for (size_t s = 0; s + pat.size() <= text.size(); s++) {
{cmp}        size_t j = 0;
{cmp}        while (j < pat.size() && text[s + j] == pat[j]) j++;
{found}        if (j == pat.size()) return s;
{shift}    }
{none}    return -1;
{def}}`,
  },
  trace: ({ text, pattern }) => {
    const r = new Recorder();
    let comparisons = 0;
    r.push({
      title: "Line up and compare",
      kind: "idea",
      line: "def",
      text: `Place "${pattern}" under the text at shift 0 and compare letters left to right. On a mismatch, slide one place right and start over.`,
      visual: textGrid(text, pattern, 0, {}),
    });
    for (let s = 0; s + pattern.length <= text.length; s++) {
      let j = 0;
      const marks: GridVisual["marks"] = {};
      while (j < pattern.length && text[s + j] === pattern[j]) {
        marks[`0,${s + j}`] = "found";
        marks[`1,${s + j}`] = "found";
        j++;
        comparisons++;
      }
      if (j < pattern.length) {
        comparisons++;
        marks[`0,${s + j}`] = "swap";
        marks[`1,${s + j}`] = "swap";
      }
      if (j === pattern.length) {
        r.push({
          title: `Match at ${s}`,
          kind: "result",
          line: "found",
          text: `All ${pattern.length} letters agree at shift ${s}. Total letter comparisons: ${comparisons}.`,
          visual: textGrid(text, pattern, s, marks),
          vars: vars({ shift: s, comparisons }),
        });
        return r.frames;
      }
      r.push({
        title: `Shift ${s}: ${j} match${j === 1 ? "" : "es"}, then mismatch`,
        kind: "step",
        line: j === 0 ? "shift" : "cmp",
        text: `${j > 0 ? `${j} letter${j > 1 ? "s" : ""} matched, then ` : ""}"${text[s + j]}" ≠ "${pattern[j]}". Slide the pattern one step right${j > 1 ? " and forget everything we just learned" : ""}.`,
        visual: textGrid(text, pattern, s, marks),
        vars: vars({ shift: s, matched: j, comparisons }),
        predict:
          s === 0
            ? ask(
                "After a mismatch, where does the naive method try next?",
                "Shift 1",
                [`Shift ${j + 1}`, "Start of text again"].filter(
                  (x) => x !== "Shift 1",
                ),
                "It always slides by exactly one. The KMP lesson shows how to skip further safely.",
              )
            : undefined,
      });
    }
    r.push({
      title: "No match",
      kind: "result",
      line: "none",
      text: `Every shift failed after ${comparisons} letter comparisons. In the worst case this is about n × m comparisons.`,
      visual: textGrid(text, pattern, text.length - pattern.length, {}),
      vars: vars({ comparisons }),
    });
    return r.frames;
  },
  verify: ({ text, pattern }, frames) => {
    const idx = text.indexOf(pattern);
    const t = frames[frames.length - 1].title;
    return (idx === -1 ? t === "No match" : t === `Match at ${idx}`)
      ? null
      : `expected ${idx}`;
  },
  takeaways: [
    "Try every shift; compare until mismatch.",
    "Worst case O(n·m) on repetitive text.",
    "Simple and fine for short patterns.",
  ],
  practice: [
    "Find the Index of the First Occurrence in a String",
    "Detect Capital",
  ],
};
export default lesson;
