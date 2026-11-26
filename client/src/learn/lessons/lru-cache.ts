import type { Lesson, ListVisual } from "../types";
import { ask, presetInput, Recorder, vars } from "./helpers";

type Op = { op: "get" | "put"; key: string; value?: number };
type In = { capacity: number; ops: Op[] };

const p = (key: string, value: number): Op => ({ op: "put", key, value });
const g = (key: string): Op => ({ op: "get", key });

const lesson: Lesson<In> = {
  slug: "lru-cache",
  chapter: "linked-lists",
  title: "LRU cache",
  tagline:
    "A hash map finds nodes fast, a doubly linked list remembers who was used last.",
  minutes: 7,
  level: "Advanced",
  complexity: { time: "O(1) per get / put", space: "O(capacity)" },
  input: presetInput(
    "Operations",
    "A sequence of cache calls with capacity 3.",
    [
      {
        label: "Evict the oldest",
        value: {
          capacity: 3,
          ops: [
            p("A", 1),
            p("B", 2),
            p("C", 3),
            g("A"),
            p("D", 4),
            g("B"),
            g("C"),
          ],
        },
      },
      {
        label: "Update keeps it fresh",
        value: {
          capacity: 3,
          ops: [
            p("A", 1),
            p("B", 2),
            p("C", 3),
            p("A", 9),
            p("D", 4),
            g("A"),
            g("B"),
          ],
        },
      },
    ],
  ),
  code: {
    python: `
{def}class LRUCache:
{init}    def __init__(self, cap):
{init}        self.cap, self.map = cap, {}
{init}        self.list = DoublyLinkedList()   # front = most recent
{get}    def get(self, key):
{miss}        if key not in self.map: return -1
{touch}        node = self.map[key]
{touch}        self.list.move_to_front(node)
{hit}        return node.value
{put}    def put(self, key, value):
{update}        if key in self.map:
{update}            self.map[key].value = value
{update}            self.list.move_to_front(self.map[key]); return
{evict}        if len(self.map) == self.cap:
{evict}            old = self.list.pop_back()
{evict}            del self.map[old.key]
{insert}        self.map[key] = self.list.push_front(key, value)`,
    javascript: `
{def}class LRUCache {
{init}  constructor(cap) { this.cap = cap; this.map = new Map(); this.list = new DList(); }
{get}  get(key) {
{miss}    if (!this.map.has(key)) return -1;
{touch}    const node = this.map.get(key);
{touch}    this.list.moveToFront(node);
{hit}    return node.value;
{get}  }
{put}  put(key, value) {
{update}    if (this.map.has(key)) {
{update}      const node = this.map.get(key); node.value = value;
{update}      this.list.moveToFront(node); return;
{update}    }
{evict}    if (this.map.size === this.cap) {
{evict}      const old = this.list.popBack(); this.map.delete(old.key);
{evict}    }
{insert}    this.map.set(key, this.list.pushFront(key, value));
{put}  }
{def}}`,
    java: `
{def}class LRUCache {
{init}    int cap; Map<String, Node> map = new HashMap<>(); DList list = new DList();
{init}    LRUCache(int cap) { this.cap = cap; }
{get}    int get(String key) {
{miss}        if (!map.containsKey(key)) return -1;
{touch}        Node node = map.get(key);
{touch}        list.moveToFront(node);
{hit}        return node.value;
{get}    }
{put}    void put(String key, int value) {
{update}        if (map.containsKey(key)) {
{update}            Node node = map.get(key); node.value = value;
{update}            list.moveToFront(node); return;
{update}        }
{evict}        if (map.size() == cap) {
{evict}            Node old = list.popBack(); map.remove(old.key);
{evict}        }
{insert}        map.put(key, list.pushFront(key, value));
{put}    }
{def}}`,
    cpp: `
{def}class LRUCache {
{init}    int cap; unordered_map<string, Node*> map; DList list;
{init}public:
{init}    LRUCache(int c) : cap(c) {}
{get}    int get(const string& key) {
{miss}        if (!map.count(key)) return -1;
{touch}        Node* node = map[key];
{touch}        list.moveToFront(node);
{hit}        return node->value;
{get}    }
{put}    void put(const string& key, int value) {
{update}        if (map.count(key)) {
{update}            map[key]->value = value;
{update}            list.moveToFront(map[key]); return;
{update}        }
{evict}        if ((int)map.size() == cap) {
{evict}            Node* old = list.popBack(); map.erase(old->key);
{evict}        }
{insert}        map[key] = list.pushFront(key, value);
{put}    }
{def}}`,
  },
  trace: ({ capacity, ops }) => {
    const r = new Recorder();
    let order: { key: string; value: number }[] = [];
    const view = (
      marks: Record<
        number,
        "active" | "found" | "compare" | "swap" | "dim"
      > = {},
      caption?: string,
    ): ListVisual => ({
      kind: "list",
      lists: [
        {
          label: "most recent → least recent",
          nodes: order.map((e) => ({
            id: e.key,
            value: `${e.key}:${e.value}`,
          })),
          prev: true,
          marks,
          pointers: order.length
            ? [
                { label: "front", index: 0, tone: "primary" },
                { label: "back", index: order.length - 1, tone: "muted" },
              ]
            : [],
        },
      ],
      caption:
        caption ??
        `map: { ${order
          .map((e) => e.key)
          .sort()
          .join(", ")} }  ·  ${order.length}/${capacity} slots`,
    });
    r.push({
      title: "Two structures, one job",
      kind: "idea",
      line: "init",
      text: `The map jumps straight to any key's node. The doubly linked list keeps keys in order of use: front is newest, back is the one to evict. Capacity is ${capacity}.`,
      visual: view(),
    });
    let evictAsked = false;
    ops.forEach((o, n) => {
      const call =
        o.op === "get" ? `get(${o.key})` : `put(${o.key}, ${o.value})`;
      const at = order.findIndex((e) => e.key === o.key);
      if (o.op === "get") {
        if (at < 0) {
          r.push({
            title: `${call} → -1`,
            kind: "step",
            line: "miss",
            text: `${o.key} is not in the map. It was evicted earlier or never added, so this is a miss.`,
            visual: view(),
          });
          return;
        }
        r.push({
          title: call,
          kind: "step",
          line: "touch",
          text: `The map gives us ${o.key}'s node at once. Unhook it from position ${at + 1}...`,
          visual: view({ [at]: "active" }),
        });
        const [e] = order.splice(at, 1);
        order.unshift(e);
        r.push({
          title: `${call} → ${e.value}`,
          kind: "step",
          line: "hit",
          text: `...and move it to the front. ${o.key} is now the most recently used.`,
          visual: view({ 0: "found" }),
          vars: vars({ key: o.key, returned: e.value }),
        });
        return;
      }
      if (at >= 0) {
        order[at] = { key: o.key, value: o.value! };
        r.push({
          title: call,
          kind: "step",
          line: "update",
          text: `${o.key} already exists. Overwrite its value with ${o.value}.`,
          visual: view({ [at]: "active" }),
        });
        const [e] = order.splice(at, 1);
        order.unshift(e);
        r.push({
          title: `${o.key} refreshed`,
          kind: "step",
          line: "update",
          text: `Updating counts as a use, so ${o.key} moves to the front.`,
          visual: view({ 0: "found" }),
        });
        return;
      }
      if (order.length === capacity) {
        const victim = order[order.length - 1].key;
        r.push({
          title: `${call}: cache full`,
          kind: "step",
          line: "evict",
          text: `All ${capacity} slots are used and ${o.key} is new. Someone has to go.`,
          visual: view({ [order.length - 1]: "swap" }),
          predict: !evictAsked
            ? ((evictAsked = true),
              ask(
                `Which key gets evicted to make room for ${o.key}?`,
                victim,
                order.slice(0, -1).map((e) => e.key),
                `${victim} sits at the back: it was used least recently. Popping the back of a doubly linked list is O(1).`,
                n,
              ))
            : undefined,
        });
        order.pop();
        r.push({
          title: `Evict ${victim}`,
          kind: "step",
          line: "evict",
          text: `Pop ${victim} off the back and delete it from the map.`,
          visual: view(),
        });
      }
      order.unshift({ key: o.key, value: o.value! });
      r.push({
        title: call,
        kind: "step",
        line: "insert",
        text: `Push ${o.key} on the front and store its node in the map.`,
        visual: view({ 0: "found" }),
      });
    });
    r.push({
      title: "Every call was O(1)",
      kind: "result",
      line: "def",
      text: `Final order: ${order.map((e) => e.key).join(", ")}. The map avoids searching, and the doubly linked list lets us unhook any node without walking to it.`,
      visual: view(),
    });
    return r.frames;
  },
  takeaways: [
    "Map for lookup, doubly linked list for recency.",
    "Every get or put moves the key to the front.",
    "Evict from the back when full.",
  ],
  practice: ["LRU Cache"],
};
export default lesson;
