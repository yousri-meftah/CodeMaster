import { LayoutGroup, motion } from "framer-motion";
import type { ListVisual } from "../types";
import { markClasses } from "./tones";

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;
const pointerTone = {
  primary: "bg-primary text-primary-foreground",
  accent: "bg-amber-500 text-white",
  muted: "bg-muted-foreground text-background",
} as const;

function Link({
  dir,
  double,
}: {
  dir: "right" | "left" | "none";
  double?: boolean;
}) {
  return (
    <div
      className="flex w-5 shrink-0 items-center justify-center text-base font-bold text-muted-foreground sm:w-8 sm:text-lg"
      aria-hidden
    >
      {dir === "none" ? (
        <span className="opacity-30">·</span>
      ) : double ? (
        "⇄"
      ) : dir === "right" ? (
        "→"
      ) : (
        "←"
      )}
    </div>
  );
}

export default function ListView({ visual }: { visual: ListVisual }) {
  return (
    <LayoutGroup>
      <div className="flex w-full flex-col items-center gap-8">
        {visual.lists.map((list, li) => {
          const n = list.nodes.length;
          const next =
            list.next ?? list.nodes.map((_, i) => (i + 1 < n ? i + 1 : null));
          const pointers = list.pointers ?? [];
          const nullPointers = pointers.filter((p) => p.index === null);
          return (
            <div key={li} className="w-full">
              {list.label && (
                <p className="mb-2 text-center text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {list.label}
                </p>
              )}
              <div className="w-full overflow-x-auto pb-1">
                <div className="mx-auto flex w-max items-start px-2">
                  {list.nodes.map((node, i) => {
                    const mark = list.marks?.[i];
                    const here = pointers.filter((p) => p.index === i);
                    let dir: "right" | "left" | "none" = "none";
                    if (i < n - 1) {
                      if (next[i] === i + 1) dir = "right";
                      else if (next[i + 1] === i) dir = "left";
                    }
                    return (
                      <div key={node.id} className="flex items-start">
                        <motion.div
                          layout
                          transition={spring}
                          className="flex flex-col items-center gap-1"
                        >
                          <div
                            className={`flex h-11 min-w-[2.75rem] items-center justify-center rounded-lg border-2 px-2 text-sm font-bold tabular-nums transition-colors duration-300 sm:h-12 sm:min-w-[3rem] ${
                              mark ? markClasses[mark] : "border-border bg-card"
                            }`}
                          >
                            {node.value}
                          </div>
                          <div className="flex min-h-[1.25rem] flex-col items-center gap-1">
                            {here.map((p) => (
                              <motion.span
                                key={p.label}
                                layoutId={`lp-${li}-${p.label}`}
                                transition={spring}
                                className={`whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${pointerTone[p.tone ?? "primary"]}`}
                              >
                                ▲ {p.label}
                              </motion.span>
                            ))}
                          </div>
                        </motion.div>
                        {i < n - 1 ? (
                          <div className="pt-3">
                            <Link
                              dir={dir}
                              double={list.prev && dir !== "none"}
                            />
                          </div>
                        ) : (
                          <div className="flex items-start pt-3">
                            <Link
                              dir={
                                next[i] === null || list.cycleTo !== undefined
                                  ? "right"
                                  : "none"
                              }
                            />
                            <div className="flex flex-col items-center gap-1">
                              <span
                                className={`flex h-11 items-center rounded-lg border-2 border-dashed px-2 text-xs font-semibold sm:h-12 ${
                                  list.cycleTo !== undefined
                                    ? "border-rose-500 text-rose-600 dark:text-rose-400"
                                    : "border-border text-muted-foreground"
                                }`}
                                style={{ marginTop: -12 }}
                              >
                                {list.cycleTo !== undefined
                                  ? `↺ ${list.nodes[list.cycleTo]?.value}`
                                  : "null"}
                              </span>
                              {nullPointers.map((p) => (
                                <motion.span
                                  key={p.label}
                                  layoutId={`lp-${li}-${p.label}`}
                                  transition={spring}
                                  className={`whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${pointerTone[p.tone ?? "primary"]}`}
                                >
                                  ▲ {p.label}
                                </motion.span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {n === 0 && (
                    <span className="flex h-11 items-center rounded-lg border-2 border-dashed px-3 text-xs font-semibold text-muted-foreground">
                      empty (null)
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
