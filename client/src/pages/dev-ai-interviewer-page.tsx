/**
 * Development-only preview of the AI interviewer (route registered only in `vite dev`).
 * - The orb in each state, with simulated voice levels.
 * - The real panel, connected to the agent behind the dev proxy (/agent -> VITE_AGENT_PROXY_TARGET).
 *   Pass ?token=<candidate token> to use a real interview session.
 */
import { useMemo } from "react";
import AiInterviewerPanel from "@/components/interviews/ai-interviewer/AiInterviewerPanel";
import VoiceOrb from "@/components/interviews/ai-interviewer/VoiceOrb";
import type { InterviewerState } from "@/components/interviews/ai-interviewer/voice-client";

const STATES: { state: InterviewerState; label: string }[] = [
  { state: "listening", label: "Listening" },
  { state: "user_speaking", label: "Candidate speaking" },
  { state: "thinking", label: "Thinking" },
  { state: "speaking", label: "Interviewer speaking" },
];

// Speech-like level: syllable bursts with pauses between words.
function simulatedLevel(t: number) {
  const syllable = Math.max(0, Math.sin(t * 9) * 0.6 + Math.sin(t * 23) * 0.25);
  const word = Math.sin(t * 1.7) > -0.3 ? 1 : 0.1;
  return Math.min(1, syllable * word * 0.9);
}

export default function DevAiInterviewerPage() {
  const token = useMemo(() => new URLSearchParams(window.location.search).get("token") ?? "good-token", []);
  const readSimulated = () => {
    const t = performance.now() / 1000;
    return { agent: simulatedLevel(t), mic: simulatedLevel(t + 1.3) };
  };

  return (
    <div className="mx-auto max-w-4xl space-y-10 py-6">
      <section className="space-y-4">
        <h1 className="font-headline text-2xl font-bold">AI interviewer preview</h1>
        <div className="grid grid-cols-2 gap-6 rounded-2xl border bg-slate-50 p-6 dark:bg-[#060e20] md:grid-cols-4">
          {STATES.map(({ state, label }) => (
            <div key={state} className="flex flex-col items-center gap-2">
              <VoiceOrb state={state} readLevels={readSimulated} size={128} />
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Live panel</h2>
        <div className="overflow-hidden rounded-2xl border">
          <AiInterviewerPanel token={token} languages={["en", "fr", "ar"]} />
        </div>
      </section>
    </div>
  );
}
