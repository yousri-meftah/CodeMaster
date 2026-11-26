import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import type { InputSpec } from "../types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props<I> = { spec: InputSpec<I>; value: I; onChange: (value: I) => void };

export default function InputPanel<I>({ spec, value, onChange }: Props<I>) {
  const [text, setText] = useState(spec.format(value));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setText(spec.format(value)), [spec, value]);

  const run = () => {
    const parsed = spec.parse(text);
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }
    setError(null);
    onChange(parsed.value);
  };

  const current = spec.format(value);

  return (
    <div className="space-y-4 p-4">
      <div>
        <p className="text-sm font-semibold">{spec.label}</p>
        <p className="text-xs text-muted-foreground">{spec.hint}</p>
      </div>
      {spec.presets && (
        <div className="flex flex-wrap gap-2">
          {spec.presets.map((preset) => {
            const selected = spec.format(preset.value) === current;
            return (
              <button
                key={preset.label}
                onClick={() => {
                  setError(null);
                  onChange(preset.value);
                }}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  selected ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary hover:text-primary"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}
      {spec.freeText !== false && (
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            run();
          }}
        >
          <Input
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label={spec.label}
            aria-invalid={Boolean(error)}
            className="font-mono"
          />
          <Button type="submit" size="sm" className="shrink-0 gap-1">
            <Play className="h-3.5 w-3.5" /> Run
          </Button>
        </form>
      )}
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
      <p className="text-xs text-muted-foreground">The walkthrough is regenerated from your input by the real algorithm.</p>
    </div>
  );
}
