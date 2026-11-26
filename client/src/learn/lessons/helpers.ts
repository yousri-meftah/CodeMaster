import type { CodeLanguage, Frame, InputSpec, Predict } from "../types";
import { parseNumberList } from "./parse";

export type Code = Record<CodeLanguage, string>;
export type Vars = { name: string; value: string }[];

/** Turns { a: 1, b: [2, 3] } into the variables panel format. */
export const vars = (o: Record<string, unknown>): Vars =>
  Object.entries(o).map(([name, v]) => ({
    name,
    value: Array.isArray(v)
      ? v.length
        ? `[${v.join(", ")}]`
        : "[]"
      : v === null
        ? "null"
        : String(v),
  }));

export const numberListInput = (
  label: string,
  defaultValue: number[],
  presets: { label: string; value: number[] }[],
  opts: {
    min?: number;
    max?: number;
    lo?: number;
    hi?: number;
    sorted?: boolean;
    unique?: boolean;
  } = {},
): InputSpec<number[]> => {
  const { min = 2, max = 10, lo = 1, hi = 99 } = opts;
  return {
    label,
    hint: `${min} to ${max} whole numbers from ${lo} to ${hi}, separated by commas${opts.sorted ? " (they are sorted for you)" : ""}.`,
    defaultValue,
    presets,
    format: (v) => v.join(", "),
    parse: (text) => {
      const r = parseNumberList(text, { min, max, lo, hi });
      if ("error" in r) return { error: r.error ?? "Invalid list" };
      let v = r.value as number[];
      if (opts.unique) v = Array.from(new Set(v));
      if (opts.sorted) v = [...v].sort((a, b) => a - b);
      if (v.length < min)
        return { error: `Use at least ${min} different numbers.` };
      return { value: v };
    },
    freeText: true,
  };
};

export const intInput = (
  label: string,
  defaultValue: number,
  lo: number,
  hi: number,
  presets: number[],
): InputSpec<number> => ({
  label,
  hint: `A whole number from ${lo} to ${hi}.`,
  defaultValue,
  presets: presets.map((p) => ({ label: `${p}`, value: p })),
  format: (n) => String(n),
  parse: (text) => {
    const n = Number(text.trim());
    return Number.isInteger(n) && n >= lo && n <= hi
      ? { value: n }
      : { error: `Pick a whole number from ${lo} to ${hi}.` };
  },
  freeText: true,
});

export const textInput = (
  label: string,
  hint: string,
  defaultValue: string,
  presets: { label: string; value: string }[],
  validate: (s: string) => string | null,
): InputSpec<string> => ({
  label,
  hint,
  defaultValue,
  presets,
  format: (s) => s,
  parse: (text) => {
    const s = text.trim();
    const err = validate(s);
    return err ? { error: err } : { value: s };
  },
  freeText: true,
});

/** Preset-only input (for graphs, trees, scenarios). */
export const presetInput = <T>(
  label: string,
  hint: string,
  presets: { label: string; value: T }[],
): InputSpec<T> => ({
  label,
  hint,
  defaultValue: presets[0].value,
  presets,
  format: (v) => presets.find((p) => p.value === v)?.label ?? presets[0].label,
  parse: () => ({ error: "Pick one of the options above." }),
  freeText: false,
});

/** Builds a multiple-choice question whose correct answer is not always in the same slot. */
export const ask = (
  question: string,
  correct: string,
  wrong: string[],
  explain: string,
  seed = 0,
): Predict => {
  const options = Array.from(
    new Set([correct, ...wrong.filter((w) => w !== correct)]),
  ).slice(0, 4);
  const shift = (seed + question.length) % options.length;
  const rotated = [...options.slice(shift), ...options.slice(0, shift)];
  return {
    question,
    options: rotated,
    answer: rotated.indexOf(correct),
    explain,
  };
};

/** Small helper to collect frames with less noise. */
export class Recorder {
  frames: Frame[] = [];
  private asked = 0;
  push(f: Frame) {
    this.frames.push(f);
    return this;
  }
  /** Attach a question only to the first `limit` opportunities. */
  maybeAsk(
    limit: number,
    make: () => Predict | undefined,
  ): Predict | undefined {
    if (this.asked >= limit) return undefined;
    const p = make();
    if (p) this.asked++;
    return p;
  }
}

export const isSorted = (a: number[]) =>
  a.every((v, i) => i === 0 || a[i - 1] <= v);
