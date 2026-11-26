import type { BucketsVisual, Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { hashOf, wordsInput } from "./ops";

const LIMIT = 0.75;

const lesson: Lesson<string[]> = {
  slug: "resizing",
  chapter: "hashing",
  title: "Resizing and rehashing",
  tagline: "When buckets get crowded, double the table and move every key.",
  minutes: 6,
  level: "Intermediate",
  complexity: {
    time: "O(1) amortized insert",
    space: "O(n)",
    note: "A resize costs O(n), but doubling makes it rare.",
  },
  input: wordsInput(
    "Keys to insert (start with 4 buckets)",
    ["cat", "dog", "owl", "ant", "fox", "bee"],
    [
      { label: "Six keys", value: ["cat", "dog", "owl", "ant", "fox", "bee"] },
      {
        label: "Eight keys",
        value: ["cat", "dog", "owl", "ant", "fox", "bee", "yak", "emu"],
      },
    ],
    { unique: true, min: 4 },
  ),
  code: {
    python: `
{init}buckets, count = [[] for _ in range(4)], 0
{put}def add(key):
{put}    global count
{put}    buckets[h(key) % len(buckets)].append(key); count += 1
{check}    if count / len(buckets) > 0.75:      # load factor
{grow}        resize(2 * len(buckets))
{grow}def resize(m):
{grow}    global buckets
{rehash}    old, buckets = buckets, [[] for _ in range(m)]
{rehash}    for b in old:
{rehash}        for key in b:
{rehash}            buckets[h(key) % m].append(key)   # new home`,
    javascript: `
{init}let buckets = [[], [], [], []], count = 0;
{put}function add(key) {
{put}  buckets[h(key) % buckets.length].push(key); count++;
{check}  if (count / buckets.length > 0.75) resize(2 * buckets.length);
{put}}
{grow}function resize(m) {
{rehash}  const old = buckets;
{rehash}  buckets = Array.from({ length: m }, () => []);
{rehash}  for (const b of old) for (const key of b) buckets[h(key) % m].push(key);
{grow}}`,
    java: `
{init}List<String>[] buckets = newBuckets(4); int count = 0;
{put}void add(String key) {
{put}    buckets[h(key) % buckets.length].add(key); count++;
{check}    if ((double) count / buckets.length > 0.75) resize(2 * buckets.length);
{put}}
{grow}void resize(int m) {
{rehash}    List<String>[] old = buckets; buckets = newBuckets(m);
{rehash}    for (List<String> b : old)
{rehash}        for (String key : b) buckets[h(key) % m].add(key);
{grow}}`,
    cpp: `
{init}vector<vector<string>> buckets(4); int count = 0;
{put}void add(const string& key) {
{put}    buckets[h(key) % buckets.size()].push_back(key); count++;
{check}    if ((double) count / buckets.size() > 0.75) resize(2 * buckets.size());
{put}}
{grow}void resize(size_t m) {
{rehash}    auto old = std::move(buckets); buckets.assign(m, {});
{rehash}    for (auto& b : old)
{rehash}        for (auto& key : b) buckets[h(key) % m].push_back(key);
{grow}}`,
  },
  trace: (words) => {
    const r = new Recorder();
    let m = 4;
    let buckets: string[][] = Array.from({ length: m }, () => []);
    let count = 0;
    const view = (extra: Partial<BucketsVisual> = {}): BucketsVisual => ({
      kind: "buckets",
      buckets: buckets.map((b) => [...b]),
      caption: `${count} keys / ${m} buckets = load ${(count / m).toFixed(2)}`,
      ...extra,
    });
    r.push({
      title: "Load factor",
      kind: "idea",
      line: "init",
      text: `Load factor = keys ÷ buckets. Above ${LIMIT}, chains grow long and lookups slow down, so the table doubles. We start with ${m} buckets.`,
      visual: view(),
    });
    words.forEach((w, k) => {
      const b = hashOf(w, m);
      buckets[b].push(w);
      count++;
      const load = count / m;
      const over = load > LIMIT;
      r.push({
        title: `Add "${w}"`,
        kind: "step",
        line: "check",
        text: `"${w}" goes to bucket ${b}. Load is now ${count}/${m} = ${load.toFixed(2)}${over ? `, which is over ${LIMIT}.` : "."}`,
        visual: view({ marks: { [b]: "found" }, itemMarks: { [w]: "found" } }),
        vars: vars({ count, buckets: m, load: load.toFixed(2) }),
        predict:
          count === Math.floor(m * LIMIT)
            ? r.maybeAsk(1, () =>
                ask(
                  `The table has ${m} buckets and ${count} keys. Does the next insert trigger a resize?`,
                  "Yes",
                  ["No"],
                  `${count + 1}/${m} = ${((count + 1) / m).toFixed(2)}, which is above ${LIMIT}.`,
                  k,
                ),
              )
            : undefined,
      });
      if (over) {
        const old = buckets;
        const nm = m * 2;
        r.push({
          title: `Grow to ${nm} buckets`,
          kind: "step",
          line: "grow",
          text: `Allocate ${nm} empty buckets. Every key must move, because h(key) % ${nm} is not the same as h(key) % ${m}.`,
          visual: {
            kind: "buckets",
            buckets: Array.from({ length: nm }, () => []),
            caption: `rehashing ${count} keys into ${nm} buckets`,
          },
        });
        m = nm;
        buckets = Array.from({ length: m }, () => []);
        const moved: string[] = [];
        old.flat().forEach((key) => {
          buckets[hashOf(key, m)].push(key);
          moved.push(key);
        });
        r.push({
          title: "Rehash every key",
          kind: "step",
          line: "rehash",
          text: `Each key is placed again with % ${m}. ${old.flat().filter((key, idx) => hashOf(key, m) !== old.findIndex((bb) => bb.includes(key))).length} of ${count} keys landed in a different bucket number.`,
          visual: view({
            itemMarks: Object.fromEntries(
              moved.map((x) => [x, "active" as const]),
            ),
          }),
        });
      }
    });
    r.push({
      title: "Rare but expensive",
      kind: "result",
      line: "grow",
      text: `${count} keys in ${m} buckets (load ${(count / m).toFixed(2)}). A resize touches every key, but because the size doubles, the total cost spread over all inserts is still O(1) each.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "Load factor = keys / buckets.",
    "Past the limit, double the table and rehash every key.",
    "Doubling keeps inserts O(1) amortized.",
  ],
  practice: ["Design HashMap"],
};
export default lesson;
