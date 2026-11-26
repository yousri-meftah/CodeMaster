import type { Lesson } from "../types";
import { ask, presetInput, Recorder } from "./helpers";
import { heapVisual } from "./tree-utils";

type Task = { name: string; pri: number };
type Ev = { add?: Task; serve?: true };
type In = Ev[];

const add = (name: string, pri: number): Ev => ({ add: { name, pri } });
const serve: Ev = { serve: true };

const lesson: Lesson<In> = {
  slug: "priority-queues",
  chapter: "heaps",
  title: "Priority queues",
  tagline: "Always serve the most urgent item next, not the oldest.",
  minutes: 5,
  level: "Beginner",
  complexity: { time: "O(log n) add / serve", space: "O(n)" },
  input: presetInput(
    "Scenario",
    "Patients arrive with an urgency (1 = most urgent).",
    [
      {
        label: "Emergency room",
        value: [
          add("Ana", 3),
          add("Ben", 5),
          add("Cy", 1),
          serve,
          add("Dee", 2),
          add("Eli", 4),
          serve,
          serve,
        ],
      },
      {
        label: "Ties",
        value: [
          add("Ana", 2),
          add("Ben", 2),
          add("Cy", 1),
          serve,
          serve,
          serve,
        ],
      },
    ],
  ),
  code: {
    python: `
{init}import heapq
{init}pq = []                                   # min-heap of (priority, order, name)
{add}heapq.heappush(pq, (priority, count, name))   # count breaks ties fairly
{serve}priority, _, name = heapq.heappop(pq)       # most urgent first`,
    javascript: `
{init}// JS has no built-in heap; use a small MinHeap class keyed by [priority, order]
{init}const pq = new MinHeap((a, b) => a.pri - b.pri || a.order - b.order);
{add}pq.push({ pri, order: count++, name });
{serve}const { name } = pq.pop();`,
    java: `
{init}PriorityQueue<Task> pq = new PriorityQueue<>(
{init}    Comparator.comparingInt((Task t) -> t.pri).thenComparingInt(t -> t.order));
{add}pq.offer(new Task(pri, count++, name));
{serve}Task next = pq.poll();`,
    cpp: `
{init}// greater<> turns the default max-heap into a min-heap
{init}priority_queue<tuple<int,int,string>, vector<tuple<int,int,string>>, greater<>> pq;
{add}pq.emplace(pri, count++, name);
{serve}auto [pri, order, name] = pq.top(); pq.pop();`,
  },
  trace: (events) => {
    const r = new Recorder();
    type Item = Task & { order: number; id: string };
    const h: Item[] = [];
    const served: string[] = [];
    let order = 0;
    const less = (a: Item, b: Item) =>
      a.pri < b.pri || (a.pri === b.pri && a.order < b.order);
    const view = (marks: Record<number, "active" | "found" | "swap"> = {}) =>
      heapVisual(
        h.map((t) => `${t.pri}`),
        {
          ids: h.map((t) => t.id),
          marks,
          sub: (i) => h[i]?.name,
          showArray: false,
          output: { label: "served", items: [...served] },
        },
      );
    r.push({
      title: "Urgency, not arrival",
      kind: "idea",
      line: "init",
      text: "A priority queue hands out the most urgent item first. Under the hood it is a min-heap on urgency, with arrival order as a tie-breaker so equal urgencies stay first-come-first-served.",
      visual: view(),
    });
    events.forEach((ev, k) => {
      if (ev.add) {
        const it: Item = { ...ev.add, order: order++, id: ev.add.name };
        h.push(it);
        let i = h.length - 1;
        while (i > 0 && less(h[i], h[(i - 1) >> 1])) {
          const p = (i - 1) >> 1;
          [h[i], h[p]] = [h[p], h[i]];
          i = p;
        }
        r.push({
          title: `${it.name} arrives (urgency ${it.pri})`,
          kind: "step",
          line: "add",
          text: `Push ${it.name}. The heap sifts it up to index ${i}${i === 0 ? ", the front of the line" : ""}.`,
          visual: view({ [i]: "active" }),
        });
        return;
      }
      const best = h.reduce((b, t) => (less(t, b) ? t : b), h[0]);
      const second = h
        .filter((t) => t !== best)
        .sort((a, b) => (less(a, b) ? -1 : 1))[0];
      r.push({
        title: "Who is next?",
        kind: "step",
        line: "serve",
        text: "The root of the heap is always the next one served.",
        visual: view({ 0: "found" }),
        predict: second
          ? r.maybeAsk(1, () =>
              ask(
                `Waiting: ${h.map((t) => `${t.name} (${t.pri})`).join(", ")}. Who is served next?`,
                best.name,
                [
                  second.name,
                  h[h.length - 1] === best ? h[0].name : h[h.length - 1].name,
                ],
                `${best.name} has the most urgent priority (${best.pri})${h.some((t) => t !== best && t.pri === best.pri) ? " and arrived first among equals" : ""}.`,
                k,
              ),
            )
          : undefined,
      });
      served.push(best.name);
      const last = h.pop()!;
      if (h.length) {
        h[0] = last;
        let i = 0;
        for (;;) {
          let c = i;
          for (const x of [2 * i + 1, 2 * i + 2])
            if (x < h.length && less(h[x], h[c])) c = x;
          if (c === i) break;
          [h[i], h[c]] = [h[c], h[i]];
          i = c;
        }
      }
      r.push({
        title: `Serve ${best.name}`,
        kind: "step",
        line: "serve",
        text: `${best.name} leaves. The heap reorganizes in O(log n) and ${h.length ? `${h[0].name} is now at the front` : "nobody is waiting"}.`,
        visual: view(h.length ? { 0: "active" } : {}),
      });
    });
    r.push({
      title: "Served by urgency",
      kind: "result",
      line: "serve",
      text: `Order served: ${served.join(", ")}. Not the order they arrived. Schedulers, Dijkstra's algorithm and event simulations all run on this.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "Serve by priority, not arrival.",
    "A heap gives O(log n) add and serve.",
    "Add an arrival counter to break ties fairly.",
  ],
  practice: ["Task Scheduler", "Last Stone Weight"],
};
export default lesson;
