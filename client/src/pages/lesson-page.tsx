import { Link, useParams } from "wouter";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Gauge, HardDrive } from "lucide-react";
import { chapterOf, courseOrder, lessonsBySlug } from "@/learn/lessons";
import LessonPlayer from "@/learn/components/LessonPlayer";
import PracticeLinks from "@/learn/components/PracticeLinks";
import { Button } from "@/components/ui/button";

const LessonPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const lesson = slug ? lessonsBySlug[slug] : undefined;

  if (!lesson) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Lesson not found</h1>
        <p className="text-muted-foreground">It may have moved. Pick another one from the course.</p>
        <Link href="/learn">
          <Button>Back to Learn</Button>
        </Link>
      </div>
    );
  }

  const chapter = chapterOf(lesson.slug);
  const index = courseOrder.indexOf(lesson.slug);
  const prev = index > 0 ? lessonsBySlug[courseOrder[index - 1]] : undefined;
  const next = index < courseOrder.length - 1 ? lessonsBySlug[courseOrder[index + 1]] : undefined;

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <header className="space-y-3">
        <nav className="flex items-center gap-2 text-sm text-muted-foreground" aria-label="Breadcrumb">
          <Link href="/learn" className="flex items-center gap-1 hover:text-primary">
            <ArrowLeft className="h-4 w-4" /> Learn
          </Link>
          {chapter && (
            <>
              <span>/</span>
              <span>{chapter.title}</span>
            </>
          )}
        </nav>
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{lesson.title}</h1>
            <p className="text-muted-foreground">{lesson.tagline}</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="flex items-center gap-1 rounded-full border bg-card px-3 py-1">
              <Clock className="h-3.5 w-3.5" /> {lesson.minutes} min
            </span>
            <span className="rounded-full border bg-card px-3 py-1">{lesson.level}</span>
            {lesson.complexity.time !== "—" && (
              <span className="flex items-center gap-1 rounded-full border bg-card px-3 py-1 font-mono">
                <Gauge className="h-3.5 w-3.5" /> {lesson.complexity.time}
              </span>
            )}
          </div>
        </div>
      </header>

      <LessonPlayer key={lesson.slug} lesson={lesson} />

      <section className="grid gap-4 md:grid-cols-3">
        <div className={`rounded-2xl border bg-card p-5 shadow-sm ${lesson.complexity.time === "—" ? "md:col-span-2" : ""}`}>
          <h2 className="mb-3 font-bold">Remember</h2>
          <ul className="space-y-2">
            {lesson.takeaways.map((t) => (
              <li key={t} className="flex gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
        {lesson.complexity.time !== "—" && (
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <h2 className="mb-3 font-bold">Cost</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-muted/50 p-3">
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Gauge className="h-3.5 w-3.5" /> Time
              </p>
              <p className="font-mono text-lg font-bold">{lesson.complexity.time}</p>
            </div>
            <div className="rounded-xl bg-muted/50 p-3">
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <HardDrive className="h-3.5 w-3.5" /> Space
              </p>
              <p className="font-mono text-lg font-bold">{lesson.complexity.space}</p>
            </div>
          </div>
          {lesson.complexity.note && <p className="mt-3 text-sm text-muted-foreground">{lesson.complexity.note}</p>}
        </div>
        )}
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <h2 className="mb-1 font-bold">Practice it</h2>
          <p className="mb-3 text-sm text-muted-foreground">Solve a related problem in the editor.</p>
          <PracticeLinks titles={lesson.practice} />
        </div>
      </section>

      <nav className="flex flex-col gap-3 sm:flex-row sm:justify-between" aria-label="Lesson navigation">
        {prev ? (
          <Link href={`/learn/${prev.slug}`} className="group flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary sm:max-w-xs">
            <ArrowLeft className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
            <span>
              <span className="block text-xs text-muted-foreground">Previous</span>
              <span className="font-semibold">{prev.title}</span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/learn/${next.slug}`} className="group flex items-center justify-end gap-3 rounded-xl border bg-card p-4 text-right transition-colors hover:border-primary sm:max-w-xs">
            <span>
              <span className="block text-xs text-muted-foreground">Next lesson</span>
              <span className="font-semibold">{next.title}</span>
            </span>
            <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
          </Link>
        )}
      </nav>
    </div>
  );
};

export default LessonPage;
