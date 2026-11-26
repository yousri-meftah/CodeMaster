import type { ArrayVisual, Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";

type In = { coins: number[]; amount: number };

const lesson: Lesson<In> = {
  slug: "when-greedy-fails",
  chapter: "greedy",
  title: "When greedy fails",
  tagline:
    "Taking the biggest coin first works for euros, but not for every coin system.",
  minutes: 5,
  level: "Intermediate",
  complexity: { time: "Greedy O(n) · DP O(n · amount)", space: "DP O(amount)" },
  input: presetInput(
    "Coins and amount",
    "Make the amount with as few coins as possible.",
    [
      {
        label: "Coins 1, 3, 4 · make 6",
        value: { coins: [1, 3, 4], amount: 6 },
      },
      {
        label: "Coins 1, 5, 6, 9 · make 11",
        value: { coins: [1, 5, 6, 9], amount: 11 },
      },
      {
        label: "Coins 1, 2, 5 · make 11 (greedy works)",
        value: { coins: [1, 2, 5], amount: 11 },
      },
    ],
  ),
  code: {
    python: `
{greedy}def greedy(coins, amount):            # biggest coin that fits, repeat
{greedy}    used = []
{gloop}    for c in sorted(coins, reverse=True):
{gloop}        while amount >= c: used.append(c); amount -= c
{greedy}    return used
{dp}def best(coins, amount):              # try everything (dynamic programming)
{dp}    dp = [0] + [inf] * amount
{dploop}    for a in range(1, amount + 1):
{dploop}        dp[a] = 1 + min(dp[a - c] for c in coins if c <= a)
{dp}    return dp[amount]`,
    javascript: `
{greedy}function greedy(coins, amount) {
{greedy}  const used = [];
{gloop}  for (const c of [...coins].sort((a, b) => b - a))
{gloop}    while (amount >= c) { used.push(c); amount -= c; }
{greedy}  return used;
{greedy}}
{dp}function best(coins, amount) {
{dp}  const dp = [0, ...Array(amount).fill(Infinity)];
{dploop}  for (let a = 1; a <= amount; a++)
{dploop}    for (const c of coins) if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
{dp}  return dp[amount];
{dp}}`,
    java: `
{greedy}List<Integer> greedy(int[] coins, int amount) {
{greedy}    List<Integer> used = new ArrayList<>(); Integer[] cs = sortDesc(coins);
{gloop}    for (int c : cs)
{gloop}        while (amount >= c) { used.add(c); amount -= c; }
{greedy}    return used;
{greedy}}
{dp}int best(int[] coins, int amount) {
{dp}    int[] dp = new int[amount + 1]; Arrays.fill(dp, 1, amount + 1, Integer.MAX_VALUE / 2);
{dploop}    for (int a = 1; a <= amount; a++)
{dploop}        for (int c : coins) if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
{dp}    return dp[amount];
{dp}}`,
    cpp: `
{greedy}vector<int> greedy(vector<int> coins, int amount) {
{greedy}    vector<int> used; sort(coins.rbegin(), coins.rend());
{gloop}    for (int c : coins)
{gloop}        while (amount >= c) { used.push_back(c); amount -= c; }
{greedy}    return used;
{greedy}}
{dp}int best(const vector<int>& coins, int amount) {
{dp}    vector<int> dp(amount + 1, INT_MAX / 2); dp[0] = 0;
{dploop}    for (int a = 1; a <= amount; a++)
{dploop}        for (int c : coins) if (c <= a) dp[a] = min(dp[a], dp[a - c] + 1);
{dp}    return dp[amount];
{dp}}`,
  },
  trace: ({ coins, amount }) => {
    const r = new Recorder();
    const view = (
      used: number[],
      label: string,
      marks: ArrayVisual["marks"] = {},
    ): ArrayVisual => ({
      kind: "array",
      mode: "cells",
      items: used.map((c, i) => ({ id: i, value: c })),
      marks,
      caption: label,
    });
    // greedy
    const g: number[] = [];
    let left = amount;
    for (const c of [...coins].sort((a, b) => b - a))
      while (left >= c) {
        g.push(c);
        left -= c;
      }
    // dp with reconstruction
    const dp = [0, ...Array(amount).fill(Infinity)];
    const pick = Array(amount + 1).fill(0);
    for (let a = 1; a <= amount; a++)
      for (const c of coins)
        if (c <= a && dp[a - c] + 1 < dp[a]) {
          dp[a] = dp[a - c] + 1;
          pick[a] = c;
        }
    const best: number[] = [];
    for (let a = amount; a > 0; a -= pick[a]) best.push(pick[a]);
    best.sort((a, b) => b - a);
    r.push({
      title: "The greedy instinct",
      kind: "idea",
      line: "greedy",
      text: `Coins: ${coins.join(", ")}. Make ${amount}. Greedy says: take the biggest coin that still fits, and repeat. It is fast and feels obviously right.`,
      visual: view([], `left to pay: ${amount}`),
    });
    let rem = amount;
    g.forEach((c, i) => {
      rem -= c;
      r.push({
        title: `Take ${c}`,
        kind: "step",
        line: "gloop",
        text: `${c} is the biggest coin ≤ ${rem + c}. ${rem} left.`,
        visual: view(g.slice(0, i + 1), `left to pay: ${rem}`, {
          [i]: "active",
        }),
        predict:
          i === 0
            ? r.maybeAsk(1, () =>
                ask(
                  `Greedy takes ${c} first. Will it end with the fewest coins possible?`,
                  g.length > best.length ? "No" : "Yes",
                  [g.length > best.length ? "Yes" : "No"],
                  g.length > best.length
                    ? `Greedy ends with ${g.length} coins (${g.join(" + ")}), but ${best.join(" + ")} uses only ${best.length}.`
                    : `Here greedy finds ${g.length} coins, which is optimal: this coin system is 'canonical'.`,
                ),
              )
            : undefined,
      });
    });
    r.push({
      title: `Greedy: ${g.length} coins`,
      kind: "step",
      line: "greedy",
      text: `${g.join(" + ")} = ${amount}.`,
      visual: view(
        g,
        "greedy result",
        Object.fromEntries(g.map((_, i) => [i, "compare" as const])),
      ),
    });
    const fails = g.length > best.length;
    r.push({
      title: fails
        ? `Best: ${best.length} coins`
        : `Best is also ${best.length}`,
      kind: "step",
      line: "dploop",
      text: fails
        ? `Trying every option (dynamic programming) finds ${best.join(" + ")}. Taking the big coin first locked greedy into a worse path it could never undo.`
        : `Dynamic programming agrees: ${best.join(" + ")}. For coin systems like 1, 2, 5 greedy is safe.`,
      visual: view(
        best,
        "optimal result",
        Object.fromEntries(best.map((_, i) => [i, "found" as const])),
      ),
    });
    r.push({
      title: fails ? "Greedy needs proof" : "Greedy worked, this time",
      kind: "result",
      line: "dp",
      text: "Greedy is right only when a local best choice can always be extended to a global best. Interval scheduling and Huffman have that property; general coin change does not. When unsure, prove it or use DP.",
      visual: view(
        best,
        "optimal result",
        Object.fromEntries(best.map((_, i) => [i, "found" as const])),
      ),
    });
    return r.frames;
  },
  legend: {
    compare: "Greedy coin",
    found: "Optimal coin",
    active: "Just taken",
  },
  takeaways: [
    "Greedy commits and never reconsiders.",
    "It is correct only when you can prove the local choice is safe.",
    "Counter-examples are the fastest way to rule greedy out.",
  ],
  practice: ["Coin Change"],
};
export default lesson;
