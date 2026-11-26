import type { GridVisual } from "../types";
import { markClasses } from "./tones";

const extra = {
  wall: "border-foreground/70 bg-foreground/70 text-background",
  path: "border-primary bg-primary/30 text-foreground",
  queen: "border-violet-500 bg-violet-500/20 text-foreground",
} as const;

export default function GridView({ visual }: { visual: GridVisual }) {
  const rows = visual.cells.length;
  const cols = visual.cells[0]?.length ?? 0;
  const hasRowLabels = Boolean(visual.rowLabels);
  const max = cols > 10 ? "2rem" : cols > 7 ? "2.5rem" : "3rem";
  // Shrink cells on narrow screens so the whole table fits without sideways scrolling.
  const size = `min(${max}, calc((100vw - ${hasRowLabels ? "10rem" : "5rem"}) / ${cols}))`;
  return (
    <div className="flex w-full flex-col items-center gap-4">
      {visual.title && (
        <p className="text-center text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {visual.title}
        </p>
      )}
      <div className="w-full overflow-x-auto pb-1">
        <div
          className="mx-auto grid w-max gap-1"
          style={{
            gridTemplateColumns: `${hasRowLabels ? "auto " : ""}repeat(${cols}, minmax(0, ${size}))`,
          }}
        >
          {visual.colLabels && (
            <>
              {hasRowLabels && <span />}
              {visual.colLabels.map((c, i) => (
                <span
                  key={i}
                  className="truncate text-center text-[10px] font-semibold text-muted-foreground sm:text-[11px]"
                >
                  {c}
                </span>
              ))}
            </>
          )}
          {visual.cells.map((row, r) => (
            <div key={r} className="contents">
              {hasRowLabels && (
                <span className="flex items-center justify-end pr-1 text-[10px] font-semibold text-muted-foreground sm:text-[11px]">
                  {visual.rowLabels![r]}
                </span>
              )}
              {row.map((cell, c) => {
                const mark = visual.marks?.[`${r},${c}`];
                const cls = !mark
                  ? "border-border bg-card"
                  : mark in extra
                    ? extra[mark as keyof typeof extra]
                    : markClasses[mark as keyof typeof markClasses];
                return (
                  <div
                    key={c}
                    className={`flex aspect-square items-center justify-center rounded-md border-2 text-[11px] font-bold tabular-nums transition-colors duration-300 sm:text-sm ${cls}`}
                    style={{ width: size }}
                  >
                    {mark === "queen" ? "♛" : (cell ?? "")}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {visual.side && visual.side.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {visual.side.map((s) => (
            <span
              key={s.label}
              className="rounded-md border bg-card px-2 py-1 text-xs"
            >
              <span className="text-muted-foreground">{s.label}: </span>
              <span className="font-mono font-bold">{s.value}</span>
            </span>
          ))}
        </div>
      )}
      {rows === 0 && (
        <span className="text-xs text-muted-foreground">empty</span>
      )}
    </div>
  );
}
