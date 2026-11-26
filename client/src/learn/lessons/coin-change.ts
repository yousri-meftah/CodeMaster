import type { ArrayVisual, Lesson } from "../types";
import { ask, presetInput, Recorder, vars } from "./helpers";

type In = { coins: number[]; amount: number };

const lesson: Lesson<In> = {
  slug: "coin-change",
  chapter: "dp",
  title: "Coin change",
  tagline:
    "The fewest coins for every amount from 0 up, each built from a smaller amount.",
  minutes: 7,
  level: "Intermediate",
  complexity: { time: "O(amount × coins)", space: "O(amount)" },
  input: presetInput(
    "Coins and amount",
    "Fewest coins that add up to the amount.",
    [
      { label: "1, 3, 4 · make 6", value: { coins: [1, 3, 4], amount: 6 } },
      { label: "2, 5 · make 9", value: { coins: [2, 5], amount: 9 } },
      {
        label: "1, 5, 6, 9 · make 11",
        value: { coins: [1, 5, 6, 9], amount: 11 },
      },
    ],
  ),
  code: {
    python: `
{init}dp = [0] + [inf] * amount             # dp[a] = fewest coins for a
{loop}for a in range(1, amount + 1):
{try}    for c in coins:
{try}        if c <= a and dp[a - c] + 1 < dp[a]:
{best}            dp[a] = dp[a - c] + 1       # use coin c on top of best(a - c)
{done}return dp[amount] if dp[amount] < inf else -1`,
    javascript: `
{init}const dp = [0, ...Array(amount).fill(Infinity)];
{loop}for (let a = 1; a <= amount; a++)
{try}  for (const c of coins)
{try}    if (c <= a && dp[a - c] + 1 < dp[a])
{best}      dp[a] = dp[a - c] + 1;
{done}return dp[amount] === Infinity ? -1 : dp[amount];`,
    java: `
{init}int[] dp = new int[amount + 1]; Arrays.fill(dp, 1, amount + 1, Integer.MAX_VALUE / 2);
{loop}for (int a = 1; a <= amount; a++)
{try}    for (int c : coins)
{try}        if (c <= a && dp[a - c] + 1 < dp[a])
{best}            dp[a] = dp[a - c] + 1;
{done}return dp[amount] >= Integer.MAX_VALUE / 2 ? -1 : dp[amount];`,
    cpp: `
{init}vector<int> dp(amount + 1, INT_MAX / 2); dp[0] = 0;
{loop}for (int a = 1; a <= amount; a++)
{try}    for (int c : coins)
{try}        if (c <= a && dp[a - c] + 1 < dp[a])
{best}            dp[a] = dp[a - c] + 1;
{done}return dp[amount] >= INT_MAX / 2 ? -1 : dp[amount];`,
  },
  trace: ({ coins, amount }) => {
    const r = new Recorder();
    const dp: number[] = [0, ...Array(amount).fill(Infinity)];
    let filled = 0;
    const view = (
      marks: ArrayVisual["marks"] = {},
      ptr?: number,
    ): ArrayVisual => ({
      kind: "array",
      mode: "cells",
      items: dp.map((v, i) => ({
        id: i,
        value: v === Infinity ? 0 : v,
        label: i > filled ? "" : v === Infinity ? "∞" : `${v}`,
      })),
      marks: {
        ...Object.fromEntries(
          dp
            .map((_, i) => [i, i <= filled ? "sorted" : undefined])
            .filter(([, m]) => m),
        ),
        ...marks,
      },
      pointers:
        ptr === undefined ? [] : [{ label: "a", index: ptr, tone: "primary" }],
      caption: `coins ${coins.join(", ")} · index = amount, value = fewest coins`,
    });
    r.push({
      title: "Smallest amounts first",
      kind: "idea",
      line: "init",
      text: `dp[a] = fewest coins that make a. dp[0] = 0. For each amount, try every coin c as the last coin: then the rest is dp[a − c], already solved.`,
      visual: view({ 0: "found" }),
    });
    let asked = false;
    for (let a = 1; a <= amount; a++) {
      const opts = coins
        .filter((c) => c <= a)
        .map((c) => ({ c, v: dp[a - c] + 1 }));
      const best = opts.reduce((b, o) => (o.v < b.v ? o : b), {
        c: 0,
        v: Infinity,
      });
      if (
        !asked &&
        opts.filter((o) => o.v !== Infinity).length >= 2 &&
        a >= 3
      ) {
        asked = true;
        r.push({
          title: `Amount ${a}?`,
          kind: "step",
          line: "try",
          text: `Options: ${opts.map((o) => `last coin ${o.c} → dp[${a - o.c}] + 1 = ${o.v === Infinity ? "∞" : o.v}`).join("; ")}.`,
          visual: view(
            Object.fromEntries(opts.map((o) => [a - o.c, "compare" as const])),
            a,
          ),
          predict: ask(
            `What is dp[${a}]?`,
            `${best.v === Infinity ? "∞" : best.v}`,
            [
              ...new Set(
                opts
                  .map((o) => (o.v === Infinity ? "∞" : `${o.v}`))
                  .concat([`${a}`]),
              ),
            ]
              .filter((x) => x !== `${best.v}`)
              .slice(0, 2),
            `Take the smallest option: ${best.v === Infinity ? "none works" : `coin ${best.c} on top of dp[${a - best.c}]`}.`,
          ),
        });
      }
      dp[a] = best.v;
      filled = a;
      r.push({
        title: `dp[${a}] = ${best.v === Infinity ? "∞" : best.v}`,
        kind: "step",
        line: best.v === Infinity ? "try" : "best",
        text:
          best.v === Infinity
            ? `No coin combination makes ${a}.`
            : `Best last coin is ${best.c}: dp[${a - best.c}] + 1 = ${best.v}.`,
        visual: view(
          {
            [a]: "found",
            ...(best.v !== Infinity
              ? { [a - best.c]: "compare" as const }
              : {}),
          },
          a,
        ),
        vars: vars({ a, "best coin": best.c || "none" }),
      });
    }
    const coinsUsed: number[] = [];
    if (dp[amount] !== Infinity) {
      let a = amount;
      while (a > 0) {
        const c = coins.find((cc) => cc <= a && dp[a - cc] === dp[a] - 1)!;
        coinsUsed.push(c);
        a -= c;
      }
    }
    r.push({
      title: dp[amount] === Infinity ? "Impossible" : `${dp[amount]} coins`,
      kind: "result",
      line: "done",
      text:
        dp[amount] === Infinity
          ? `No combination of ${coins.join(", ")} makes ${amount}.`
          : `${amount} = ${coinsUsed.join(" + ")}. Every amount below was solved once, then reused: ${amount} × ${coins.length} checks in total.`,
      visual: view({ [amount]: "found" }),
    });
    return r.frames;
  },
  legend: { compare: "Reused answer", found: "Just solved", sorted: "Solved" },
  takeaways: [
    "dp[a] = 1 + min over coins of dp[a − coin].",
    "Solve small amounts first so they can be reused.",
    "Unlike greedy, this is always optimal.",
  ],
  practice: ["Coin Change", "Coin Change II"],
};
export default lesson;
