export function parseNumberList(text: string, { min = 2, max = 12, lo = 1, hi = 99 } = {}) {
  const parts = text
    .split(/[\s,]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < min || parts.length > max) {
    return { error: `Use between ${min} and ${max} numbers.` } as const;
  }
  const values = parts.map(Number);
  if (values.some((v) => !Number.isInteger(v) || v < lo || v > hi)) {
    return { error: `Whole numbers from ${lo} to ${hi} only.` } as const;
  }
  return { value: values } as const;
}

export const toItems = (values: number[]) => values.map((value, id) => ({ id, value }));
