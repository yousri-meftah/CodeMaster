import type { BucketsVisual, Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { hashDetail, hashOf, wordsInput } from "./ops";

const M = 7;
const SPARE = ["yak", "emu", "hen", "pig", "elk", "ram", "cow"];

const lesson: Lesson<string[]> = {
  slug: "collision-handling",
  chapter: "hashing",
  title: "Open addressing",
  tagline: "No lists: when a slot is taken, walk to the next free one.",
  minutes: 6,
  level: "Intermediate",
  complexity: {
    time: "O(1) average",
    space: "O(n)",
    note: "Probing gets slow as the table fills, so keep it under about 70% full.",
  },
  input: wordsInput(
    "Keys to insert (table of 7)",
    ["cat", "dog", "bee", "fox", "owl"],
    [
      { label: "Two collisions", value: ["cat", "dog", "bee", "fox", "owl"] },
      { label: "Wrap around", value: ["dog", "bee", "cow", "hen"] },
      { label: "Cluster", value: ["cat", "fox", "emu", "pig", "ram"] },
    ],
    { unique: true, max: 6 },
  ),
  code: {
    python: `
{init}table = [None] * 7
{hash}def h(key): return sum(map(ord, key)) % 7
{put}def add(key):
{put}    i = h(key)
{probe}    while table[i] is not None and table[i] != key:
{probe}        i = (i + 1) % 7            # linear probing
{place}    table[i] = key
{get}def contains(key):
{get}    i = h(key)
{look}    while table[i] is not None:
{hit}        if table[i] == key: return True
{look}        i = (i + 1) % 7
{miss}    return False                   # an empty slot ends the search`,
    javascript: `
{init}const table = new Array(7).fill(null);
{hash}const h = (k) => [...k].reduce((s, c) => s + c.charCodeAt(0), 0) % 7;
{put}function add(key) {
{put}  let i = h(key);
{probe}  while (table[i] !== null && table[i] !== key) i = (i + 1) % 7;
{place}  table[i] = key;
{put}}
{get}function contains(key) {
{get}  let i = h(key);
{look}  while (table[i] !== null) {
{hit}    if (table[i] === key) return true;
{look}    i = (i + 1) % 7;
{look}  }
{miss}  return false;
{get}}`,
    java: `
{init}String[] table = new String[7];
{hash}int h(String k) { int s = 0; for (char c : k.toCharArray()) s += c; return s % 7; }
{put}void add(String key) {
{put}    int i = h(key);
{probe}    while (table[i] != null && !table[i].equals(key)) i = (i + 1) % 7;
{place}    table[i] = key;
{put}}
{get}boolean contains(String key) {
{get}    int i = h(key);
{look}    while (table[i] != null) {
{hit}        if (table[i].equals(key)) return true;
{look}        i = (i + 1) % 7;
{look}    }
{miss}    return false;
{get}}`,
    cpp: `
{init}vector<optional<string>> table(7);
{hash}int h(const string& k) { int s = 0; for (char c : k) s += c; return s % 7; }
{put}void add(const string& key) {
{put}    int i = h(key);
{probe}    while (table[i] && *table[i] != key) i = (i + 1) % 7;
{place}    table[i] = key;
{put}}
{get}bool contains(const string& key) {
{get}    int i = h(key);
{look}    while (table[i]) {
{hit}        if (*table[i] == key) return true;
{look}        i = (i + 1) % 7;
{look}    }
{miss}    return false;
{get}}`,
  },
  trace: (words) => {
    const r = new Recorder();
    const table: (string | null)[] = Array(M).fill(null);
    const view = (
      marks: Record<number, "active" | "compare" | "found" | "swap"> = {},
      incoming?: { key: string; detail: string },
    ): BucketsVisual => ({
      kind: "buckets",
      buckets: table.map((t) => (t ? [t] : [])),
      marks,
      incoming,
    });
    r.push({
      title: "One key per slot",
      kind: "idea",
      line: "init",
      text: `Open addressing stores keys directly in the ${M} slots. If a key's home slot is taken, it tries the next slot, then the next, wrapping from ${M - 1} back to 0.`,
      visual: view(),
    });
    words.forEach((w, k) => {
      const home = hashOf(w, M);
      r.push({
        title: `Hash "${w}"`,
        kind: "step",
        line: "hash",
        text: `${hashDetail(w, M)}. Home slot is ${home}.`,
        visual: view({ [home]: "active" }, { key: w, detail: `home ${home}` }),
        vars: vars({ key: w, home }),
      });
      let i = home;
      let steps = 0;
      while (table[i] !== null) {
        const next = (i + 1) % M;
        let landing = next;
        while (table[landing] !== null) landing = (landing + 1) % M;
        r.push({
          title: `Slot ${i} is taken`,
          kind: "step",
          line: "probe",
          text: `"${table[i]}" is already in slot ${i}. Try slot ${next}${next === 0 && i === M - 1 ? " (wrapped around)" : ""}.`,
          visual: view(
            { [i]: "compare" },
            { key: w, detail: `probe ${steps + 1}` },
          ),
          predict:
            steps === 0
              ? r.maybeAsk(1, () =>
                  ask(
                    `Slot ${i} is taken. Where does "${w}" end up?`,
                    `Slot ${landing}`,
                    [`Slot ${i}`, `Slot ${(landing + 2) % M}`, `It is dropped`],
                    `Linear probing checks ${i}, ${next}, ... and stops at the first empty slot, which is ${landing}.`,
                    k,
                  ),
                )
              : undefined,
        });
        i = next;
        steps++;
      }
      table[i] = w;
      r.push({
        title: `"${w}" → slot ${i}`,
        kind: "step",
        line: "place",
        text: steps
          ? `Slot ${i} is free, ${steps} step${steps === 1 ? "" : "s"} away from home.`
          : `The home slot was free.`,
        visual: view({ [i]: "found" }),
      });
    });
    const probed = words.find((w) => table[hashOf(w, M)] !== w) ?? words[0];
    let i = hashOf(probed, M);
    const path: number[] = [];
    while (table[i] !== probed) {
      path.push(i);
      i = (i + 1) % M;
    }
    r.push({
      title: `Find "${probed}"`,
      kind: "step",
      line: "hit",
      text: `Start at home slot ${hashOf(probed, M)}${path.length ? `, skip ${path.map((p) => `"${table[p]}"`).join(", ")},` : ""} and find it in slot ${i}. A lookup follows the same path the insert took.`,
      visual: view(
        {
          ...Object.fromEntries(path.map((p) => [p, "compare" as const])),
          [i]: "found",
        },
        { key: probed, detail: `home ${hashOf(probed, M)}` },
      ),
    });
    const miss = SPARE.find((s) => !words.includes(s))!;
    let j = hashOf(miss, M);
    const mp: number[] = [];
    while (table[j] !== null) {
      mp.push(j);
      j = (j + 1) % M;
    }
    r.push({
      title: `Find "${miss}"`,
      kind: "step",
      line: "miss",
      text: `Home slot ${hashOf(miss, M)}. ${mp.length ? `Check ${mp.length} occupied slot${mp.length === 1 ? "" : "s"}, then slot ${j} is empty` : `Slot ${j} is empty`}, so "${miss}" cannot be further along. Not found.`,
      visual: view(
        {
          ...Object.fromEntries(mp.map((p) => [p, "compare" as const])),
          [j]: "swap",
        },
        { key: miss, detail: `home ${hashOf(miss, M)}` },
      ),
    });
    r.push({
      title: "Clusters are the cost",
      kind: "result",
      line: "init",
      text: `${words.length} of ${M} slots used. Neighbouring keys form clusters, and every probe through a cluster costs time. Keep the load low and resize early.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "A taken slot means: try the next one.",
    "Lookups stop at the first empty slot.",
    "Fuller tables mean longer probes, so resize before ~70%.",
  ],
  practice: ["Design HashSet", "Design HashMap"],
};
export default lesson;
