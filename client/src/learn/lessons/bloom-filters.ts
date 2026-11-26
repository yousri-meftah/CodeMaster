import type { BucketsVisual, Lesson } from "../types";
import { ask, presetInput, Recorder, vars } from "./helpers";
import { charSum } from "./ops";

const M = 13;
const h1 = (w: string) => charSum(w) % M;
const h2 = (w: string) =>
  Array.from(w).reduce((x, c) => (x * 37 + c.charCodeAt(0)) % M, 0);

type In = { insert: string[]; queries: string[] };

const lesson: Lesson<In> = {
  slug: "bloom-filters",
  chapter: "hashing",
  title: "Bloom filters",
  tagline: "A tiny bit array that says 'definitely not' or 'probably yes'.",
  minutes: 6,
  level: "Advanced",
  complexity: {
    time: "O(k) per add / check",
    space: "m bits",
    note: "k hash functions, m bits. No keys are stored.",
  },
  input: presetInput("Scenario", "Words to add, then words to check.", [
    {
      label: "Add 4, check 3",
      value: {
        insert: ["cat", "dog", "owl", "fox"],
        queries: ["dog", "bee", "yak"],
      },
    },
    {
      label: "Add 3, check 3",
      value: { insert: ["cat", "emu", "pig"], queries: ["pig", "hen", "owl"] },
    },
  ]),
  code: {
    python: `
{init}bits = [0] * 13
{hash}def hashes(w): return [h1(w) % 13, h2(w) % 13]
{add}def add(w):
{add}    for i in hashes(w): bits[i] = 1
{check}def might_contain(w):
{check}    return all(bits[i] for i in hashes(w))
{no}    # any 0 bit  -> definitely not added
{maybe}    # all bits 1 -> probably added (could be other words' bits)`,
    javascript: `
{init}const bits = new Array(13).fill(0);
{hash}const hashes = (w) => [h1(w) % 13, h2(w) % 13];
{add}function add(w) { for (const i of hashes(w)) bits[i] = 1; }
{check}function mightContain(w) {
{check}  return hashes(w).every((i) => bits[i] === 1);
{no}  // any 0 bit  -> definitely not added
{maybe}  // all bits 1 -> probably added
{check}}`,
    java: `
{init}BitSet bits = new BitSet(13);
{hash}int[] hashes(String w) { return new int[] { h1(w) % 13, h2(w) % 13 }; }
{add}void add(String w) { for (int i : hashes(w)) bits.set(i); }
{check}boolean mightContain(String w) {
{check}    for (int i : hashes(w)) if (!bits.get(i)) return false;
{no}    // a 0 bit was found: definitely not added
{maybe}    return true;   // all 1: probably added
{check}}`,
    cpp: `
{init}std::bitset<13> bits;
{hash}std::array<int, 2> hashes(const string& w) { return { h1(w) % 13, h2(w) % 13 }; }
{add}void add(const string& w) { for (int i : hashes(w)) bits.set(i); }
{check}bool mightContain(const string& w) {
{check}    for (int i : hashes(w)) if (!bits.test(i)) return false;
{no}    // a 0 bit was found: definitely not added
{maybe}    return true;   // all 1: probably added
{check}}`,
  },
  trace: ({ insert, queries }) => {
    const r = new Recorder();
    const bits = Array(M).fill(0);
    const view = (
      marks: Record<number, "active" | "found" | "swap" | "compare"> = {},
      incoming?: { key: string; detail: string },
    ): BucketsVisual => ({
      kind: "buckets",
      buckets: [],
      bits: { bits: [...bits], marks },
      incoming,
    });
    r.push({
      title: `${M} bits, all zero`,
      kind: "idea",
      line: "init",
      text: "A Bloom filter stores no words at all, only bits. Each word is hashed by two different functions and both bits are switched on.",
      visual: view(),
    });
    insert.forEach((w) => {
      const [a, b] = [h1(w), h2(w)];
      r.push({
        title: `Add "${w}"`,
        kind: "step",
        line: "hash",
        text: `h1("${w}") = ${a}, h2("${w}") = ${b}.`,
        visual: view(
          { [a]: "active", [b]: "active" },
          { key: w, detail: `bits ${a} and ${b}` },
        ),
      });
      bits[a] = 1;
      bits[b] = 1;
      r.push({
        title: `Bits ${a === b ? a : `${a} and ${b}`} on`,
        kind: "step",
        line: "add",
        text: `Set bit${a === b ? "" : "s"} ${a === b ? a : `${a} and ${b}`} to 1.${a === b ? " Both hashes chose the same bit." : ""}`,
        visual: view({ [a]: "found", [b]: "found" }),
        vars: vars({ "bits set": bits.filter(Boolean).length }),
      });
    });
    queries.forEach((w, k) => {
      const hs = [h1(w), h2(w)];
      const all = hs.every((i) => bits[i]);
      const added = insert.includes(w);
      r.push({
        title: `Check "${w}"`,
        kind: "step",
        line: "check",
        text: `"${w}" hashes to bits ${hs.join(" and ")}. Look at both.`,
        visual: view(
          { [hs[0]]: "compare", [hs[1]]: "compare" },
          { key: w, detail: `bits ${hs.join(", ")}` },
        ),
        predict:
          k > 0
            ? r.maybeAsk(2, () =>
                ask(
                  `Bits ${hs[0]} and ${hs[1]} are ${hs.map((i) => bits[i]).join(" and ")}. What does the filter answer for "${w}"?`,
                  all ? "Probably yes" : "Definitely not",
                  [all ? "Definitely not" : "Probably yes"],
                  all
                    ? "Both bits are 1, so the filter must say 'probably'. It cannot know which words set those bits."
                    : "At least one bit is 0. If the word had been added, that bit would be 1.",
                  k,
                ),
              )
            : undefined,
      });
      if (!all) {
        const zero = hs.find((i) => !bits[i])!;
        r.push({
          title: `"${w}": definitely not`,
          kind: "step",
          line: "no",
          text: `Bit ${zero} is 0. Adding "${w}" would have set it, so "${w}" was never added. No false negatives, ever.`,
          visual: view({ [zero]: "swap" }),
        });
      } else if (added) {
        r.push({
          title: `"${w}": probably yes`,
          kind: "step",
          line: "maybe",
          text: `Both bits are 1, and "${w}" really was added. Correct.`,
          visual: view({ [hs[0]]: "found", [hs[1]]: "found" }),
        });
      } else {
        const owners = insert.filter((x) =>
          [h1(x), h2(x)].some((i) => hs.includes(i)),
        );
        r.push({
          title: `"${w}": false positive`,
          kind: "step",
          line: "maybe",
          text: `Both bits are 1, but "${w}" was never added. ${owners.map((x) => `"${x}"`).join(" and ")} switched those bits on. This is the price of storing so little.`,
          visual: view({ [hs[0]]: "compare", [hs[1]]: "compare" }),
        });
      }
    });
    r.push({
      title: "Small, fast, slightly fuzzy",
      kind: "result",
      line: "check",
      text: `${insert.length} words in just ${M} bits. 'No' is always right; 'yes' can be wrong. Databases and browsers use this to skip expensive lookups that would surely fail.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "k hash functions switch on k bits per item.",
    "Any 0 bit means definitely not present.",
    "All 1s means probably present: false positives happen, false negatives never.",
  ],
  practice: [],
};
export default lesson;
