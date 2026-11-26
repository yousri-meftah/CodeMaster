import type { BitsVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

type In = { a: number; b: number };

const lesson: Lesson<In> = {
  slug: "bits-and-masks",
  chapter: "bits",
  title: "Bits and masks",
  tagline: "AND, OR, XOR and shifts work on every bit at once.",
  minutes: 6,
  level: "Beginner",
  complexity: { time: "O(1) per operation", space: "O(1)" },
  input: presetInput("Numbers", "Two 8-bit numbers.", [
    { label: "12 and 10", value: { a: 12, b: 10 } },
    { label: "201 and 60", value: { a: 201, b: 60 } },
  ]),
  code: {
    python: `
{bin}a, b = 0b1100, 0b1010        # 12 and 10 in binary
{and}a & b     # 1 only where both are 1
{or}a | b     # 1 where either is 1
{xor}a ^ b     # 1 where they differ
{shl}a << 1    # shift left: times 2
{shr}a >> 1    # shift right: floor divide by 2
{mask}a & (1 << k)   # test bit k with a mask`,
    javascript: `
{bin}const a = 0b1100, b = 0b1010;
{and}a & b;
{or}a | b;
{xor}a ^ b;
{shl}a << 1;
{shr}a >> 1;
{mask}a & (1 << k);   // non-zero if bit k is set`,
    java: `
{bin}int a = 0b1100, b = 0b1010;
{and}int and = a & b;
{or}int or = a | b;
{xor}int xor = a ^ b;
{shl}int twice = a << 1;
{shr}int half = a >> 1;
{mask}boolean set = (a & (1 << k)) != 0;`,
    cpp: `
{bin}int a = 0b1100, b = 0b1010;
{and}int andv = a & b;
{or}int orv = a | b;
{xor}int xorv = a ^ b;
{shl}int twice = a << 1;
{shr}int half = a >> 1;
{mask}bool set = (a & (1 << k)) != 0;`,
  },
  trace: ({ a, b }) => {
    const r = new Recorder();
    const bitsOf = (x: number) =>
      Array.from({ length: 8 }, (_, i) => (x >> i) & 1);
    const diff = (
      x: number,
      y: number,
      res: number,
      keep: "found" | "swap" = "found",
    ) =>
      Object.fromEntries(
        bitsOf(res)
          .map((v, i) => [i, v ? keep : undefined])
          .filter(([, m]) => m),
      ) as Record<number, "found">;
    const view = (rows: BitsVisual["rows"]): BitsVisual => ({
      kind: "bits",
      rows,
    });
    r.push({
      title: "Numbers are rows of bits",
      kind: "idea",
      line: "bin",
      text: `${a} = ${a.toString(2).padStart(8, "0")} and ${b} = ${b.toString(2).padStart(8, "0")}. Bit k is worth 2^k: read right to left, 1, 2, 4, 8, ...`,
      visual: view([
        { label: "a", value: a },
        { label: "b", value: b },
      ]),
    });
    const and = a & b;
    r.push({
      title: "AND: both",
      kind: "step",
      line: "and",
      text: `a & b keeps a 1 only where both rows have 1. Result: ${and}.`,
      visual: view([
        { label: "a", value: a },
        { label: "b", value: b },
        { label: "a & b", value: and, marks: diff(a, b, and) },
      ]),
      predict: ask(
        `What is ${a} & ${b}?`,
        `${and}`,
        [`${a | b}`, `${a ^ b}`, `${a + b}`].filter((x) => x !== `${and}`),
        `Only positions where both are 1 survive: ${and.toString(2)} = ${and}.`,
      ),
    });
    r.push({
      title: "OR: either",
      kind: "step",
      line: "or",
      text: `a | b sets a 1 wherever either row has one. Result: ${a | b}.`,
      visual: view([
        { label: "a", value: a },
        { label: "b", value: b },
        { label: "a | b", value: a | b, marks: diff(a, b, a | b) },
      ]),
    });
    const x = a ^ b;
    r.push({
      title: "XOR: different",
      kind: "step",
      line: "xor",
      text: `a ^ b is 1 exactly where the bits differ. Result: ${x}. XOR with the same value twice undoes itself.`,
      visual: view([
        { label: "a", value: a },
        { label: "b", value: b },
        { label: "a ^ b", value: x, marks: diff(a, b, x, "swap") },
      ]),
      predict: r.maybeAsk(1, () =>
        ask(
          `(a ^ b) ^ b equals...?`,
          `a (${a})`,
          [`b (${b})`, "0"],
          "XOR-ing with b twice cancels out, leaving a. That is why XOR is used for swapping and simple ciphers.",
        ),
      ),
    });
    r.push({
      title: "Shifts",
      kind: "step",
      line: "shl",
      text: `a << 1 slides every bit one place left: ${a} × 2 = ${(a << 1) & 255}${a << 1 > 255 ? " (the top bit falls off in 8 bits)" : ""}. a >> 1 slides right: ${a} ÷ 2 = ${a >> 1}.`,
      visual: view([
        { label: "a", value: a },
        { label: "a << 1", value: (a << 1) & 255 },
        { label: "a >> 1", value: a >> 1 },
      ]),
    });
    const k = a.toString(2).length - 1;
    r.push({
      title: `Test bit ${k}`,
      kind: "step",
      line: "mask",
      text: `A mask is a number with just the bits you care about. 1 << ${k} = ${1 << k}. a & mask is non-zero, so bit ${k} of a is set.`,
      visual: view([
        { label: "a", value: a, marks: { [k]: "active" } },
        { label: `1 << ${k}`, value: 1 << k, marks: { [k]: "active" } },
        { label: "a & mask", value: a & (1 << k), marks: { [k]: "found" } },
      ]),
    });
    r.push({
      title: "Bitwise toolkit",
      kind: "result",
      line: "mask",
      text: "AND tests and clears, OR sets, XOR flips, shifts multiply or divide by 2. Each works on all bits in a single CPU instruction.",
      visual: view([
        { label: "a", value: a },
        { label: "b", value: b },
      ]),
    });
    return r.frames;
  },
  takeaways: [
    "& keeps common 1s, | combines, ^ marks differences.",
    "<< 1 doubles, >> 1 halves.",
    "x & (1 << k) tests bit k.",
  ],
  practice: ["Number of 1 Bits", "Single Number"],
};
export default lesson;
