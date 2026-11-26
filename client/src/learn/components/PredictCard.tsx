import { CheckCircle2, HelpCircle, SkipForward, XCircle } from "lucide-react";
import type { Predict } from "../types";

type Props = {
  predict: Predict;
  choice: number | undefined;
  onChoose: (index: number) => void;
  waiting?: boolean;
};

/** choice === -1 means the learner chose to skip and just see the answer. */
export default function PredictCard({ predict, choice, onChoose, waiting }: Props) {
  const answered = choice !== undefined;
  const skipped = choice === -1;
  const correct = choice === predict.answer;
  return (
    <div
      className={`rounded-xl border-2 border-dashed p-3 transition-colors sm:p-4 ${
        waiting ? "animate-pulse border-primary bg-primary/10" : "border-primary/40 bg-primary/5"
      }`}
    >
      <div className="mb-3 flex items-start gap-2">
        <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Your turn: predict</p>
          <p className="text-sm font-medium">{predict.question}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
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
        {!answered && (
          <button
            onClick={() => onChoose(-1)}
            className="ml-auto flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <SkipForward className="h-3.5 w-3.5" /> Show me
          </button>
        )}
      </div>
      {answered && (
        <p
          className={`mt-3 flex items-start gap-2 text-sm ${
            skipped ? "text-foreground" : correct ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"
          }`}
        >
          {correct ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : skipped ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>
            <strong>{skipped ? `Answer: ${predict.options[predict.answer]}. ` : correct ? "Right. " : "Not quite. "}</strong>
            <span className="text-foreground/80">{predict.explain}</span>
          </span>
        </p>
      )}
    </div>
  );
}
