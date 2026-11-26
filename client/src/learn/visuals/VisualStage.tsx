import type { Visual } from "../types";
import ArrayView from "./ArrayView";
import GraphView from "./GraphView";
import StackView from "./StackView";
import GrowthView from "./GrowthView";
import ListView from "./ListView";
import TreeView from "./TreeView";
import GridView from "./GridView";
import BucketsView from "./BucketsView";
import SequenceView from "./SequenceView";
import BitsView from "./BitsView";

export default function VisualStage({ visual }: { visual: Visual }) {
  if (!visual.caption) return <Inner visual={visual} />;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <Inner visual={visual} />
      <p className="max-w-full rounded-md bg-muted/60 px-3 py-1.5 text-center font-mono text-xs text-muted-foreground">
        {visual.caption}
      </p>
    </div>
  );
}

function Inner({ visual }: { visual: Visual }) {
  switch (visual.kind) {
    case "array":
      return <ArrayView visual={visual} />;
    case "graph":
      return <GraphView visual={visual} />;
    case "stack":
      return <StackView visual={visual} />;
    case "growth":
      return <GrowthView visual={visual} />;
    case "list":
      return <ListView visual={visual} />;
    case "tree":
      return <TreeView visual={visual} />;
    case "grid":
      return <GridView visual={visual} />;
    case "buckets":
      return <BucketsView visual={visual} />;
    case "sequence":
      return <SequenceView visual={visual} />;
    case "bits":
      return <BitsView visual={visual} />;
  }
}
