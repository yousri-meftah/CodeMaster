import type { Visual } from "../types";
import ArrayView from "./ArrayView";
import GraphView from "./GraphView";
import StackView from "./StackView";
import GrowthView from "./GrowthView";

export default function VisualStage({ visual }: { visual: Visual }) {
  switch (visual.kind) {
    case "array":
      return <ArrayView visual={visual} />;
    case "graph":
      return <GraphView visual={visual} />;
    case "stack":
      return <StackView visual={visual} />;
    case "growth":
      return <GrowthView visual={visual} />;
  }
}
