import type { BitsVisual, Lesson } from "../types";
import { ask, intInput, Recorder } from "./helpers";

const lesson: Lesson<number> = {
  slug: "bit-tricks",
  chapter: "bits",
  title: "Bit tricks",
  tagline:
    "x & (x − 1) erases the lowest 1, which counts bits and spots powers of two.",
  minutes: 5,
  level: "Intermediate",
  complexity: { time: "O(number of 1 bits)", space: "O(1)" },
  input: intInput("A number", 44, 1, 255, [44, 64, 255]),
  code: {
    python: `
{def}def count_ones(x):
{init}    count = 0
{loop}    while x:
{drop}        x &= x - 1        # erase the lowest set bit
{loop}        count += 1
{done}    return count
{pow}def is_power_of_two(x): return x > 0 and x & (x - 1) == 0`,
    javascript: `
{def}function countOnes(x) {
{init}  let count = 0;
{loop}  while (x) {
{drop}    x &= x - 1;
{loop}    count++;
{loop}  }
{done}  return count;
{def}}
{pow}const isPowerOfTwo = (x) => x > 0 && (x & (x - 1)) === 0;`,
    java: `
{def}int countOnes(int x) {
{init}    int count = 0;
{loop}    while (x != 0) {
{drop}        x &= x - 1;
{loop}        count++;
{loop}    }
{done}    return count;
{def}}
{pow}boolean isPowerOfTwo(int x) { return x > 0 && (x & (x - 1)) == 0; }`,
    cpp: `
{def}int countOnes(unsigned x) {
{init}    int count = 0;
{loop}    while (x) {
{drop}        x &= x - 1;
{loop}        count++;
{loop}    }
{done}    return count;
{def}}
{pow}bool isPowerOfTwo(unsigned x) { return x && !(x & (x - 1)); }`,
  },
  trace: (n) => {
    const r = new Recorder();
    const low = (x: number) => Math.log2(x & -x);
    const view = (rows: BitsVisual["rows"]): BitsVisual => ({
      kind: "bits",
      rows,
    });
    r.push({
      title: "Why x − 1 is special",
      kind: "idea",
      line: "def",
      text: `Subtracting 1 flips the lowest 1 bit to 0 and every 0 below it to 1. So x & (x − 1) is x with its lowest 1 erased. Start with ${n} = ${n.toString(2)}.`,
      visual: view([{ label: "x", value: n, marks: { [low(n)]: "active" } }]),
    });
    let x = n;
    let count = 0;
    while (x) {
      const lb = low(x);
      const next = x & (x - 1);
      const predict =
        count === 0
          ? ask(
              `x = ${x} (${x.toString(2)}). What is x & (x − 1)?`,
              `${next}`,
              [`${x - 1}`, `${x >> 1}`, `${x ^ 1}`].filter(
                (v) => v !== `${next}`,
              ),
              `x − 1 = ${(x - 1).toString(2)}. AND-ing erases only the lowest 1 (bit ${lb}): ${next}.`,
            )
          : undefined;
      r.push({
        title: `Erase bit ${lb}`,
        kind: "step",
        line: "drop",
        text: `x − 1 = ${x - 1}. x & (x − 1) = ${next}.`,
        visual: view([
          { label: "x", value: x, marks: { [lb]: "swap" } },
          { label: "x − 1", value: x - 1, marks: { [lb]: "compare" } },
          { label: "x & (x−1)", value: next },
        ]),
        predict,
      });
      x = next;
      count++;
      if (count >= 3 && x) {
        let rest = 0;
        for (let y = x; y; y &= y - 1) rest++;
        r.push({
          title: `${rest} more`,
          kind: "step",
          line: "loop",
          text: `The same step repeats for the remaining ${rest} bit${rest === 1 ? "" : "s"}.`,
          visual: view([{ label: "x", value: x }]),
        });
        count += rest;
        x = 0;
      }
    }
    r.push({
      title: `${count} one bit${count === 1 ? "" : "s"}`,
      kind: "step",
      line: "done",
      text: `The loop ran once per 1 bit, not once per bit position. ${n} has ${count} ones.`,
      visual: view([{ label: "n", value: n }]),
    });
    const pow = (n & (n - 1)) === 0;
    r.push({
      title: pow ? `${n} is a power of two` : `${n} is not a power of two`,
      kind: "result",
      line: "pow",
      text: `A power of two has exactly one 1 bit, so x & (x − 1) is 0 only for powers of two. ${n} & ${n - 1} = ${n & (n - 1)}.`,
      visual: view([
        { label: "x", value: n },
        { label: "x − 1", value: n - 1 },
        {
          label: "x & (x−1)",
          value: n & (n - 1),
          marks: pow ? {} : { [low(n & (n - 1))]: "found" },
        },
      ]),
    });
    return r.frames;
  },
  takeaways: [
    "x & (x − 1) clears the lowest set bit.",
    "Counting bits that way loops once per 1.",
    "x > 0 and x & (x − 1) == 0 means a power of two.",
  ],
  practice: ["Number of 1 Bits", "Power of Two", "Counting Bits"],
};
export default lesson;
