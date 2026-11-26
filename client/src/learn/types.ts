export type CodeLanguage = "python" | "javascript" | "java" | "cpp";

export const CODE_LANGUAGES: { id: CodeLanguage; label: string }[] = [
  { id: "python", label: "Python" },
  { id: "javascript", label: "JavaScript" },
  { id: "java", label: "Java" },
  { id: "cpp", label: "C++" },
];

export type CellMark =
  | "active"
  | "compare"
  | "found"
  | "sorted"
  | "dim"
  | "pivot"
  | "swap";

export type ArrayItem = { id: number; value: number; label?: string };

export type ArrayVisual = {
  kind: "array";
  mode: "cells" | "bars";
  items: ArrayItem[];
  marks?: Record<number, CellMark>;
  pointers?: {
    label: string;
    index: number;
    tone?: "primary" | "accent" | "muted";
  }[];
  range?: [number, number];
  buffer?: { items: (ArrayItem | null)[]; label: string };
  caption?: string;
};

export type GraphNodeState = "unseen" | "queued" | "current" | "done";

export type GraphVisual = {
  kind: "graph";
  nodes: { id: string; x: number; y: number }[];
  edges: [string, string][];
  directed?: boolean;
  weights?: Record<string, number>;
  groups?: Record<string, number>;
  nodeState: Record<string, GraphNodeState>;
  badges?: Record<string, string>;
  activeEdges?: string[];
  treeEdges?: string[];
  /** Small labelled values shown under the graph (stack, queue, distances...). */
  side?: { label: string; value: string }[];
  caption?: string;
};

export type StackVisual = {
  kind: "stack";
  input: string;
  cursor: number;
  stack: string[];
  status?: "running" | "match" | "mismatch" | "valid" | "invalid";
  caption?: string;
};

export type GrowthVisual = {
  kind: "growth";
  n: number;
  series: { label: string; name: string; steps: number; highlight?: boolean }[];
  caption?: string;
};

export type ListVisual = {
  kind: "list";
  lists: {
    label?: string;
    nodes: { id: string; value: string }[];
    /** next pointer of node i, as an index into nodes or null; defaults to i + 1 */
    next?: (number | null)[];
    prev?: boolean;
    marks?: Record<number, CellMark>;
    pointers?: {
      label: string;
      index: number | null;
      tone?: "primary" | "accent" | "muted";
    }[];
    cycleTo?: number;
  }[];
  caption?: string;
};

export type TreeVisual = {
  kind: "tree";
  nodes: { id: string; label: string; x: number; y: number; sub?: string }[];
  edges: [string, string][];
  marks?: Record<string, CellMark>;
  edgeMarks?: Record<string, "active" | "path">;
  output?: { label: string; items: string[] };
  array?: { label: string; items: string[]; marks?: Record<number, CellMark> };
  height?: number;
  caption?: string;
};

export type GridVisual = {
  kind: "grid";
  cells: (string | number | null)[][];
  rowLabels?: string[];
  colLabels?: string[];
  marks?: Record<string, CellMark | "wall" | "path" | "queen">;
  arrows?: { from: [number, number]; to: [number, number] }[];
  title?: string;
  side?: { label: string; value: string }[];
  caption?: string;
};

export type BucketsVisual = {
  kind: "buckets";
  buckets: string[][];
  marks?: Record<number, CellMark>;
  itemMarks?: Record<string, CellMark>;
  incoming?: { key: string; detail: string };
  bits?: { bits: number[]; marks?: Record<number, CellMark> };
  caption?: string;
};

export type SequenceVisual = {
  kind: "sequence";
  mode: "stack" | "queue" | "deque" | "ring";
  items: { id: string | number; label: string }[];
  marks?: Record<number, CellMark>;
  capacity?: number;
  head?: number;
  tail?: number;
  incoming?: string;
  outgoing?: string;
  extra?: { label: string; items: string[] };
  caption?: string;
};

export type BitsVisual = {
  kind: "bits";
  rows: {
    label: string;
    value: number;
    width?: number;
    marks?: Record<number, CellMark>;
  }[];
  caption?: string;
};

export type Visual =
  | ArrayVisual
  | GraphVisual
  | StackVisual
  | GrowthVisual
  | ListVisual
  | TreeVisual
  | GridVisual
  | BucketsVisual
  | SequenceVisual
  | BitsVisual;

export type Predict = {
  question: string;
  options: string[];
  answer: number;
  explain: string;
};

export type Frame = {
  title: string;
  text: string;
  kind?: "idea" | "step" | "result";
  line?: string;
  visual: Visual;
  vars?: { name: string; value: string }[];
  predict?: Predict;
  note?: string;
};

export type InputSpec<I> = {
  label: string;
  hint: string;
  defaultValue: I;
  presets?: { label: string; value: I }[];
  format: (value: I) => string;
  parse: (text: string) => { value: I } | { error: string };
  freeText?: boolean;
};

export type Lesson<I = any> = {
  slug: string;
  chapter: string;
  title: string;
  tagline: string;
  minutes: number;
  level: "Beginner" | "Intermediate" | "Advanced";
  complexity: { time: string; space: string; note?: string };
  code: Record<CodeLanguage, string>;
  input: InputSpec<I>;
  trace: (input: I) => Frame[];
  takeaways: string[];
  practice: string[];
  /** Extra correctness check used by the lesson checker; returns an error message or null. */
  verify?: (input: I, frames: Frame[]) => string | null;
  /** Lesson-specific names for the colour legend. */
  legend?: Partial<Record<CellMark, string>>;
};

export type Chapter = {
  id: string;
  title: string;
  blurb: string;
  lessons: string[];
};
