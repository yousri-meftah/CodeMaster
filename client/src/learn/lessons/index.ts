import type { Chapter, Lesson } from "../types";
import bigO from "./big-o";
import binarySearch from "./binary-search";
import insertionSort from "./insertion-sort";
import mergeSort from "./merge-sort";
import bfs from "./bfs";
import balancedBrackets from "./balanced-brackets";

export const lessons: Lesson[] = [bigO, binarySearch, insertionSort, mergeSort, balancedBrackets, bfs];

export const lessonsBySlug: Record<string, Lesson> = Object.fromEntries(lessons.map((l) => [l.slug, l]));

export const chapters: Chapter[] = [
  { id: "foundations", title: "Foundations", blurb: "The vocabulary for talking about speed.", lessons: ["big-o"] },
  {
    id: "searching-sorting",
    title: "Searching & Sorting",
    blurb: "Find things fast and put things in order.",
    lessons: ["binary-search", "insertion-sort", "merge-sort"],
  },
  { id: "stacks-queues", title: "Stacks & Queues", blurb: "Order-keeping structures behind many tricks.", lessons: ["balanced-brackets"] },
  { id: "graphs", title: "Graphs", blurb: "Networks, maps and everything connected.", lessons: ["bfs"] },
];

export const chapterOf = (slug: string) => chapters.find((c) => c.lessons.includes(slug));

/** Lessons in course order, used for previous / next navigation. */
export const courseOrder: string[] = chapters.flatMap((c) => c.lessons);
