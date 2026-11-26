import type { CellMark } from "../types";

export const markClasses: Record<CellMark, string> = {
  active: "border-primary bg-primary/15 text-foreground ring-2 ring-primary/40",
  compare:
    "border-amber-500 bg-amber-500/15 text-foreground ring-2 ring-amber-500/30",
  found:
    "border-emerald-500 bg-emerald-500/20 text-foreground ring-2 ring-emerald-500/40",
  sorted: "border-emerald-500/50 bg-emerald-500/10 text-foreground",
  pivot:
    "border-violet-500 bg-violet-500/15 text-foreground ring-2 ring-violet-500/30",
  swap: "border-rose-500 bg-rose-500/15 text-foreground ring-2 ring-rose-500/30",
  dim: "border-border bg-muted/40 text-muted-foreground opacity-40",
};

export const barClasses: Record<CellMark | "none", string> = {
  none: "bg-foreground/20",
  active: "bg-primary",
  compare: "bg-amber-500",
  found: "bg-emerald-500",
  sorted: "bg-emerald-500/60",
  pivot: "bg-violet-500",
  swap: "bg-rose-500",
  dim: "bg-foreground/10",
};

export const legend: { mark: CellMark; label: string }[] = [
  { mark: "active", label: "Looking at" },
  { mark: "compare", label: "Comparing" },
  { mark: "swap", label: "Moving" },
  { mark: "found", label: "Found / placed" },
  { mark: "sorted", label: "Settled" },
  { mark: "pivot", label: "Pivot" },
];
