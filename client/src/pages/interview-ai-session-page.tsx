import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Redirect, useLocation } from "wouter";
import { Loader2 } from "lucide-react";
import AiInterviewCall, { type FinishReason } from "@/components/interviews/ai-interviewer/AiInterviewCall";
import { aiInterviewConfig, interviewMode } from "@/components/interviews/ai-interviewer/config";
import { queryClient } from "@/lib/queryClient";
import { getActiveInterviewToken, interviewSessionAPI, type CandidateSession } from "@/services/api";

const getToken = () => {
  const fromUrl = new URLSearchParams(window.location.search).get("token");
  return fromUrl || getActiveInterviewToken();
};

/** A candidate's AI interview: a full-screen voice call, no code editor. */
const InterviewAiSessionPage = () => {
  const [, setLocation] = useLocation();
  const token = useMemo(getToken, []);
  const submittedRef = useRef(false);

  const sessionQuery = useQuery<CandidateSession>({
    queryKey: ["candidate-session-active", token],
    queryFn: () => interviewSessionAPI.getSession(token),
    enabled: Boolean(token),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const session = sessionQuery.data;

  useEffect(() => {
    if (!session) return;
    if (session.status !== "started") {
      sessionStorage.removeItem("interview_active_token");
      setLocation(`/challenge?token=${encodeURIComponent(token)}`);
    } else if (interviewMode(session.settings) !== "ai") {
      setLocation("/challenge/session");
    } else {
      sessionStorage.setItem("interview_active_token", token);
    }
  }, [session, setLocation, token]);

  // Leaving the page ends the interview, like the coding session.
  useEffect(() => {
    if (session?.status !== "started") return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "Leaving will end your interview.";
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [session?.status]);

  const logEvent = useCallback(
    (eventType: string, meta?: Record<string, unknown>) => {
      void interviewSessionAPI.log({ token, event_type: eventType, meta }).catch(() => undefined);
    },
    [token],
  );

  const finish = useCallback(
    async (_reason: FinishReason) => {
      if (submittedRef.current) return;
      try {
        await interviewSessionAPI.submit(token);
      } catch (error) {
        // Already submitted or expired is fine: the interview is over either way.
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status !== 409 && status !== 410) throw error;
      }
      submittedRef.current = true;
      sessionStorage.removeItem("interview_active_token");
      await queryClient.invalidateQueries({ queryKey: ["candidate-session-active", token] });
      setLocation("/challenge/thank-you");
    },
    [setLocation, token],
  );

  if (!token) return <Redirect to="/challenge" />;

  if (sessionQuery.isError) {
    return <Redirect to={`/challenge?token=${encodeURIComponent(token)}`} />;
  }

  if (!session || session.status !== "started" || interviewMode(session.settings) !== "ai") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050b18] text-[#a3aac4]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading your interview…
      </div>
    );
  }

  const ai = aiInterviewConfig(session.settings);
  return (
    <AiInterviewCall
      token={token}
      title={session.title}
      role={ai.role}
      topics={ai.topics}
      languages={ai.languages}
      durationMinutes={session.duration_minutes}
      expiresAt={session.expires_at}
      onFinish={finish}
      onEvent={logEvent}
    />
  );
};

export default InterviewAiSessionPage;
