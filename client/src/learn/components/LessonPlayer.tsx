import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import type { CodeLanguage, Frame, Lesson } from "../types";
import VisualStage from "../visuals/VisualStage";
import { legend, markClasses } from "../visuals/tones";
import CodePanel from "./CodePanel";
import PredictCard from "./PredictCard";
import InputPanel from "./InputPanel";
import { saveProgress } from "../progress";

const SPEEDS = [
  { label: "0.5×", ms: 3200 },
  { label: "1×", ms: 1800 },
  { label: "2×", ms: 900 },
];

const kindLabel: Record<
  NonNullable<Frame["kind"]>,
  { label: string; cls: string }
> = {
  idea: {
    label: "Idea",
    cls: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  },
  step: { label: "Step", cls: "bg-primary/15 text-primary" },
  result: {
    label: "Result",
    cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
};

type Tab = "code" | "state" | "input";

export default function LessonPlayer<I>({ lesson }: { lesson: Lesson<I> }) {
  const [input, setInput] = useState<I>(lesson.input.defaultValue);
  const frames = useMemo(() => lesson.trace(input), [lesson, input]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [language, setLanguage] = useState<CodeLanguage>(() => {
    const saved = localStorage.getItem(
      "codemaster.learn.language",
    ) as CodeLanguage | null;
    return saved ?? "python";
  });
  const [tab, setTab] = useState<Tab>("code");
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const frame = frames[Math.min(step, frames.length - 1)];
  const last = frames.length - 1;
  const legendItems = useMemo(() => {
    const used = new Set<string>();
    for (const f of frames) {
      if (f.visual.kind !== "array") continue;
      Object.values(f.visual.marks ?? {}).forEach((m) => used.add(m));
    }
    return legend
      .filter((item) => used.has(item.mark))
      .map((item) => ({
        mark: item.mark,
        label: lesson.legend?.[item.mark] ?? item.label,
      }));
  }, [frames, lesson]);
  const usesArrayLegend =
    frame.visual.kind === "array" && legendItems.length > 0;
  const awaitingAnswer = Boolean(frame.predict) && answers[step] === undefined;
  const predictRef = useRef<HTMLDivElement>(null);
  const showQuestion = useCallback(() => {
    const el = predictRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const hiddenByBar = window.innerWidth < 1024 ? 96 : 0;
    if (rect.top < 64 || rect.bottom > window.innerHeight - hiddenByBar) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);

  // Bring the question into view when autoplay stops for it.
  useEffect(() => {
    if (playing && awaitingAnswer) showQuestion();
  }, [playing, awaitingAnswer, showQuestion]);

  useEffect(() => {
    setStep(0);
    setAnswers({});
    setPlaying(false);
  }, [frames]);

  useEffect(() => {
    saveProgress(lesson.slug, step, frames.length);
  }, [lesson.slug, step, frames.length]);

  useEffect(() => {
    localStorage.setItem("codemaster.learn.language", language);
  }, [language]);

  const go = useCallback(
    (to: number) => setStep(Math.max(0, Math.min(last, to))),
    [last],
  );

  // Autoplay pauses on a "predict" step until it is answered, and at the end.
  useEffect(() => {
    if (!playing) return;
    if (step >= last) {
      setPlaying(false);
      return;
    }
    // Wait (still "playing") until the question on this step is answered or skipped.
    if (frame.predict && answers[step] === undefined) return;
    const delay = SPEEDS[speed].ms * (frame.predict ? 2 : 1);
    const timer = window.setTimeout(() => go(step + 1), delay);
    return () => window.clearTimeout(timer);
  }, [playing, step, last, speed, frame, answers, go]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      )
        return;
      if (event.key === "ArrowRight") go(step + 1);
      else if (event.key === "ArrowLeft") go(step - 1);
      else if (event.key === " ") {
        event.preventDefault();
        setPlaying((p) => !p);
      } else return;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, step]);

  const togglePlay = () => {
    if (step >= last) {
      go(0);
      setPlaying(true);
    } else setPlaying((p) => !p);
  };

  const controls = (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <button
        onClick={() => go(0)}
        className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label="Restart"
        title="Restart"
      >
        <RotateCcw className="h-4 w-4" />
      </button>
      <button
        onClick={() => go(step - 1)}
        disabled={step === 0}
        className="rounded-lg border bg-card p-2 transition-colors hover:border-primary disabled:opacity-40"
        aria-label="Previous step"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        onClick={togglePlay}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105"
        aria-label={playing ? "Pause" : "Play"}
      >
        {playing ? (
          <Pause className="h-5 w-5" />
        ) : (
          <Play className="ml-0.5 h-5 w-5" />
        )}
      </button>
      <button
        onClick={() => go(step + 1)}
        disabled={step === last}
        className="rounded-lg border bg-card p-2 transition-colors hover:border-primary disabled:opacity-40"
        aria-label="Next step"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
      <button
        onClick={() => setSpeed((s) => (s + 1) % SPEEDS.length)}
        className="min-w-[3rem] rounded-lg px-2 py-2 text-xs font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label="Change speed"
        title="Playback speed"
      >
        {SPEEDS[speed].label}
      </button>
    </div>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-6">
      {/* Stage */}
      <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            {frame.kind && (
              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${kindLabel[frame.kind].cls}`}
              >
                {kindLabel[frame.kind].label}
              </span>
            )}
            <h2 className="truncate text-sm font-semibold sm:text-base">
              {frame.title}
            </h2>
          </div>
          <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
            {step + 1}/{frames.length}
          </span>
        </div>

        <div
          className="relative flex min-h-[18rem] flex-1 items-center justify-center p-4 sm:min-h-[22rem] sm:p-5"
          style={{
            backgroundImage:
              "radial-gradient(hsl(var(--border)) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        >
          <VisualStage visual={frame.visual} />
        </div>

        {frame.predict && (
          <div
            ref={predictRef}
            className="scroll-mt-24 border-t bg-background/60 p-3 sm:p-4"
          >
            <PredictCard
              key={step}
              predict={frame.predict}
              choice={answers[step]}
              waiting={playing && awaitingAnswer}
              onChoose={(index) => setAnswers((a) => ({ ...a, [step]: index }))}
            />
          </div>
        )}

        {usesArrayLegend && (
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 border-t px-4 py-2">
            {legendItems.map((item) => (
              <span
                key={item.mark}
                className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
              >
                <span
                  className={`h-3 w-3 rounded-sm border-2 ${markClasses[item.mark]}`}
                />
                {item.label}
              </span>
            ))}
          </div>
        )}

        {/* Timeline scrubber */}
        <div className="border-t px-4 py-3">
          <div className="mb-3 flex gap-[3px]" aria-hidden>
            {frames.map((f, i) => (
              <button
                key={i}
                tabIndex={-1}
                onClick={() => go(i)}
                title={f.title}
                className={`h-2 flex-1 rounded-full transition-colors ${
                  i === step
                    ? "bg-primary"
                    : i < step
                      ? "bg-primary/40"
                      : f.predict
                        ? "bg-amber-500/50"
                        : "bg-muted"
                }`}
              />
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={last}
            value={step}
            onChange={(event) => go(Number(event.target.value))}
            className="sr-only"
            aria-label="Step"
          />
          <div className="hidden items-center justify-between lg:flex">
            {controls}
            <span className="text-[11px] text-muted-foreground">
              {playing && awaitingAnswer
                ? "Paused: answer the question to continue"
                : "← → to step · space to play"}
            </span>
          </div>
        </div>
      </section>

      {/* Narration + panels */}
      <aside className="flex min-w-0 flex-col gap-4">
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${step}-${frame.title}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              <p className="text-[15px] leading-relaxed text-foreground/90">
                {frame.text}
              </p>
              {frame.note && (
                <div className="flex gap-2 rounded-lg bg-accent/60 p-3 text-sm">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{frame.note}</span>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div
            className="grid grid-cols-3 border-b text-sm font-semibold"
            role="tablist"
          >
            {(
              [
                ["code", "Code"],
                ["state", "Variables"],
                ["input", "Your input"],
              ] as [Tab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`border-b-2 px-2 py-2.5 transition-colors ${
                  tab === id
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {tab === "code" && (
            <CodePanel
              code={lesson.code}
              language={language}
              onLanguageChange={setLanguage}
              activeKey={frame.line}
            />
          )}
          {tab === "state" && (
            <div className="p-4">
              {frame.vars && frame.vars.length > 0 ? (
                <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                  {frame.vars.map((v) => (
                    <div
                      key={v.name}
                      className="rounded-lg border bg-muted/40 px-3 py-2"
                    >
                      <dt className="truncate font-mono text-[11px] text-muted-foreground">
                        {v.name}
                      </dt>
                      <dd className="truncate font-mono text-sm font-bold">
                        {v.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No variables in this step.
                </p>
              )}
            </div>
          )}
          {tab === "input" && (
            <InputPanel spec={lesson.input} value={input} onChange={setInput} />
          )}
        </div>
      </aside>

      {/* Mobile control bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-4 py-2 backdrop-blur lg:hidden">
        {playing && awaitingAnswer && (
          <button
            onClick={showQuestion}
            className="block w-full pb-1 text-center text-[11px] font-medium text-primary underline-offset-2 hover:underline"
          >
            Waiting for your answer: tap to see the question
          </button>
        )}
        <div className="mx-auto flex max-w-md items-center justify-between">
          {controls}
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {step + 1}/{frames.length}
          </span>
        </div>
      </div>
    </div>
  );
}
