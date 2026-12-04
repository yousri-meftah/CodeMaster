import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bot, ChevronDown, ChevronUp, Headphones, Loader2, Mic, MicOff, PhoneOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import VoiceOrb from "./VoiceOrb";
import {
  InterviewVoiceClient,
  readLevel,
  type InterviewerLanguage,
  type InterviewerState,
  type TranscriptEntry,
  type VoiceClientError,
} from "./voice-client";

const LANGUAGE_LABELS: Record<InterviewerLanguage, { label: string; native: string }> = {
  en: { label: "English", native: "English" },
  fr: { label: "French", native: "Français" },
  ar: { label: "Arabic", native: "العربية" },
};

const STATE_LABELS: Partial<Record<InterviewerState, string>> = {
  connecting: "Connecting…",
  listening: "Listening",
  user_speaking: "You're speaking",
  thinking: "Thinking…",
  speaking: "Interviewer speaking",
  ended: "Conversation ended",
};

const ERROR_MESSAGES: Record<VoiceClientError, string> = {
  busy: "The AI interviewer is busy with other candidates. Try again in a minute.",
  not_allowed: "The AI interviewer isn't available for this interview session.",
  language_not_allowed: "This language isn't enabled for this interview.",
  backend_unavailable: "The AI interviewer can't reach the interview server right now.",
  microphone: "We couldn't use your microphone. Check your browser's permission.",
  connection: "The connection to the AI interviewer was lost.",
};

type Props = {
  token: string;
  languages: InterviewerLanguage[];
  /** The session's recording stream, reused so the browser doesn't ask twice. */
  getMicStream?: () => MediaStream | null;
  /** Optional override, used by the dev preview. */
  agentUrl?: string;
  onEvent?: (eventType: string, meta?: Record<string, unknown>) => void;
};

export default function AiInterviewerPanel({ token, languages, getMicStream, agentUrl, onEvent }: Props) {
  const [state, setState] = useState<InterviewerState>("idle");
  const [language, setLanguage] = useState<InterviewerLanguage>(languages[0] ?? "en");
  const [caption, setCaption] = useState("");
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const clientRef = useRef<InterviewVoiceClient | null>(null);
  const scratch = useMemo(() => new Float32Array(512), []);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const live = state !== "idle" && state !== "ended" && state !== "error";

  useEffect(() => () => void clientRef.current?.disconnect(), []);

  const start = useCallback(async () => {
    setError(null);
    setCaption("");
    setMuted(false);
    const client = new InterviewVoiceClient(
      { token, language, url: agentUrl, stream: getMicStream?.() ?? null },
      {
        onState: (next) => {
          setState(next);
          if (next === "user_speaking" || next === "thinking") setCaption("");
        },
        onCaption: (text) => setCaption((previous) => (previous ? `${previous} ${text}` : text)),
        onTranscript: (entry) => setTranscript((previous) => [...previous, entry]),
        onError: (code, detail) => {
          setError(ERROR_MESSAGES[code] ?? ERROR_MESSAGES.connection);
          onEventRef.current?.("ai_interviewer_error", { code, detail });
        },
      },
    );
    clientRef.current = client;
    onEventRef.current?.("ai_interviewer_started", { language });
    await client.connect();
  }, [agentUrl, getMicStream, language, token]);

  const stop = useCallback(async () => {
    await clientRef.current?.disconnect();
    clientRef.current = null;
    onEventRef.current?.("ai_interviewer_ended");
  }, []);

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

  const isRtl = language === "ar";

  return (
    <div className="border-b border-slate-200 bg-gradient-to-br from-slate-50 to-emerald-50/40 dark:border-white/10 dark:from-[#0b1730] dark:to-[#0d2230]">
      <div className="flex items-center gap-4 px-5 py-3">
        <VoiceOrb state={state} readLevels={readLevels} size={live ? 96 : 72} />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Bot className="h-3.5 w-3.5 text-emerald-600 dark:text-[#69f6b8]" />
            <span className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500 dark:text-[#a3aac4]">
              AI interviewer
            </span>
            {live && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-[#dee5ff]">
                {state === "connecting" && <Loader2 className="h-3 w-3 animate-spin" />}
                {STATE_LABELS[state]}
              </span>
            )}
          </div>

          {!live && (
            <div className="mt-2 space-y-2">
              <p className="text-xs text-slate-600 dark:text-[#a3aac4]">
                Talk through your solution out loud. The interviewer listens, asks questions and follows your code.
              </p>
              {languages.length > 1 && (
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Interview language">
                  {languages.map((code) => (
                    <button
                      key={code}
                      type="button"
                      role="radio"
                      aria-checked={language === code}
                      onClick={() => setLanguage(code)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        language === code
                          ? "border-emerald-500 bg-emerald-500 text-white dark:border-[#69f6b8] dark:bg-[#69f6b8] dark:text-[#06281a]"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-[#dee5ff] dark:hover:bg-white/10"
                      }`}
                    >
                      {LANGUAGE_LABELS[code].native}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-3">
                <Button size="sm" onClick={() => void start()} className="h-8 gap-1.5">
                  <Mic className="h-3.5 w-3.5" />
                  {state === "ended" || state === "error" ? "Talk again" : "Start talking"}
                </Button>
                <span className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-[#a3aac4]">
                  <Headphones className="h-3.5 w-3.5" /> Headphones work best
                </span>
              </div>
              {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-300">{error}</p>}
            </div>
          )}

          {live && (
            <p
              dir={isRtl ? "rtl" : "ltr"}
              className="mt-1.5 line-clamp-3 min-h-[2.5rem] text-sm leading-snug text-slate-800 dark:text-[#dee5ff]"
              aria-live="polite"
            >
              {caption || (state === "listening" ? "Go ahead, I'm listening." : "")}
            </p>
          )}
        </div>

        {live && (
          <div className="flex shrink-0 flex-col gap-2">
            <Button
              size="icon"
              variant={muted ? "destructive" : "outline"}
              className="h-9 w-9 rounded-full"
              onClick={toggleMute}
              aria-label={muted ? "Unmute microphone" : "Mute microphone"}
              title={muted ? "Unmute" : "Mute"}
            >
              {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="h-9 w-9 rounded-full text-rose-600 hover:text-rose-700 dark:text-rose-300"
              onClick={() => void stop()}
              aria-label="End conversation"
              title="End conversation"
            >
              <PhoneOff className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {transcript.length > 0 && (
        <div className="border-t border-slate-200/70 px-5 dark:border-white/5">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="flex w-full items-center justify-between py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-[#a3aac4]"
          >
            Conversation ({transcript.length})
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          {expanded && (
            <div className="max-h-48 space-y-2 overflow-y-auto pb-3" dir={isRtl ? "rtl" : "ltr"}>
              {transcript.map((entry, index) => (
                <div key={index} className={`flex ${entry.role === "candidate" ? "justify-end" : "justify-start"}`}>
                  <p
                    className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-xs leading-relaxed ${
                      entry.role === "candidate"
                        ? "bg-indigo-500/10 text-slate-800 dark:bg-indigo-400/15 dark:text-[#dee5ff]"
                        : "bg-emerald-500/10 text-slate-800 dark:bg-[#69f6b8]/10 dark:text-[#dee5ff]"
                    }`}
                  >
                    {entry.text}
                    {entry.interrupted && <span className="opacity-60"> …</span>}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function aiInterviewerConfig(settings: Record<string, unknown> | undefined): {
  enabled: boolean;
  languages: InterviewerLanguage[];
} {
  const raw = (settings?.ai_interviewer ?? {}) as { enabled?: unknown; languages?: unknown };
  const allowed: InterviewerLanguage[] = ["en", "fr", "ar"];
  const languages = Array.isArray(raw.languages)
    ? (raw.languages.filter((code) => allowed.includes(code as InterviewerLanguage)) as InterviewerLanguage[])
    : allowed;
  return { enabled: raw.enabled === true, languages: languages.length ? languages : allowed };
}
