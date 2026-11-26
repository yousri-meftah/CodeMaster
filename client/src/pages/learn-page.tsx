import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  BarChart3,
  Binary,
  BookOpen,
  CheckCircle2,
  Clock,
  GitFork,
  Grid3x3,
  Layers,
  Link2,
  ListOrdered,
  Network,
  PlayCircle,
  Rows3,
  Search,
  TrendingUp,
  X,
} from "lucide-react";
import { chapters, lessonsBySlug } from "@/learn/lessons";
import insertionSort from "@/learn/lessons/insertion-sort";
import { getAllProgress } from "@/learn/progress";
import VisualStage from "@/learn/visuals/VisualStage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Lesson } from "@/learn/types";

const visualIcon = (lesson: Lesson) => {
  const kind = lesson.trace(lesson.input.defaultValue)[0]?.visual.kind;
  if (kind === "graph") return GitFork;
  if (kind === "stack") return Layers;
  if (kind === "growth") return TrendingUp;
  if (kind === "list") return Link2;
  if (kind === "tree") return Network;
  if (kind === "grid") return Grid3x3;
  if (kind === "buckets") return Rows3;
  if (kind === "sequence") return ListOrdered;
  if (kind === "bits") return Binary;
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

type LessonProgress = ReturnType<typeof getAllProgress>[string];

function LessonCard({
  slug,
  lesson,
  number,
  progress: p,
  chapterTitle,
}: {
  slug: string;
  lesson: Lesson;
  number: number;
  progress?: LessonProgress;
  chapterTitle?: string;
}) {
  const Icon = visualIcon(lesson);
  const pct = p ? (p.completed ? 100 : Math.round(((p.step + 1) / p.total) * 100)) : 0;
  return (
    <Link
      href={`/learn/${slug}`}
      className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-primary hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="h-5 w-5" />
        </div>
        <span className="font-mono text-3xl font-black text-muted-foreground/20">{String(number).padStart(2, "0")}</span>
      </div>
      <div className="flex-1 space-y-1">
        {chapterTitle && <p className="text-xs font-semibold uppercase tracking-wide text-primary">{chapterTitle}</p>}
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
}

/** Extra words people type that are not in a lesson's own text. */
const aliases: Record<string, string> = {
  "binary-search-trees": "bst",
  "bst-deletion": "bst remove",
  "balanced-trees": "avl rotation self-balancing",
  kruskal: "mst minimum spanning tree",
  prim: "mst minimum spanning tree",
  dijkstra: "shortest path weighted",
  "bellman-ford": "shortest path negative weights",
  "floyd-warshall": "shortest path all pairs",
  bfs: "shortest path unweighted level order",
  "union-find": "dsu disjoint set",
  "lowest-common-ancestor": "lca",
  tries: "prefix tree autocomplete",
  scc: "strongly connected tarjan kosaraju",
  "topological-sort": "dag dependencies kahn",
  "lru-cache": "lru eviction",
  "fast-slow": "floyd tortoise hare cycle",
  "p-vs-np": "np complete np hard",
  lis: "longest increasing subsequence",
  lcs: "longest common subsequence",
  "edit-distance": "levenshtein",
  "max-subarray": "kadane",
  kmp: "knuth morris pratt string search",
  "heap-sort": "sorting",
  "counting-radix-sort": "sorting bucket",
  "big-o": "complexity time space",
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

type Hit = { slug: string; lesson: Lesson; number: number; chapterTitle: string; text: string; title: string };

const searchIndex: Hit[] = (() => {
  let n = 0;
  return chapters.flatMap((c) =>
    c.lessons
      .filter((slug) => lessonsBySlug[slug])
      .map((slug) => {
        const lesson = lessonsBySlug[slug];
        n += 1;
        const text = norm(
          [lesson.title, lesson.tagline, slug, c.id, c.title, lesson.level, aliases[slug] ?? "", ...lesson.takeaways].join(" "),
        );
        return {
          slug,
          lesson,
          number: n,
          chapterTitle: c.title,
          text,
          title: norm(lesson.title + " " + slug + " " + (aliases[slug] ?? "")),
        };
      }),
  );
})();

/** Every word must appear somewhere; title matches rank first. */
function search(query: string): Hit[] {
  const words = norm(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  const has = (hay: string, w: string) => (" " + hay).includes(" " + w);
  return searchIndex
    .filter((h) => words.every((w) => has(h.text, w)))
    .map((h) => ({ h, score: words.filter((w) => has(h.title, w)).length }))
    .sort((a, b) => b.score - a.score || a.h.number - b.h.number)
    .map((x) => x.h);
}

const LearnPage = () => {
  const [progress, setProgress] = useState(getAllProgress());
  useEffect(() => setProgress(getAllProgress()), []);
  const [query, setQuery] = useState("");
  const results = useMemo(() => search(query), [query]);
  const searching = query.trim().length > 0;
  const inputRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  // When a search starts while scrolled deep into the chapters, bring the results into view.
  useEffect(() => {
    if (!searching || !barRef.current) return;
    const top = barRef.current.getBoundingClientRect().top + window.scrollY - 65;
    if (window.scrollY > top) window.scrollTo({ top });
  }, [searching]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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
            Short visual lessons that trace the real code on your own input. Predict the next move, check yourself, then solve a matching
            problem in the editor.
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

      {/* Search */}
      <div ref={barRef} aria-hidden />
      <div className="sticky top-[65px] z-20 !mt-0 -mx-4 space-y-3 border-b border-transparent bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="relative rounded-xl shadow-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder={`Search ${total} lessons: "binary search", "shortest path", "dp", "heap"...`}
            aria-label="Search lessons"
            className="h-12 rounded-xl pl-11 pr-20 text-base [&::-webkit-search-cancel-button]:hidden"
          />
          {searching ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" /> Clear
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground sm:block">
              /
            </kbd>
          )}
        </div>
        {!searching && (
          <nav aria-label="Chapters" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {chapters.map((c) => (
              <a
                key={c.id}
                href={`#chapter-${c.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(`chapter-${c.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="shrink-0 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {c.title}
              </a>
            ))}
          </nav>
        )}
      </div>

      {searching && (
        <section className="space-y-4" aria-live="polite">
          <p className="text-sm text-muted-foreground">
            {results.length === 0 ? (
              <>No lessons match "{query.trim()}". Try a shorter word, like "sort", "tree" or "graph".</>
            ) : (
              <>
                {results.length} {results.length === 1 ? "lesson" : "lessons"} match "{query.trim()}"
              </>
            )}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((h) => (
              <LessonCard
                key={h.slug}
                slug={h.slug}
                lesson={h.lesson}
                number={h.number}
                progress={progress[h.slug]}
                chapterTitle={h.chapterTitle}
              />
            ))}
          </div>
        </section>
      )}

      {/* Chapters */}
      {!searching &&
        chapters.map((chapter, ci) => (
          <section key={chapter.id} id={`chapter-${chapter.id}`} className="scroll-mt-48 space-y-4">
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
                return <LessonCard key={slug} slug={slug} lesson={lesson} number={counter} progress={progress[slug]} />;
              })}
            </div>
          </section>
        ))}
    </div>
  );
};

export default LearnPage;
