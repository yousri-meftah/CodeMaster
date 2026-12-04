import { useQuery } from "@tanstack/react-query";
import { Bot, Loader2, User } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { interviewsAPI, type InterviewTranscriptTurn } from "@/services/api";

type Props = {
  interviewId: number;
  candidateId: number;
  className?: string;
};

/** The spoken conversation between the candidate and the AI interviewer. */
export default function AiTranscriptCard({ interviewId, candidateId, className }: Props) {
  const { data: turns = [], isLoading } = useQuery<InterviewTranscriptTurn[]>({
    queryKey: ["interview-candidate-transcript", interviewId, candidateId],
    queryFn: () => interviewsAPI.getCandidateTranscript(interviewId, candidateId),
    enabled: Number.isFinite(interviewId) && Number.isFinite(candidateId),
  });

  return (
    <Card className={className}>
      <CardHeader className="border-b bg-card/60">
        <CardTitle>AI Interview Conversation</CardTitle>
        <CardDescription>What the candidate and the AI interviewer said, in order.</CardDescription>
      </CardHeader>
      <CardContent className="p-6">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading conversation...
          </div>
        ) : turns.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-sm text-muted-foreground">
            The candidate hasn't talked with the AI interviewer.
          </div>
        ) : (
          <ScrollArea className="h-96 pr-4">
            <ol className="space-y-3">
              {turns.map((turn) => {
                const isCandidate = turn.role === "candidate";
                return (
                  <li key={turn.id} className={`flex gap-3 ${isCandidate ? "flex-row-reverse" : ""}`}>
                    <span
                      className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        isCandidate ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                      }`}
                    >
                      {isCandidate ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                    </span>
                    <div className={`max-w-[80%] ${isCandidate ? "text-right" : ""}`}>
                      <p
                        dir={turn.language === "ar" ? "rtl" : "ltr"}
                        className={`rounded-2xl px-4 py-2 text-sm leading-relaxed ${
                          isCandidate ? "bg-indigo-500/10" : "bg-emerald-500/10"
                        }`}
                      >
                        {turn.text}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {isCandidate ? "Candidate" : "AI interviewer"}
                        {turn.created_at ? ` · ${new Date(turn.created_at).toLocaleTimeString()}` : ""}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
