import type { InputSpec } from "../types";

export type Op = { op: string; arg?: number };

/** Free-text input like "push 3, push 5, pop". */
export const opsInput = (
  label: string,
  verbs: { name: string; arg: boolean }[],
  defaultValue: Op[],
  presets: { label: string; value: Op[] }[],
  max = 10,
): InputSpec<Op[]> => ({
  label,
  hint: `Up to ${max} operations separated by commas: ${verbs.map((v) => (v.arg ? `${v.name} 7` : v.name)).join(", ")}. Numbers from 1 to 99.`,
  defaultValue,
  presets,
  format: (ops) =>
    ops
      .map((o) => (o.arg !== undefined ? `${o.op} ${o.arg}` : o.op))
      .join(", "),
  parse: (text) => {
    const parts = text
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (!parts.length) return { error: "Type at least one operation." };
    if (parts.length > max) return { error: `Use at most ${max} operations.` };
    const out: Op[] = [];
    for (const p of parts) {
      const [name, num, extra] = p.split(/\s+/);
      const verb = verbs.find((v) => v.name === name);
      if (!verb || extra !== undefined)
        return { error: `"${p}" is not a known operation.` };
      if (verb.arg) {
        const n = Number(num);
        if (!Number.isInteger(n) || n < 1 || n > 99)
          return { error: `"${p}" needs a number from 1 to 99.` };
        out.push({ op: name, arg: n });
      } else {
        if (num !== undefined) return { error: `"${name}" takes no number.` };
        out.push({ op: name });
      }
    }
    return { value: out };
  },
  freeText: true,
});

export const o = (op: string, arg?: number): Op =>
  arg === undefined ? { op } : { op, arg };

/** Comma separated lowercase words. */
export const wordsInput = (
  label: string,
  defaultValue: string[],
  presets: { label: string; value: string[] }[],
  opts: { min?: number; max?: number; unique?: boolean } = {},
): InputSpec<string[]> => {
  const { min = 2, max = 8 } = opts;
  return {
    label,
    hint: `${min} to ${max} short words (letters only, up to 6 each), separated by commas.`,
    defaultValue,
    presets,
    format: (w) => w.join(", "),
    parse: (text) => {
      let words = text
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (words.some((w) => !/^[a-z]{1,6}$/.test(w)))
        return { error: "Use letters only, up to 6 per word." };
      if (opts.unique) words = Array.from(new Set(words));
      if (words.length < min || words.length > max)
        return {
          error: `Use ${min} to ${max}${opts.unique ? " different" : ""} words.`,
        };
      return { value: words };
    },
    freeText: true,
  };
};

export const charSum = (s: string) =>
  Array.from(s).reduce((t, c) => t + c.charCodeAt(0), 0);
export const hashOf = (s: string, m: number) => charSum(s) % m;
export const hashDetail = (s: string, m: number) =>
  `sum of letter codes = ${charSum(s)}, ${charSum(s)} % ${m} = ${charSum(s) % m}`;
