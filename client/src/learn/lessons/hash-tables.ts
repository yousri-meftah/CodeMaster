import type { BucketsVisual, Lesson } from "../types";
import { ask, Recorder, vars } from "./helpers";
import { hashDetail, hashOf, wordsInput } from "./ops";

const M = 7;
const SPARE = ["yak", "emu", "hen", "pig", "elk", "ram"];

const lesson: Lesson<string[]> = {
  slug: "hash-tables",
  chapter: "hashing",
  title: "Hash tables",
  tagline: "Turn a key into an array index, so lookups skip the search.",
  minutes: 6,
  level: "Beginner",
  complexity: {
    time: "O(1) average",
    space: "O(n)",
    note: "O(n) worst case if every key lands in one bucket.",
  },
  input: wordsInput(
    "Keys to insert",
    ["cat", "dog", "owl", "bee", "fox", "ant"],
    [
      {
        label: "Some collisions",
        value: ["cat", "dog", "owl", "bee", "fox", "ant"],
      },
      { label: "No collisions", value: ["cat", "dog", "owl", "ant", "yak"] },
      { label: "Pile-up", value: ["dog", "bee", "cat", "fox"] },
    ],
    { unique: true },
  ),
  code: {
    python: `
{init}buckets = [[] for _ in range(7)]       # 7 buckets, each a small list
{hash}def h(key): return sum(map(ord, key)) % 7
{put}def add(key):
{put}    b = buckets[h(key)]
{chain}    if key not in b: b.append(key)    # collisions share a bucket
{get}def contains(key):
{scan}    return key in buckets[h(key)]       # only scan one bucket`,
    javascript: `
{init}const buckets = Array.from({ length: 7 }, () => []);
{hash}const h = (key) => [...key].reduce((s, c) => s + c.charCodeAt(0), 0) % 7;
{put}function add(key) {
{put}  const b = buckets[h(key)];
{chain}  if (!b.includes(key)) b.push(key);
{put}}
{get}function contains(key) {
{scan}  return buckets[h(key)].includes(key);
{get}}`,
    java: `
{init}List<List<String>> buckets = new ArrayList<>();  // 7 empty lists
{hash}int h(String key) { int s = 0; for (char c : key.toCharArray()) s += c; return s % 7; }
{put}void add(String key) {
{put}    List<String> b = buckets.get(h(key));
{chain}    if (!b.contains(key)) b.add(key);
{put}}
{get}boolean contains(String key) {
{scan}    return buckets.get(h(key)).contains(key);
{get}}`,
    cpp: `
{init}vector<vector<string>> buckets(7);
{hash}int h(const string& key) { int s = 0; for (char c : key) s += c; return s % 7; }
{put}void add(const string& key) {
{put}    auto& b = buckets[h(key)];
{chain}    if (find(b.begin(), b.end(), key) == b.end()) b.push_back(key);
{put}}
{get}bool contains(const string& key) {
{scan}    auto& b = buckets[h(key)];
{scan}    return find(b.begin(), b.end(), key) != b.end();
{get}}`,
  },
  trace: (words) => {
    const r = new Recorder();
    const buckets: string[][] = Array.from({ length: M }, () => []);
    const view = (extra: Partial<BucketsVisual> = {}): BucketsVisual => ({
      kind: "buckets",
      buckets: buckets.map((b) => [...b]),
      ...extra,
    });
    r.push({
      title: `${M} empty buckets`,
      kind: "idea",
      line: "init",
      text: `A hash function turns each key into a bucket number from 0 to ${M - 1}. Here: add up the letter codes and take the remainder after dividing by ${M}.`,
      visual: view(),
    });
    const hasCollision =
      new Set(words.map((w) => hashOf(w, M))).size < words.length;
    words.forEach((w, k) => {
      const b = hashOf(w, M);
      const predict =
        k === 1 && !hasCollision
          ? r.maybeAsk(1, () =>
              ask(
                `h("${w}") = ${hashDetail(w, M).split(",")[0].replace("sum of letter codes = ", "")} % ${M}. Which bucket?`,
                `${b}`,
                [`${(b + 1) % M}`, `${(b + 3) % M}`, `${(b + 5) % M}`],
                `${hashDetail(w, M)}.`,
                k,
              ),
            )
          : undefined;
      r.push({
        title: `Hash "${w}"`,
        kind: "step",
        line: "hash",
        text: predict
          ? `Compute the bucket for "${w}".`
          : `${hashDetail(w, M)}.`,
        visual: view({
          incoming: { key: w, detail: predict ? "h = ?" : `→ bucket ${b}` },
          marks: predict ? {} : { [b]: "active" },
        }),
        predict,
        vars: vars({ key: w, bucket: predict ? "?" : b }),
      });
      const collide = buckets[b].length > 0;
      if (collide)
        r.push({
          title: `Bucket ${b} is taken`,
          kind: "step",
          line: "put",
          text: `"${w}" also hashes to ${b}, where ${buckets[b].map((x) => `"${x}"`).join(", ")} already ${buckets[b].length === 1 ? "sits" : "sit"}.`,
          visual: view({
            marks: { [b]: "compare" },
            incoming: { key: w, detail: `→ bucket ${b}` },
          }),
          predict: r.maybeAsk(1, () =>
            ask(
              `What happens to "${w}" with chaining?`,
              `It joins bucket ${b}'s list`,
              [
                `It replaces "${buckets[b][0]}"`,
                `It moves to bucket ${(b + 1) % M}`,
              ],
              "Chaining stores a small list per bucket, so both keys live in the same bucket. Nothing is overwritten.",
              k,
            ),
          ),
        });
      buckets[b].push(w);
      r.push({
        title: collide
          ? `"${w}" chained in bucket ${b}`
          : `"${w}" → bucket ${b}`,
        kind: "step",
        line: collide ? "chain" : "put",
        text: collide
          ? `Different keys, same bucket. With chaining, the bucket is a small list, so "${w}" is appended and nothing is lost.`
          : `Bucket ${b} was empty. "${w}" goes straight in.`,
        visual: view({
          marks: { [b]: collide ? "compare" : "found" },
          itemMarks: { [w]: "found" },
        }),
      });
    });
    const hit = words[words.length - 1];
    const hb = hashOf(hit, M);
    r.push({
      title: `Look up "${hit}"`,
      kind: "step",
      line: "scan",
      text: `h("${hit}") = ${hb}. Only bucket ${hb} is searched (${buckets[hb].length} item${buckets[hb].length === 1 ? "" : "s"}), not all ${words.length} keys. Found.`,
      visual: view({
        incoming: { key: hit, detail: `→ bucket ${hb}` },
        marks: { [hb]: "active" },
        itemMarks: { [hit]: "found" },
      }),
    });
    const miss = SPARE.find((s) => !words.includes(s))!;
    const mb = hashOf(miss, M);
    r.push({
      title: `Look up "${miss}"`,
      kind: "step",
      line: "scan",
      text: `h("${miss}") = ${mb}. ${buckets[mb].length ? `Bucket ${mb} holds ${buckets[mb].map((x) => `"${x}"`).join(", ")}, none equal "${miss}".` : `Bucket ${mb} is empty.`} Not found, after checking ${buckets[mb].length} key${buckets[mb].length === 1 ? "" : "s"}.`,
      visual: view({
        incoming: { key: miss, detail: `→ bucket ${mb}` },
        marks: { [mb]: "swap" },
      }),
    });
    const longest = Math.max(...buckets.map((b) => b.length));
    r.push({
      title: "Fast because buckets stay short",
      kind: "result",
      line: "get",
      text: `${words.length} keys in ${M} buckets; the longest chain has ${longest}. A good hash spreads keys evenly, so lookups cost O(1) on average.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "hash(key) % size picks the bucket.",
    "Collisions are normal: chaining keeps a list per bucket.",
    "Average O(1) needs a hash that spreads keys evenly.",
  ],
  practice: ["Two Sum", "Contains Duplicate"],
};
export default lesson;
