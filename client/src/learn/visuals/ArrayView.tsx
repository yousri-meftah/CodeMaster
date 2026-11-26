import { LayoutGroup, motion } from "framer-motion";
import type { ArrayVisual, CellMark } from "../types";
import { barClasses, markClasses } from "./tones";

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

function markFor(visual: ArrayVisual, index: number): CellMark | undefined {
  const mark = visual.marks?.[index];
  if (mark) return mark;
  if (visual.range && (index < visual.range[0] || index > visual.range[1]))
    return "dim";
  return undefined;
}

const pointerTone = {
  primary: "bg-primary text-primary-foreground",
  accent: "bg-amber-500 text-white",
  muted: "bg-muted-foreground text-background",
} as const;

function Pointers({
  visual,
  index,
  rows,
}: {
  visual: ArrayVisual;
  index: number;
  rows: number;
}) {
  if (!rows) return null;
  const here = (visual.pointers ?? []).filter((p) => p.index === index);
  return (
    <div
      className="flex flex-col items-center gap-1"
      style={{ minHeight: rows * 22 }}
    >
      {here.map((p) => (
        <motion.span
          layoutId={`ptr-${p.label}`}
          transition={spring}
          key={p.label}
          className={`whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none shadow-sm sm:text-[11px] ${pointerTone[p.tone ?? "primary"]}`}
        >
          ▲ {p.label}
        </motion.span>
      ))}
    </div>
  );
}

export default function ArrayView({ visual }: { visual: ArrayVisual }) {
  const max = Math.max(1, ...visual.items.map((item) => item.value));
  const pointers = visual.pointers ?? [];
  const rows = pointers.length
    ? Math.max(
        ...pointers.map(
          (p) => pointers.filter((q) => q.index === p.index).length,
        ),
      )
    : 0;

  return (
    <LayoutGroup>
      <div className="flex w-full flex-col items-center gap-6">
        {visual.mode === "bars" ? (
          <div className="flex w-full max-w-2xl items-end justify-center gap-1 sm:gap-2">
            {visual.items.map((item, index) => {
              const mark = markFor(visual, index);
              return (
                <motion.div
                  layout
                  transition={spring}
                  key={item.id}
                  className="flex min-w-0 flex-1 flex-col items-center gap-1"
                  style={{ maxWidth: 56 }}
                >
                  <div className="flex h-40 w-full flex-col items-center justify-end gap-1 sm:h-52">
                    <span className="text-[10px] font-semibold tabular-nums text-muted-foreground sm:text-xs">
                      {item.label ?? item.value}
                    </span>
                    <div
                      className={`w-full rounded-t-md transition-colors duration-300 ${barClasses[mark ?? "none"]}`}
                      style={{
                        height: `${Math.max(6, (item.value / max) * 88)}%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] tabular-nums text-muted-foreground">
                    {index}
                  </span>
                  <Pointers visual={visual} index={index} rows={rows} />
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="w-full">
            <div className="mx-auto flex w-full justify-center gap-1 sm:gap-2">
              {visual.items.map((item, index) => {
                const mark = markFor(visual, index);
                return (
                  <motion.div
                    layout
                    transition={spring}
                    key={item.id}
                    className="flex min-w-0 max-w-[3.5rem] flex-1 flex-col items-center gap-1"
                  >
                    <div
                      className={`flex aspect-square w-full items-center justify-center rounded-lg border-2 text-xs font-bold tabular-nums transition-colors duration-300 sm:text-base ${
                        mark ? markClasses[mark] : "border-border bg-card"
                      }`}
                    >
                      {item.label ?? item.value}
                    </div>
                    <span className="text-[10px] tabular-nums text-muted-foreground">
                      {index}
                    </span>
                    <Pointers visual={visual} index={index} rows={rows} />
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {visual.buffer && (
          <div className="w-full">
            <p className="mb-2 text-center text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {visual.buffer.label}
            </p>
            <div className="w-full overflow-x-auto pb-1">
              <div className="mx-auto flex w-max gap-1.5 px-2 sm:gap-2">
                {visual.buffer.items.map((item, index) => (
                  <motion.div
                    key={index}
                    initial={false}
                    animate={{ scale: item ? 1 : 0.92 }}
                    className={`flex h-9 w-9 items-center justify-center rounded-md border-2 border-dashed text-xs font-bold tabular-nums sm:h-11 sm:w-11 sm:text-sm ${
                      item
                        ? "border-emerald-500 bg-emerald-500/15"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {item ? (item.label ?? item.value) : ""}
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </LayoutGroup>
  );
}
