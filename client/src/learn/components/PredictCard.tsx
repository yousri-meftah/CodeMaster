import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import type { Predict } from "../types";

type Props = { predict: Predict; choice: number | undefined; onChoose: (index: number) => void };

export default function PredictCard({ predict, choice, onChoose }: Props) {
  const answered = choice !== undefined;
  const correct = choice === predict.answer;
  return (
    <div className="rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 p-4">
      <div className="mb-3 flex items-start gap-2">
        <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Predict first</p>
          <p className="text-sm font-medium">{predict.question}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {predict.options.map((option, index) => {
          const isAnswer = index === predict.answer;
          const isChoice = index === choice;
          const state = !answered
            ? "border-border bg-card hover:border-primary hover:bg-primary/10"
            : isAnswer
              ? "border-emerald-500 bg-emerald-500/15"
              : isChoice
                ? "border-rose-500 bg-rose-500/10"
                : "border-border bg-card opacity-50";
          return (
            <button
              key={option}
              disabled={answered}
              onClick={() => onChoose(index)}
              className={`rounded-lg border-2 px-3 py-1.5 text-sm font-semibold transition-all ${state}`}
            >
              {option}
            </button>
          );
        })}
      </div>
      {answered && (
        <p className={`mt-3 flex items-start gap-2 text-sm ${correct ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
          {correct ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>
            <strong>{correct ? "Right. " : "Not quite. "}</strong>
            <span className="text-foreground/80">{predict.explain}</span>
          </span>
        </p>
      )}
    </div>
  );
}
