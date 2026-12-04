import { Loader2, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AiInterviewEvaluation } from "@/services/api";

const SCORE_LABELS = ["", "Very weak", "Weak", "Acceptable", "Strong", "Excellent"];

function ScoreDots({ score }: { score: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${score} out of 5`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <span
          key={value}
          className={`h-2 w-5 rounded-full ${value <= score ? (score >= 4 ? "bg-emerald-500" : score === 3 ? "bg-amber-400" : "bg-rose-500") : "bg-muted"}`}
        />
      ))}
    </span>
  );
}

type Props = {
  evaluation?: AiInterviewEvaluation | null;
  evaluatedAt?: string | null;
  submitted: boolean;
  className?: string;
};

/** The AI interviewer's written evaluation of an AI interview. Guidance for the recruiter, not a decision. */
export default function AiEvaluationCard({ evaluation, evaluatedAt, submitted, className }: Props) {
  return (
    <Card className={className}>
      <CardHeader className="border-b bg-card/60">
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" /> AI Evaluation
        </CardTitle>
        <CardDescription>
          Written by the AI from the conversation. Use it as guidance and check the transcript before deciding.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 p-6">
        {!evaluation ? (
          <div className="flex items-center gap-2 rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
            {submitted ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                The evaluation is written a minute or two after the interview ends. Refresh the page shortly. If the candidate
                barely spoke, there is no evaluation.
              </>
            ) : (
              "The evaluation appears here after the candidate finishes the interview."
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Overall</p>
                <p className="mt-1 text-4xl font-black">
                  {evaluation.overall_score}
                  <span className="text-lg font-semibold text-muted-foreground">/5</span>
                </p>
                <p className="text-sm text-muted-foreground">{SCORE_LABELS[evaluation.overall_score]}</p>
              </div>
              <p className="min-w-[16rem] flex-1 text-sm leading-relaxed">{evaluation.summary}</p>
            </div>

            {evaluation.topics.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">By topic</p>
                {evaluation.topics.map((topic) => (
                  <div key={topic.topic} className="rounded-xl border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="font-medium">{topic.topic}</p>
                      <span className="flex items-center gap-2 text-xs text-muted-foreground">
                        <ScoreDots score={topic.score} /> {topic.score}/5
                      </span>
                    </div>
                    {topic.comment && <p className="mt-1.5 text-sm text-muted-foreground">{topic.comment}</p>}
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border bg-emerald-500/5 p-4">
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><ThumbsUp className="h-4 w-4 text-emerald-600" /> Strengths</p>
                {evaluation.strengths.length ? (
                  <ul className="list-disc space-y-1 pl-5 text-sm">{evaluation.strengths.map((item) => <li key={item}>{item}</li>)}</ul>
                ) : (
                  <p className="text-sm text-muted-foreground">None noted.</p>
                )}
              </div>
              <div className="rounded-xl border bg-rose-500/5 p-4">
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><ThumbsDown className="h-4 w-4 text-rose-600" /> Weaknesses</p>
                {evaluation.weaknesses.length ? (
                  <ul className="list-disc space-y-1 pl-5 text-sm">{evaluation.weaknesses.map((item) => <li key={item}>{item}</li>)}</ul>
                ) : (
                  <p className="text-sm text-muted-foreground">None noted.</p>
                )}
              </div>
            </div>
            {evaluatedAt && <p className="text-xs text-muted-foreground">Written {new Date(evaluatedAt).toLocaleString()}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}
