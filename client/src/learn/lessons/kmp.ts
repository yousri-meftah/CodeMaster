import type { GridVisual, Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { matchInput, textGrid } from "./pattern-matching";

type Input = { text: string; pattern: string };

const buildLps = (p: string) => {
  const lps = Array(p.length).fill(0);
  let len = 0;
  for (let i = 1; i < p.length; ) {
    if (p[i] === p[len]) lps[i++] = ++len;
    else if (len) len = lps[len - 1];
    else lps[i++] = 0;
  }
  return lps;
};

const lesson: Lesson<Input> = {
  slug: "kmp",
  chapter: "arrays-strings",
  title: "KMP search",
  tagline:
    "Never re-read a text letter: on a mismatch, jump using what the pattern already matched.",
  minutes: 7,
  level: "Intermediate",
  complexity: { time: "O(n + m)", space: "O(m)" },
  input: matchInput({ text: "ABABDABABCAB", pattern: "ABABC" }, [
    { label: "Classic", value: { text: "ABABDABABCAB", pattern: "ABABC" } },
    { label: "Repetitive", value: { text: "AAAAAAAB", pattern: "AAAB" } },
    { label: "Not found", value: { text: "ABCABCABD", pattern: "ABCD" } },
  ]),
  code: {
    python: `
{lps}def build_lps(p):        # longest proper prefix that is also a suffix
{lps}    lps, k = [0] * len(p), 0
{lps}    for i in range(1, len(p)):
{lps}        while k and p[i] != p[k]: k = lps[k - 1]
{lps}        if p[i] == p[k]: k += 1
{lps}        lps[i] = k
{lps}    return lps
{search}def kmp(t, p):
{search}    lps, j = build_lps(p), 0
{loop}    for i, ch in enumerate(t):
{fall}        while j and ch != p[j]: j = lps[j - 1]
{match}        if ch == p[j]: j += 1
{found}        if j == len(p): return i - j + 1
{none}    return -1`,
    javascript: `
{lps}function buildLps(p) {
{lps}  const lps = Array(p.length).fill(0); let k = 0;
{lps}  for (let i = 1; i < p.length; i++) {
{lps}    while (k && p[i] !== p[k]) k = lps[k - 1];
{lps}    if (p[i] === p[k]) k++;
{lps}    lps[i] = k;
{lps}  }
{lps}  return lps;
{lps}}
{search}function kmp(t, p) {
{search}  const lps = buildLps(p); let j = 0;
{loop}  for (let i = 0; i < t.length; i++) {
{fall}    while (j && t[i] !== p[j]) j = lps[j - 1];
{match}    if (t[i] === p[j]) j++;
{found}    if (j === p.length) return i - j + 1;
{loop}  }
{none}  return -1;
{search}}`,
    java: `
{lps}int[] buildLps(String p) {
{lps}    int[] lps = new int[p.length()]; int k = 0;
{lps}    for (int i = 1; i < p.length(); i++) {
{lps}        while (k > 0 && p.charAt(i) != p.charAt(k)) k = lps[k - 1];
{lps}        if (p.charAt(i) == p.charAt(k)) k++;
{lps}        lps[i] = k;
{lps}    }
{lps}    return lps;
{lps}}
{search}int kmp(String t, String p) {
{search}    int[] lps = buildLps(p); int j = 0;
{loop}    for (int i = 0; i < t.length(); i++) {
{fall}        while (j > 0 && t.charAt(i) != p.charAt(j)) j = lps[j - 1];
{match}        if (t.charAt(i) == p.charAt(j)) j++;
{found}        if (j == p.length()) return i - j + 1;
{loop}    }
{none}    return -1;
{search}}`,
    cpp: `
{lps}vector<int> buildLps(const string& p) {
{lps}    vector<int> lps(p.size(), 0); int k = 0;
{lps}    for (size_t i = 1; i < p.size(); i++) {
{lps}        while (k && p[i] != p[k]) k = lps[k - 1];
{lps}        if (p[i] == p[k]) k++;
{lps}        lps[i] = k;
{lps}    }
{lps}    return lps;
{lps}}
{search}int kmp(const string& t, const string& p) {
{search}    vector<int> lps = buildLps(p); int j = 0;
{loop}    for (int i = 0; i < (int)t.size(); i++) {
{fall}        while (j && t[i] != p[j]) j = lps[j - 1];
{match}        if (t[i] == p[j]) j++;
{found}        if (j == (int)p.size()) return i - j + 1;
{loop}    }
{none}    return -1;
{search}}`,
  },
  trace: ({ text, pattern }) => {
    const r = new Recorder();
    const lps = buildLps(pattern);
    const lpsGrid: GridVisual = {
      kind: "grid",
      title: "pattern and its lps table",
      cells: [pattern.split(""), lps],
      rowLabels: ["pattern", "lps"],
      colLabels: pattern.split("").map((_, i) => `${i}`),
      marks: {},
    };
    r.push({
      title: "Learn the pattern first",
      kind: "idea",
      line: "lps",
      text: `lps[i] says: if pattern[0..i] matched and the next letter fails, the last lps[i] letters we matched are already a valid start. So we can keep them instead of starting over.`,
      visual: lpsGrid,
      vars: vars({ lps }),
    });
    let j = 0;
    let reads = 0;
    let askedFall = false;
    for (let i = 0; i < text.length; i++) {
      reads++;
      while (j > 0 && text[i] !== pattern[j]) {
        const nj = lps[j - 1];
        const marks: GridVisual["marks"] = {
          [`0,${i}`]: "swap",
          [`1,${i}`]: "swap",
        };
        for (let k = 0; k < nj; k++) {
          marks[`0,${i - nj + k}`] = "sorted";
          marks[`1,${i - nj + k}`] = "sorted";
        }
        const predict = !askedFall
          ? ask(
              `Mismatch after ${j} matched letters (lps[${j - 1}] = ${nj}). How many matched letters can we keep?`,
              `${nj}`,
              [`0`, `${j}`, `${j - 1}`].filter((x) => x !== `${nj}`),
              `lps[${j - 1}] = ${nj}: the last ${nj} matched letters are also the pattern's first ${nj}, so they don't need re-checking.`,
            )
          : undefined;
        if (predict) askedFall = true;
        r.push({
          title: `Fall back: j ${j} → ${nj}`,
          kind: "step",
          line: "fall",
          text: `"${text[i]}" ≠ "${pattern[j]}". Instead of moving back in the text, the pattern slides so that its first ${nj} letters sit on letters we already matched.`,
          visual: textGrid(text, pattern, i - nj, marks),
          vars: vars({ i, j: nj }),
          predict,
        });
        j = nj;
      }
      const shift = i - j;
      if (text[i] === pattern[j]) {
        j++;
        const marks: GridVisual["marks"] = {};
        for (let k = 0; k < j; k++) {
          marks[`0,${shift + k}`] = "found";
          marks[`1,${shift + k}`] = "found";
        }
        if (j === pattern.length) {
          r.push({
            title: `Match at ${i - j + 1}`,
            kind: "result",
            line: "found",
            text: `All ${pattern.length} letters matched, ending at text index ${i}. Each text letter was read once: ${reads} reads in total.`,
            visual: textGrid(text, pattern, i - j + 1, marks),
            vars: vars({ i, j, reads }),
          });
          return r.frames;
        }
        r.push({
          title: `"${text[i]}" matches`,
          kind: "step",
          line: "match",
          text: `text[${i}] = pattern[${j - 1}]. ${j} letter${j > 1 ? "s" : ""} matched so far.`,
          visual: textGrid(text, pattern, shift, marks),
          vars: vars({ i, j }),
        });
      } else {
        r.push({
          title: `"${text[i]}" fails at j = 0`,
          kind: "step",
          line: "loop",
          text: "Nothing matched yet, so simply move on to the next text letter.",
          visual: textGrid(text, pattern, i, {
            [`0,${i}`]: "swap",
            [`1,${i}`]: "swap",
          }),
          vars: vars({ i, j }),
        });
      }
    }
    r.push({
      title: "No match",
      kind: "result",
      line: "none",
      text: `The text ended. KMP read each of the ${text.length} letters once: O(n + m) total.`,
      visual: textGrid(text, pattern, text.length - pattern.length, {}),
      vars: vars({ reads }),
    });
    return r.frames;
  },
  verify: ({ text, pattern }, frames) => {
    const idx = text.indexOf(pattern);
    const t = frames[frames.length - 1].title;
    return (idx === -1 ? t === "No match" : t === `Match at ${idx}`)
      ? null
      : `expected ${idx}, got ${t}`;
  },
  takeaways: [
    "The lps table describes how the pattern overlaps itself.",
    "On mismatch, set j = lps[j−1] instead of moving back in the text.",
    "O(n + m) even on repetitive text.",
  ],
  practice: ["Find the Index of the First Occurrence in a String"],
};
export default lesson;
