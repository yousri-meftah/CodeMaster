import type { Chapter, Lesson } from "../types";
import arrays from "./arrays";
import dynamicArrays from "./dynamic-arrays";
import twoPointers from "./two-pointers";
import slidingWindow from "./sliding-window";
import prefixSums from "./prefix-sums";
import maxSubarray from "./max-subarray";
import mergeIntervals from "./merge-intervals";
import patternMatching from "./pattern-matching";
import kmp from "./kmp";
import matrices from "./matrices";
import bigO from "./big-o";
import binarySearch from "./binary-search";
import insertionSort from "./insertion-sort";
import mergeSort from "./merge-sort";
import bfs from "./bfs";
import memory from "./memory";
import recursion from "./recursion";
import divideAndConquer from "./divide-and-conquer";
import balancedBrackets from "./balanced-brackets";
import linkedLists from "./linked-lists";
import doublyLinkedLists from "./doubly-linked-lists";
import fastSlow from "./fast-slow";
import reversingAList from "./reversing-a-list";
import mergeSortedLists from "./merge-sorted-lists";
import lruCache from "./lru-cache";
import stacks from "./stacks";
import queues from "./queues";
import circularBuffer from "./circular-buffer";
import deques from "./deques";
import monotonicStack from "./monotonic-stack";
import monotonicQueue from "./monotonic-queue";
import hashTables from "./hash-tables";
import collisionHandling from "./collision-handling";
import resizing from "./resizing";
import setsAndMaps from "./sets-and-maps";
import bloomFilters from "./bloom-filters";
import binaryTrees from "./binary-trees";
import treeTraversals from "./tree-traversals";
import lowestCommonAncestor from "./lowest-common-ancestor";
import binarySearchTrees from "./binary-search-trees";
import bstDeletion from "./bst-deletion";
import balancedTrees from "./balanced-trees";
import tries from "./tries";
import segmentTrees from "./segment-trees";
import binaryHeaps from "./binary-heaps";
import buildingAHeap from "./building-a-heap";
import priorityQueues from "./priority-queues";
import topK from "./top-k";
import medianOfAStream from "./median-of-a-stream";
import heapSort from "./heap-sort";
import graphRepresentation from "./graph-representation";
import dfs from "./dfs";
import connectedComponents from "./connected-components";
import cycleDetection from "./cycle-detection";
import topologicalSort from "./topological-sort";
import scc from "./scc";
import dijkstra from "./dijkstra";
import bellmanFord from "./bellman-ford";
import floydWarshall from "./floyd-warshall";
import unionFind from "./union-find";
import kruskal from "./kruskal";
import prim from "./prim";
import simpleSorts from "./simple-sorts";
import quickSort from "./quick-sort";
import quickselect from "./quickselect";
import countingRadixSort from "./counting-radix-sort";
import binarySearchOnAnswer from "./binary-search-on-answer";
import stabilityAndLimits from "./stability-and-limits";
import intervalScheduling from "./interval-scheduling";
import huffmanCoding from "./huffman-coding";
import whenGreedyFails from "./when-greedy-fails";
import subsets from "./subsets";
import permutations from "./permutations";
import nQueens from "./n-queens";
import maze from "./maze";
import memoization from "./memoization";
import tabulation from "./tabulation";
import gridPaths from "./grid-paths";
import knapsack from "./knapsack";
import coinChange from "./coin-change";
import lis from "./lis";
import lcs from "./lcs";
import editDistance from "./edit-distance";
import bitsAndMasks from "./bits-and-masks";
import bitTricks from "./bit-tricks";
import bitsets from "./bitsets";
import pVsNp from "./p-vs-np";

export const lessons: Lesson[] = [
  bigO,
  memory,
  recursion,
  divideAndConquer,
  arrays,
  dynamicArrays,
  twoPointers,
  slidingWindow,
  prefixSums,
  maxSubarray,
  mergeIntervals,
  patternMatching,
  kmp,
  matrices,
  linkedLists,
  doublyLinkedLists,
  fastSlow,
  reversingAList,
  mergeSortedLists,
  lruCache,
  binarySearch,
  insertionSort,
  mergeSort,
  stacks,
  queues,
  circularBuffer,
  deques,
  balancedBrackets,
  monotonicStack,
  monotonicQueue,
  hashTables,
  collisionHandling,
  resizing,
  setsAndMaps,
  bloomFilters,
  binaryTrees,
  treeTraversals,
  lowestCommonAncestor,
  binarySearchTrees,
  bstDeletion,
  balancedTrees,
  tries,
  segmentTrees,
  binaryHeaps,
  buildingAHeap,
  priorityQueues,
  topK,
  medianOfAStream,
  heapSort,
  bfs,
  graphRepresentation,
  dfs,
  connectedComponents,
  cycleDetection,
  topologicalSort,
  scc,
  dijkstra,
  bellmanFord,
  floydWarshall,
  unionFind,
  kruskal,
  prim,
  simpleSorts,
  quickSort,
  quickselect,
  countingRadixSort,
  binarySearchOnAnswer,
  stabilityAndLimits,
  intervalScheduling,
  huffmanCoding,
  whenGreedyFails,
  subsets,
  permutations,
  nQueens,
  maze,
  memoization,
  tabulation,
  gridPaths,
  knapsack,
  coinChange,
  lis,
  lcs,
  editDistance,
  bitsAndMasks,
  bitTricks,
  bitsets,
  pVsNp,
];

export const lessonsBySlug: Record<string, Lesson> = Object.fromEntries(
  lessons.map((l) => [l.slug, l]),
);

export const chapters: Chapter[] = [
  {
    id: "foundations",
    title: "Foundations",
    blurb: "The vocabulary for talking about speed.",
    lessons: ["big-o", "memory", "recursion", "divide-and-conquer"],
  },
  {
    id: "arrays-strings",
    title: "Arrays & Strings",
    blurb: "The workhorse structure and the patterns built on it.",
    lessons: [
      "arrays",
      "dynamic-arrays",
      "two-pointers",
      "sliding-window",
      "prefix-sums",
      "max-subarray",
      "merge-intervals",
      "pattern-matching",
      "kmp",
      "matrices",
    ],
  },
  {
    id: "searching-sorting",
    title: "Searching & Sorting",
    blurb: "Find things fast and put things in order.",
    lessons: [
      "binary-search",
      "binary-search-on-answer",
      "simple-sorts",
      "insertion-sort",
      "merge-sort",
      "quick-sort",
      "quickselect",
      "counting-radix-sort",
      "stability-and-limits",
    ],
  },
  {
    id: "linked-lists",
    title: "Linked Lists",
    blurb: "Nodes and pointers instead of one solid block.",
    lessons: [
      "linked-lists",
      "doubly-linked-lists",
      "fast-slow",
      "reversing-a-list",
      "merge-sorted-lists",
      "lru-cache",
    ],
  },
  {
    id: "stacks-queues",
    title: "Stacks & Queues",
    blurb: "Order-keeping structures behind many tricks.",
    lessons: [
      "stacks",
      "queues",
      "circular-buffer",
      "deques",
      "balanced-brackets",
      "monotonic-stack",
      "monotonic-queue",
    ],
  },
  {
    id: "hashing",
    title: "Hashing",
    blurb: "Jump straight to the data instead of searching for it.",
    lessons: [
      "hash-tables",
      "collision-handling",
      "resizing",
      "sets-and-maps",
      "bloom-filters",
    ],
  },
  {
    id: "trees",
    title: "Trees",
    blurb: "Hierarchies, search trees and the tricks built on them.",
    lessons: [
      "binary-trees",
      "tree-traversals",
      "lowest-common-ancestor",
      "binary-search-trees",
      "bst-deletion",
      "balanced-trees",
      "tries",
      "segment-trees",
    ],
  },
  {
    id: "heaps",
    title: "Heaps",
    blurb: "Always know the smallest (or largest) item, cheaply.",
    lessons: [
      "binary-heaps",
      "building-a-heap",
      "priority-queues",
      "top-k",
      "median-of-a-stream",
      "heap-sort",
    ],
  },
  {
    id: "graphs",
    title: "Graphs",
    blurb: "Networks, maps and everything connected.",
    lessons: [
      "graph-representation",
      "bfs",
      "dfs",
      "connected-components",
      "cycle-detection",
      "topological-sort",
      "scc",
      "dijkstra",
      "bellman-ford",
      "floyd-warshall",
      "union-find",
      "kruskal",
      "prim",
    ],
  },
  {
    id: "greedy",
    title: "Greedy",
    blurb: "Make the best local choice, and know when that is safe.",
    lessons: ["interval-scheduling", "huffman-coding", "when-greedy-fails"],
  },
  {
    id: "backtracking",
    title: "Backtracking",
    blurb: "Try, explore, undo: searching every possibility smartly.",
    lessons: ["subsets", "permutations", "n-queens", "maze"],
  },
  {
    id: "dp",
    title: "Dynamic Programming",
    blurb: "Solve each small problem once and build up to the big one.",
    lessons: [
      "memoization",
      "tabulation",
      "grid-paths",
      "knapsack",
      "coin-change",
      "lis",
      "lcs",
      "edit-distance",
    ],
  },
  {
    id: "bits",
    title: "Bit Manipulation",
    blurb: "Thinking in ones and zeros for speed and compact sets.",
    lessons: ["bits-and-masks", "bit-tricks", "bitsets"],
  },
  {
    id: "hard-problems",
    title: "Hard Problems",
    blurb: "Where fast algorithms seem to run out.",
    lessons: ["p-vs-np"],
  },
];

export const chapterOf = (slug: string) =>
  chapters.find((c) => c.lessons.includes(slug));

/** Lessons in course order, used for previous / next navigation. */
export const courseOrder: string[] = chapters.flatMap((c) => c.lessons);
