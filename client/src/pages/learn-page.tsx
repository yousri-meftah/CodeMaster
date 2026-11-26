import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, BarChart3, BookOpen, CheckCircle2, Clock, GitFork, Layers, PlayCircle, TrendingUp } from "lucide-react";
import { chapters, lessonsBySlug } from "@/learn/lessons";
import insertionSort from "@/learn/lessons/insertion-sort";
import { getAllProgress } from "@/learn/progress";
import VisualStage from "@/learn/visuals/VisualStage";
import { Button } from "@/components/ui/button";
import type { Lesson } from "@/learn/types";

const visualIcon = (lesson: Lesson) => {
  const kind = lesson.trace(lesson.input.defaultValue)[0]?.visual.kind;
  if (kind === "graph") return GitFork;
  if (kind === "stack") return Layers;
  if (kind === "growth") return TrendingUp;
  return BarChart3;
};

function HeroDemo() {
  const frames = useMemo(() => insertionSort.trace([42, 17, 63, 8, 29, 51, 12, 36]), []);
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % frames.length), 650);
    return () => window.clearInterval(t);
  }, [frames.length]);
  return (
    <div
      className="flex h-full min-h-[14rem] flex-col gap-4 overflow-hidden rounded-2xl border bg-card/80 p-5 shadow-sm"
      style={{ backgroundImage: "radial-gradient(hsl(var(--border)) 1px, transparent 1px)", backgroundSize: "16px 16px" }}
      aria-hidden
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate rounded-full bg-background/90 px-3 py-1 text-xs font-semibold shadow-sm">{frames[i].title}</span>
        <span className="shrink-0 font-mono text-[11px] text-muted-foreground">insertion sort · live</span>
      </div>
      <div className="mt-auto w-full">
        <VisualStage visual={frames[i].visual} />
      </div>
    </div>
  );
}

const LearnPage = () => {
  const [progress, setProgress] = useState(getAllProgress());
  useEffect(() => setProgress(getAllProgress()), []);

  const total = chapters.reduce((n, c) => n + c.lessons.length, 0);
  const done = Object.entries(progress).filter(([slug, p]) => lessonsBySlug[slug] && p.completed).length;
  const resume = Object.entries(progress)
    .filter(([slug, p]) => lessonsBySlug[slug] && !p.completed)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt)[0];
  const firstUnfinished = chapters.flatMap((c) => c.lessons).find((slug) => !progress[slug]?.completed);
  const continueSlug = resume?.[0] ?? firstUnfinished ?? chapters[0].lessons[0];

  let counter = 0;

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="grid items-stretch gap-6 lg:grid-cols-2">
        <div className="flex flex-col justify-center gap-5">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary">
            <BookOpen className="h-3.5 w-3.5" /> CodeMaster Learn
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            Watch algorithms think, <span className="text-primary">step by step.</span>
          </h1>
          <p className="max-w-xl text-muted-foreground sm:text-lg">
            Short visual lessons that trace the real code on your own input. Predict the next move, check yourself, then solve a
            matching problem in the editor.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/learn/${continueSlug}`}>
              <Button size="lg" className="gap-2">
                <PlayCircle className="h-5 w-5" /> {done > 0 || resume ? "Continue learning" : "Start the first lesson"}
              </Button>
            </Link>
            <div className="flex items-center gap-3 rounded-lg border bg-card px-4 py-2">
              <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(done / total) * 100}%` }} />
              </div>
              <span className="text-sm font-semibold tabular-nums">
                {done}/{total} done
              </span>
            </div>
          </div>
        </div>
        <HeroDemo />
      </section>

      {/* Chapters */}
      {chapters.map((chapter, ci) => (
        <section key={chapter.id} className="space-y-4">
          <div className="flex items-end justify-between gap-4 border-b pb-3">
            <div>
              <p className="font-mono text-xs font-bold text-primary">CHAPTER {String(ci + 1).padStart(2, "0")}</p>
              <h2 className="text-xl font-bold sm:text-2xl">{chapter.title}</h2>
              <p className="text-sm text-muted-foreground">{chapter.blurb}</p>
            </div>
            <span className="shrink-0 text-sm text-muted-foreground">
              {chapter.lessons.filter((s) => progress[s]?.completed).length}/{chapter.lessons.length}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {chapter.lessons.map((slug) => {
              const lesson = lessonsBySlug[slug];
              if (!lesson) return null;
              counter += 1;
              const p = progress[slug];
              const Icon = visualIcon(lesson);
              const pct = p ? (p.completed ? 100 : Math.round(((p.step + 1) / p.total) * 100)) : 0;
              return (
                <Link
                  key={slug}
                  href={`/learn/${slug}`}
                  className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-primary hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-3xl font-black text-muted-foreground/20">{String(counter).padStart(2, "0")}</span>
                  </div>
                  <div className="flex-1 space-y-1">
                    <h3 className="font-bold leading-snug">{lesson.title}</h3>
                    <p className="text-sm text-muted-foreground">{lesson.tagline}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" /> {lesson.minutes} min
                    </span>
                    <span className="rounded-md bg-muted px-2 py-0.5 font-medium">{lesson.level}</span>
                    {lesson.complexity.time !== "—" && (
                      <span className="rounded-md bg-muted px-2 py-0.5 font-mono font-medium">{lesson.complexity.time}</span>
                    )}
                    <span className="ml-auto flex items-center gap-1 font-semibold">
                      {p?.completed ? (
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" /> Done
                        </span>
                      ) : p ? (
                        <span className="text-primary">{pct}%</span>
                      ) : (
                        <span className="flex items-center gap-1 text-muted-foreground transition-colors group-hover:text-primary">
                          Start <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </span>
                  </div>
                  {p && !p.completed && (
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-muted">
                      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      ))}

      <p className="text-center text-sm text-muted-foreground">More chapters are on the way: trees, heaps, dynamic programming and more.</p>
    </div>
  );
};

export default LearnPage;
