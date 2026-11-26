import type { BitsVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

type In = { a: number[]; b: number[] };

const lesson: Lesson<In> = {
  slug: "bitsets",
  chapter: "bits",
  title: "Bitsets",
  tagline:
    "Store a small set as the bits of one integer; union and intersection become one instruction.",
  minutes: 5,
  level: "Intermediate",
  complexity: {
    time: "O(1) per set operation (for ≤ 64 elements)",
    space: "1 bit per possible element",
  },
  input: presetInput("Sets", "Two sets of numbers from 0 to 7.", [
    {
      label: "{1,3,4,6} and {0,3,6,7}",
      value: { a: [1, 3, 4, 6], b: [0, 3, 6, 7] },
    },
    { label: "{2,5} and {1,2,3}", value: { a: [2, 5], b: [1, 2, 3] } },
  ]),
  code: {
    python: `
{make}A = sum(1 << x for x in [1, 3, 4, 6])     # element x -> bit x
{has}has = (A >> 3) & 1                         # is 3 in A?
{union}A | B                                      # union
{inter}A & B                                      # intersection
{minus}A & ~B                                     # difference
{size}bin(A).count("1")                          # size of the set`,
    javascript: `
{make}const A = [1, 3, 4, 6].reduce((m, x) => m | (1 << x), 0);
{has}const has = (A >> 3) & 1;
{union}A | B;
{inter}A & B;
{minus}A & ~B;
{size}popcount(A);`,
    java: `
{make}int A = 0; for (int x : new int[]{1, 3, 4, 6}) A |= 1 << x;
{has}boolean has = ((A >> 3) & 1) == 1;
{union}int u = A | B;
{inter}int i = A & B;
{minus}int d = A & ~B;
{size}int size = Integer.bitCount(A);`,
    cpp: `
{make}std::bitset<8> A; for (int x : {1, 3, 4, 6}) A.set(x);
{has}bool has = A.test(3);
{union}auto u = A | B;
{inter}auto i = A & B;
{minus}auto d = A & ~B;
{size}size_t size = A.count();`,
  },
  trace: ({ a, b }) => {
    const r = new Recorder();
    const A = a.reduce((m, x) => m | (1 << x), 0);
    const B = b.reduce((m, x) => m | (1 << x), 0);
    const members = (m: number) =>
      Array.from({ length: 8 }, (_, i) => i).filter((i) => (m >> i) & 1);
    const fmt = (m: number) => `{${members(m).join(", ")}}`;
    const on = (m: number, mark: "found" | "active" | "swap" = "found") =>
      Object.fromEntries(members(m).map((i) => [i, mark])) as Record<
        number,
        "found"
      >;
    const view = (rows: BitsVisual["rows"]): BitsVisual => ({
      kind: "bits",
      rows,
    });
    r.push({
      title: "Element x ↔ bit x",
      kind: "idea",
      line: "make",
      text: `Set A = ${fmt(A)} becomes the number ${A}: bits ${members(A).join(", ")} are on. B = ${fmt(B)} becomes ${B}.`,
      visual: view([
        { label: `A ${fmt(A)}`, value: A, marks: on(A, "active") },
        { label: `B ${fmt(B)}`, value: B },
      ]),
    });
    const probe = members(A)[1] ?? members(A)[0];
    r.push({
      title: `Is ${probe} in A?`,
      kind: "step",
      line: "has",
      text: `Shift A right by ${probe} and look at the last bit: ${(A >> probe) & 1}. Membership is one shift and one AND.`,
      visual: view([{ label: "A", value: A, marks: { [probe]: "active" } }]),
    });
    const I = A & B;
    r.push({
      title: "Union: A | B",
      kind: "step",
      line: "union",
      text: `${fmt(A | B)}: everything in either set.`,
      visual: view([
        { label: "A", value: A },
        { label: "B", value: B },
        { label: "A | B", value: A | B, marks: on(A | B) },
      ]),
    });
    r.push({
      title: "Intersection: A & B",
      kind: "step",
      line: "inter",
      text: `${fmt(I)}: only elements in both.`,
      visual: view([
        { label: "A", value: A },
        { label: "B", value: B },
        { label: "A & B", value: I, marks: on(I) },
      ]),
      predict: ask(
        `Which elements are in both ${fmt(A)} and ${fmt(B)}?`,
        fmt(I),
        [fmt(A | B), fmt(A ^ B)].filter((x) => x !== fmt(I)),
        `AND keeps bits that are on in both: ${fmt(I)}.`,
      ),
    });
    r.push({
      title: "Difference: A & ~B",
      kind: "step",
      line: "minus",
      text: `~B flips B's bits, so A & ~B keeps A's elements that are not in B: ${fmt(A & ~B & 255)}.`,
      visual: view([
        { label: "A", value: A },
        { label: "~B", value: ~B & 255 },
        { label: "A & ~B", value: A & ~B & 255, marks: on(A & ~B & 255) },
      ]),
    });
    r.push({
      title: "One word, many elements",
      kind: "result",
      line: "size",
      text: `A has ${members(A).length} elements (its popcount). With 64-bit words, a set of up to 64 items fits in one number, and every set operation is a single instruction. DP over subsets relies on this.`,
      visual: view([{ label: "A", value: A, marks: on(A) }]),
    });
    return r.frames;
  },
  takeaways: [
    "Bit x on means x is in the set.",
    "| = union, & = intersection, & ~ = difference.",
    "Popcount gives the size.",
  ],
  practice: ["Subsets", "Maximum Product of Word Lengths"],
};
export default lesson;
