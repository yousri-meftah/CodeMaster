import type { BitsVisual } from "../types";
import { markClasses } from "./tones";

export default function BitsView({ visual }: { visual: BitsVisual }) {
  const width = Math.max(...visual.rows.map((r) => r.width ?? 8));
  return (
    <div className="w-full overflow-x-auto">
      <div className="mx-auto w-max space-y-2">
        <div
          className="grid items-center gap-1"
          style={{ gridTemplateColumns: `minmax(0, 5rem) repeat(${width}, min(2rem, calc((100vw - 14rem) / ${width}))) 3rem` }}
        >
          <span />
          {Array.from({ length: width }).map((_, i) => (
            <span
              key={i}
              className="text-center text-[9px] text-muted-foreground"
            >
              {width - 1 - i}
            </span>
          ))}
          <span />
          {visual.rows.map((row) => {
            const w = row.width ?? width;
            const bits = Array.from({ length: width }).map((_, i) => {
              const pos = width - 1 - i;
              return pos < w ? (row.value >> pos) & 1 : null;
            });
            return (
              <div key={row.label} className="contents">
                <span className="truncate pr-2 text-right font-mono text-xs font-semibold text-muted-foreground">
                  {row.label}
                </span>
                {bits.map((b, i) => {
                  const pos = width - 1 - i;
                  const mark = row.marks?.[pos];
                  return (
                    <span
                      key={i}
                      className={`flex aspect-square w-full items-center justify-center rounded-md border-2 font-mono text-sm font-bold transition-colors duration-300 ${
                        b === null
                          ? "border-transparent"
                          : mark
                            ? markClasses[mark]
                            : b
                              ? "border-primary/60 bg-primary/10"
                              : "border-border bg-card text-muted-foreground"
                      }`}
                    >
                      {b ?? ""}
                    </span>
                  );
                })}
                <span className="pl-2 font-mono text-xs font-bold tabular-nums">
                  = {row.value}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
