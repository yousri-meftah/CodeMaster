import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Headphones, Loader2, Mic, MicOff, PhoneOff, RotateCcw, Sparkles, Timer } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import VoiceOrb from "./VoiceOrb";
import { LANGUAGE_LABELS } from "./config";
import {
  InterviewVoiceClient,
  readLevel,
  type InterviewerLanguage,
  type InterviewerState,
  type VoiceClientError,
} from "./voice-client";

export type FinishReason = "agent_closed" | "candidate_ended" | "time_up";

type Phase = "lobby" | "live" | "dropped" | "finishing";

const STATE_LABELS: Partial<Record<InterviewerState, string>> = {
  connecting: "Connecting",
  listening: "Listening",
  user_speaking: "You're speaking",
  thinking: "Thinking",
  speaking: "Interviewer speaking",
};

const ERROR_MESSAGES: Record<VoiceClientError, string> = {
  busy: "The AI interviewer is busy with other candidates. Try again in a minute.",
  not_allowed: "The AI interviewer isn't available for this interview session.",
  language_not_allowed: "This language isn't enabled for this interview.",
  backend_unavailable: "The AI interviewer can't reach the interview server right now. Try again in a minute.",
  microphone: "We couldn't use your microphone. Allow microphone access in your browser, then try again.",
  connection: "The connection to the AI interviewer was lost.",
};

// After the clock runs out, give the interviewer's goodbye this long before finishing anyway.
const TIME_UP_GRACE_MS = 30_000;

type Props = {
  token: string;
  title: string;
  role: string;
  topics: string[];
  languages: InterviewerLanguage[];
  durationMinutes: number;
  expiresAt?: string | null;
  /** Override for the dev preview. */
  agentUrl?: string;
  /** Submit the interview. Called once. */
  onFinish: (reason: FinishReason) => Promise<void>;
  onEvent?: (eventType: string, meta?: Record<string, unknown>) => void;
};

function formatClock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** The candidate's side of an AI interview: a full-screen voice call with the AI interviewer. */
export default function AiInterviewCall({
  token,
  title,
  role,
  topics,
  languages,
  durationMinutes,
  expiresAt,
  agentUrl,
  onFinish,
  onEvent,
}: Props) {
  const [phase, setPhase] = useState<Phase>("lobby");
  const [state, setState] = useState<InterviewerState>("idle");
  const [language, setLanguage] = useState<InterviewerLanguage>(languages[0] ?? "en");
  const [caption, setCaption] = useState("");
  const [lastCandidateLine, setLastCandidateLine] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const clientRef = useRef<InterviewVoiceClient | null>(null);
  const finishingRef = useRef(false);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const scratch = useMemo(() => new Float32Array(512), []);

  const remainingMs = expiresAt ? new Date(expiresAt).getTime() - now : null;
  const isRtl = language === "ar";

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => () => void clientRef.current?.disconnect(), []);

  const finish = useCallback(async (reason: FinishReason) => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setPhase("finishing");
    const client = clientRef.current;
    if (client && reason === "agent_closed") {
      // Let the interviewer's goodbye finish playing.
      const deadline = Date.now() + 15_000;
      while (client.pendingPlaybackMs() > 0 && Date.now() < deadline) {
        await new Promise((resolve) => window.setTimeout(resolve, 250));
      }
    }
    clientRef.current = null;
    await client?.disconnect();
    onEventRef.current?.("ai_interview_finished", { reason });
    try {
      await onFinishRef.current(reason);
    } catch {
      finishingRef.current = false;
      setPhase("dropped");
      setError("We couldn't submit your interview. Check your connection and press Finish again.");
    }
  }, []);

  useEffect(() => {
    if (remainingMs !== null && remainingMs < -TIME_UP_GRACE_MS && !finishingRef.current) {
      void finish("time_up");
    }
  }, [finish, remainingMs]);

  const connect = useCallback(async () => {
    setError(null);
    setCaption("");
    setMuted(false);
    setPhase("live");
    const client = new InterviewVoiceClient(
      { token, language, url: agentUrl },
      {
        onState: (next) => {
          if (clientRef.current !== client) return;
          if (next === "ended" || next === "error") {
            if (!finishingRef.current) setPhase("dropped");
            setState(next);
            return;
          }
          setState(next);
          if (next === "user_speaking") setCaption("");
        },
        onCaption: (text) => setCaption((previous) => (previous ? `${previous} ${text}` : text)),
        onTranscript: (entry) => {
          if (entry.role === "candidate") setLastCandidateLine(entry.text);
        },
        onError: (code, detail) => {
          setError(ERROR_MESSAGES[code] ?? ERROR_MESSAGES.connection);
          onEventRef.current?.("ai_interviewer_error", { code, detail });
        },
        onInterviewEnded: () => void finish("agent_closed"),
      },
    );
    clientRef.current = client;
    onEventRef.current?.("ai_interviewer_started", { language });
    await client.connect();
  }, [agentUrl, finish, language, token]);

  const toggleMute = useCallback(() => {
    const client = clientRef.current;
    if (!client) return;
    client.setMuted(!client.isMuted);
    setMuted(client.isMuted);
  }, []);

  const readLevels = useCallback(() => {
    const client = clientRef.current;
    return {
      agent: readLevel(client?.agentAnalyser ?? null, scratch),
      mic: muted ? 0 : readLevel(client?.micAnalyser ?? null, scratch),
    };
  }, [muted, scratch]);

  const lowTime = remainingMs !== null && remainingMs < 2 * 60_000;
  const orbState: InterviewerState = phase === "live" ? state : "idle";

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#050b18] text-[#dee5ff]">
      {/* Ambient light */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[38%] h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/[0.07] blur-3xl" />
        <div className="absolute -left-40 bottom-0 h-[420px] w-[420px] rounded-full bg-indigo-500/[0.08] blur-3xl" />
        <div className="absolute -right-40 top-0 h-[420px] w-[420px] rounded-full bg-sky-500/[0.06] blur-3xl" />
      </div>

      {/* Top bar */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-6 py-5 sm:px-10">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-emerald-300/80">AI interview</p>
          <h1 className="truncate font-headline text-lg font-semibold text-white sm:text-xl">{title}</h1>
          {role && <p className="truncate text-sm text-[#a3aac4]">{role}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {phase !== "lobby" && (
            <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#a3aac4] sm:inline">
              {LANGUAGE_LABELS[language].native}
            </span>
          )}
          <span
            className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-sm font-semibold ${
              lowTime ? "border-rose-400/40 bg-rose-500/10 text-rose-200" : "border-white/10 bg-white/5 text-white"
            }`}
            aria-label="Time left"
          >
            <Timer className="h-4 w-4" />
            {remainingMs === null ? `${durationMinutes}:00` : formatClock(remainingMs)}
          </span>
        </div>
      </header>

      {/* Stage */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-10">
        <VoiceOrb state={orbState} readLevels={readLevels} size={phase === "lobby" ? 220 : 300} />

        {phase === "lobby" && (
          <div className="mt-8 w-full max-w-xl text-center">
            <h2 className="font-headline text-2xl font-bold text-white sm:text-3xl">Ready when you are</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#a3aac4]">
              This is a spoken conversation of about {durationMinutes} minutes with an AI interviewer. Speak naturally;
              it waits for you to finish before it answers.
            </p>

            {topics.length > 0 && (
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {topics.map((topic) => (
                  <span key={topic} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-[#dee5ff]">
                    {topic}
                  </span>
                ))}
              </div>
            )}

            {languages.length > 1 && (
              <div className="mt-7">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#a3aac4]">Interview language</p>
                <div className="inline-flex rounded-full border border-white/10 bg-white/5 p-1" role="radiogroup" aria-label="Interview language">
                  {languages.map((code) => (
                    <button
                      key={code}
                      type="button"
                      role="radio"
                      aria-checked={language === code}
                      onClick={() => setLanguage(code)}
                      className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                        language === code ? "bg-emerald-300 text-[#06281a]" : "text-[#dee5ff] hover:bg-white/10"
                      }`}
                    >
                      {LANGUAGE_LABELS[code].native}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => void connect()}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald-300 px-8 py-3.5 text-base font-bold text-[#06281a] shadow-[0_0_40px_rgba(105,246,184,0.35)] transition hover:bg-emerald-200"
            >
              <Mic className="h-5 w-5" />
              Start interview
            </button>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#a3aac4]">
              <Headphones className="h-3.5 w-3.5" /> Use headphones in a quiet room. Your browser will ask for the microphone.
            </p>
            {error && <p className="mt-4 text-sm font-medium text-rose-300">{error}</p>}
          </div>
        )}

        {phase === "live" && (
          <div className="mt-8 flex w-full max-w-3xl flex-col items-center text-center">
            <p className="flex h-5 items-center gap-2 text-[11px] font-bold uppercase tracking-[0.28em] text-[#a3aac4]">
              {(state === "connecting" || state === "thinking") && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {muted ? "Microphone muted" : STATE_LABELS[state] ?? ""}
            </p>
            <p
              dir={isRtl ? "rtl" : "ltr"}
              aria-live="polite"
              className="mt-5 min-h-[6rem] text-xl font-medium leading-relaxed text-white sm:text-2xl"
            >
              {caption ||
                (state === "user_speaking" || state === "thinking"
                  ? ""
                  : state === "connecting"
                    ? "Connecting you to the interviewer…"
                    : "")}
            </p>
            {lastCandidateLine && (state === "thinking" || state === "user_speaking") && (
              <p dir={isRtl ? "rtl" : "ltr"} className="mt-2 max-w-2xl text-sm italic text-indigo-200/70">
                “{lastCandidateLine}”
              </p>
            )}
          </div>
        )}

        {phase === "dropped" && (
          <div className="mt-8 max-w-md text-center">
            <h2 className="font-headline text-xl font-semibold text-white">The call was interrupted</h2>
            <p className="mt-2 text-sm text-[#a3aac4]">
              {error ?? "Rejoin to continue where you left off. Your conversation so far is saved."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => void connect()}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-300 px-6 py-2.5 text-sm font-bold text-[#06281a] hover:bg-emerald-200"
              >
                <RotateCcw className="h-4 w-4" /> Rejoin
              </button>
              <button
                type="button"
                onClick={() => setConfirmEnd(true)}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Finish interview
              </button>
            </div>
          </div>
        )}

        {phase === "finishing" && (
          <div className="mt-8 flex items-center gap-2 text-sm text-[#a3aac4]">
            <Loader2 className="h-4 w-4 animate-spin" /> Wrapping up your interview…
          </div>
        )}
      </main>

      {/* Controls */}
      {phase === "live" && (
        <footer className="relative z-10 flex items-center justify-center gap-4 pb-10">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute microphone" : "Mute microphone"}
            title={muted ? "Unmute" : "Mute"}
            className={`flex h-14 w-14 items-center justify-center rounded-full border transition ${
              muted ? "border-rose-400/50 bg-rose-500/20 text-rose-100" : "border-white/15 bg-white/10 text-white hover:bg-white/15"
            }`}
          >
            {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
          </button>
          <button
            type="button"
            onClick={() => setConfirmEnd(true)}
            className="flex h-14 items-center gap-2 rounded-full bg-rose-500 px-6 font-semibold text-white transition hover:bg-rose-600"
          >
            <PhoneOff className="h-5 w-5" /> End interview
          </button>
        </footer>
      )}

      {phase === "lobby" && (
        <footer className="relative z-10 flex items-center justify-center gap-1.5 pb-6 text-[11px] text-[#a3aac4]/70">
          <Sparkles className="h-3 w-3" /> The conversation is transcribed and shared with the recruiter.
        </footer>
      )}

      <AlertDialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End the interview?</AlertDialogTitle>
            <AlertDialogDescription>
              Your answers so far are sent to the recruiter. You can't rejoin after ending.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep talking</AlertDialogCancel>
            <AlertDialogAction className="bg-rose-600 hover:bg-rose-700" onClick={() => void finish("candidate_ended")}>
              End interview
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
