const KEY = "codemaster.learn.progress.v1";

export type LessonProgress = { step: number; total: number; completed: boolean; updatedAt: number };
type Store = Record<string, LessonProgress>;

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Store) : {};
  } catch {
    return {};
  }
}

export function getProgress(slug: string): LessonProgress | undefined {
  return read()[slug];
}

export function getAllProgress(): Store {
  return read();
}

export function saveProgress(slug: string, step: number, total: number) {
  try {
    const store = read();
    const previous = store[slug];
    store[slug] = {
      step,
      total,
      completed: Boolean(previous?.completed) || step >= total - 1,
      updatedAt: Date.now(),
    };
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* storage unavailable: progress is optional */
  }
}
