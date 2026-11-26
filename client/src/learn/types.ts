export type CodeLanguage = "python" | "javascript" | "java" | "cpp";

export const CODE_LANGUAGES: { id: CodeLanguage; label: string }[] = [
  { id: "python", label: "Python" },
  { id: "javascript", label: "JavaScript" },
  { id: "java", label: "Java" },
  { id: "cpp", label: "C++" },
];

export type CellMark = "active" | "compare" | "found" | "sorted" | "dim" | "pivot" | "swap";

export type ArrayItem = { id: number; value: number };

export type ArrayVisual = {
  kind: "array";
  mode: "cells" | "bars";
  items: ArrayItem[];
  marks?: Record<number, CellMark>;
  pointers?: { label: string; index: number; tone?: "primary" | "accent" | "muted" }[];
  range?: [number, number];
  buffer?: { items: (ArrayItem | null)[]; label: string };
  caption?: string;
};

export type GraphNodeState = "unseen" | "queued" | "current" | "done";

export type GraphVisual = {
  kind: "graph";
  nodes: { id: string; x: number; y: number }[];
  edges: [string, string][];
  nodeState: Record<string, GraphNodeState>;
  badges?: Record<string, string>;
  activeEdges?: string[];
  treeEdges?: string[];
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

export type Visual = ArrayVisual | GraphVisual | StackVisual | GrowthVisual;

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
  level: "Beginner" | "Intermediate";
  complexity: { time: string; space: string; note?: string };
  code: Record<CodeLanguage, string>;
  input: InputSpec<I>;
  trace: (input: I) => Frame[];
  takeaways: string[];
  practice: string[];
};

export type Chapter = {
  id: string;
  title: string;
  blurb: string;
  lessons: string[];
};
