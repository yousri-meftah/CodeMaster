import type { CellMark, TreeVisual } from "../types";

export type BNode = {
  id: string;
  val: number;
  left: BNode | null;
  right: BNode | null;
};

let counter = 0;
export const node = (val: number): BNode => ({
  id: `t${counter++}-${val}`,
  val,
  left: null,
  right: null,
});

/** Build a BST by inserting values in order (duplicates go right). */
export const buildBST = (values: number[]): BNode | null => {
  let root: BNode | null = null;
  values.forEach((v, i) => {
    const n: BNode = { id: `b${i}`, val: v, left: null, right: null };
    if (!root) {
      root = n;
      return;
    }
    let cur: BNode = root;
    for (;;) {
      if (v < cur.val) {
        if (!cur.left) {
          cur.left = n;
          break;
        }
        cur = cur.left;
      } else {
        if (!cur.right) {
          cur.right = n;
          break;
        }
        cur = cur.right;
      }
    }
  });
  return root;
};

/** Build a tree from level-order values, null = missing child. */
export const fromLevelOrder = (values: (number | null)[]): BNode | null => {
  if (!values.length || values[0] === null) return null;
  const nodes = values.map((v, i) =>
    v === null
      ? null
      : ({ id: `n${i}`, val: v, left: null, right: null } as BNode),
  );
  let child = 1;
  for (let i = 0; i < nodes.length && child < nodes.length; i++) {
    const n = nodes[i];
    if (!n) continue;
    n.left = nodes[child++] ?? null;
    if (child < nodes.length) n.right = nodes[child++] ?? null;
  }
  return nodes[0];
};

export const height = (n: BNode | null): number =>
  n ? 1 + Math.max(height(n.left), height(n.right)) : 0;
export const inorder = (n: BNode | null, out: BNode[] = []): BNode[] => {
  if (n) {
    inorder(n.left, out);
    out.push(n);
    inorder(n.right, out);
  }
  return out;
};
export const allNodes = (n: BNode | null): BNode[] => inorder(n);

/** Lay out a binary tree: x from in-order rank, y from depth. */
export const treeVisual = (
  root: BNode | null,
  opts: {
    marks?: Record<string, CellMark>;
    edgeMarks?: Record<string, "active" | "path">;
    output?: TreeVisual["output"];
    sub?: Record<string, string>;
    caption?: string;
    extra?: {
      id: string;
      label: string;
      parent?: string;
      side?: "left" | "right";
    }[];
  } = {},
): TreeVisual => {
  const order = inorder(root);
  const n = Math.max(order.length, 1);
  const depth: Record<string, number> = {};
  const walk = (x: BNode | null, d: number) => {
    if (!x) return;
    depth[x.id] = d;
    walk(x.left, d + 1);
    walk(x.right, d + 1);
  };
  walk(root, 0);
  const span = Math.min(88, (n - 1) * 13);
  const x0 = 50 - span / 2;
  const nodes = order.map((t, i) => ({
    id: t.id,
    label: `${t.val}`,
    x: n === 1 ? 50 : x0 + (i * span) / (n - 1),
    y: 8 + depth[t.id] * 13,
    sub: opts.sub?.[t.id],
  }));
  const edges: [string, string][] = [];
  order.forEach((t) => {
    if (t.left) edges.push([t.id, t.left.id]);
    if (t.right) edges.push([t.id, t.right.id]);
  });
  const h = Math.max(...nodes.map((p) => p.y), 8) + (opts.sub ? 12 : 8);
  return {
    kind: "tree",
    nodes,
    edges,
    marks: opts.marks,
    edgeMarks: opts.edgeMarks,
    output: opts.output,
    height: Math.max(h, 30),
    caption: opts.caption,
  };
};

/** Lay out a complete binary tree stored in an array (heaps, segment trees). */
export const heapVisual = (
  arr: (number | string)[],
  opts: {
    marks?: Record<number, CellMark>;
    arrayLabel?: string;
    ids?: string[];
    output?: TreeVisual["output"];
    showArray?: boolean;
    sub?: (i: number) => string | undefined;
    caption?: string;
  } = {},
): TreeVisual => {
  const nodes = arr.map((v, i) => {
    const level = Math.floor(Math.log2(i + 1));
    const first = 2 ** level - 1;
    const slots = 2 ** level;
    const x = ((i - first + 0.5) / slots) * 92 + 4;
    return {
      id: opts.ids?.[i] ?? `h${i}`,
      label: `${v}`,
      x,
      y: 8 + level * 14,
      sub: opts.sub?.(i),
    };
  });
  const edges: [string, string][] = [];
  for (let i = 1; i < arr.length; i++)
    edges.push([nodes[Math.floor((i - 1) / 2)].id, nodes[i].id]);
  const marks: Record<string, CellMark> = {};
  Object.entries(opts.marks ?? {}).forEach(([i, m]) => {
    if (nodes[+i]) marks[nodes[+i].id] = m;
  });
  const h =
    (arr.length ? Math.max(...nodes.map((p) => p.y)) : 8) + (opts.sub ? 12 : 8);
  return {
    kind: "tree",
    nodes,
    edges,
    marks,
    height: Math.max(h, 24),
    output: opts.output,
    caption: opts.caption,
    array:
      opts.showArray === false
        ? undefined
        : {
            label: opts.arrayLabel ?? "array",
            items: arr.map(String),
            marks: opts.marks,
          },
  };
};

export type GNode = { id: string; label: string; sub?: string; kids: GNode[] };

/** Lay out any rooted tree: leaves spread evenly, parents centred over children. */
export const layoutTree = (
  root: GNode,
  opts: {
    marks?: Record<string, CellMark>;
    output?: TreeVisual["output"];
    caption?: string;
    visible?: Set<string>;
    dy?: number;
  } = {},
): TreeVisual => {
  const dy = opts.dy ?? 13;
  const vis = (n: GNode) => !opts.visible || opts.visible.has(n.id);
  const count = (n: GNode): number =>
    n.kids.length ? n.kids.reduce((s, k) => s + count(k), 0) : 1;
  const leaves = count(root);
  const gap = Math.min(13, 92 / Math.max(leaves - 1, 1));
  const x0 = 50 - (gap * (leaves - 1)) / 2;
  let i = 0;
  let maxD = 0;
  const nodes: TreeVisual["nodes"] = [];
  const edges: [string, string][] = [];
  const place = (n: GNode, d: number): number => {
    let x: number;
    if (!n.kids.length) x = x0 + gap * i++;
    else {
      const xs = n.kids.map((k) => place(k, d + 1));
      x = (xs[0] + xs[xs.length - 1]) / 2;
      n.kids.forEach((k) => vis(n) && vis(k) && edges.push([n.id, k.id]));
    }
    if (vis(n)) {
      maxD = Math.max(maxD, d);
      nodes.push({ id: n.id, label: n.label, x, y: 8 + d * dy, sub: n.sub });
    }
    return x;
  };
  place(root, 0);
  const hasSub = nodes.some((n) => n.sub);
  return {
    kind: "tree",
    nodes,
    edges,
    marks: opts.marks,
    output: opts.output,
    caption: opts.caption,
    height: 8 + maxD * dy + (hasSub ? 12 : 8),
  };
};
