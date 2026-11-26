import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowUpRight, Code2 } from "lucide-react";
import { problemsAPI } from "@/services/api";

async function findProblems(titles: string[]) {
  const results = await Promise.all(
    titles.map(async (title) => {
      try {
        const page = await problemsAPI.getAllProblems({ name: title, page_size: 5 });
        const match = page.items.find((p) => p.title.trim().toLowerCase() === title.toLowerCase());
        return match ? { id: match.id, title: match.title, difficulty: match.difficulty } : null;
      } catch {
        return null;
      }
    }),
  );
  return results.filter((p): p is { id: number; title: string; difficulty: string } => p !== null);
}

export default function PracticeLinks({ titles }: { titles: string[] }) {
  const { data, isLoading } = useQuery({
    queryKey: ["learn-practice", titles],
    queryFn: () => findProblems(titles),
    staleTime: 10 * 60 * 1000,
  });

  if (isLoading) {
    return <div className="h-12 animate-pulse rounded-lg bg-muted" />;
  }

  if (!data || data.length === 0) {
    return (
      <Link href="/problems" className="flex items-center justify-between rounded-lg border bg-card p-3 text-sm font-medium transition-colors hover:border-primary">
        <span className="flex items-center gap-2">
          <Code2 className="h-4 w-4 text-primary" /> Browse practice problems
        </span>
        <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
      </Link>
    );
  }

  return (
    <div className="space-y-2">
      {data.map((p) => (
        <Link
          key={p.id}
          href={`/problems/${p.id}`}
          className="group flex items-center justify-between gap-3 rounded-lg border bg-card p-3 text-sm transition-all hover:-translate-y-0.5 hover:border-primary"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Code2 className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate font-medium">{p.title}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <span className="text-xs capitalize text-muted-foreground">{p.difficulty}</span>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-primary" />
          </span>
        </Link>
      ))}
    </div>
  );
}
