import { useEffect, useMemo, useRef } from "react";
import { parseCode, tokenize } from "../code";
import { CODE_LANGUAGES, type CodeLanguage } from "../types";

const tokenClass = {
  kw: "text-violet-600 dark:text-violet-300",
  str: "text-emerald-700 dark:text-emerald-300",
  num: "text-amber-700 dark:text-amber-300",
  com: "text-muted-foreground italic",
  fn: "text-sky-700 dark:text-sky-300",
  plain: "",
} as const;

type Props = {
  code: Record<CodeLanguage, string>;
  language: CodeLanguage;
  onLanguageChange: (language: CodeLanguage) => void;
  activeKey?: string;
};

export default function CodePanel({ code, language, onLanguageChange, activeKey }: Props) {
  const lines = useMemo(() => parseCode(code[language]), [code, language]);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = scroller.current;
    const first = box?.querySelector<HTMLElement>("[data-active='true']");
    if (!box || !first) return;
    const top = first.offsetTop - box.clientHeight / 3;
    box.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [activeKey, language]);

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex gap-1 overflow-x-auto border-b px-2 pt-2" role="tablist" aria-label="Code language">
        {CODE_LANGUAGES.map((lang) => (
          <button
            key={lang.id}
            role="tab"
            aria-selected={language === lang.id}
            onClick={() => onLanguageChange(lang.id)}
            className={`whitespace-nowrap rounded-t-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              language === lang.id ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {lang.label}
          </button>
        ))}
      </div>
      <div ref={scroller} className="relative max-h-80 overflow-auto bg-muted/40 py-2 font-mono text-[12px] leading-6 sm:text-[13px]">
        {lines.map((line, i) => {
          const active = Boolean(activeKey) && line.key === activeKey;
          return (
            <div
              key={i}
              data-active={active}
              className={`flex border-l-[3px] pr-4 transition-colors duration-200 ${
                active ? "border-primary bg-primary/15" : "border-transparent"
              }`}
            >
              <span className="w-9 shrink-0 select-none pr-3 text-right text-muted-foreground/60">{i + 1}</span>
              <code className="whitespace-pre">
                {tokenize(line.text, language).map((t, k) => (
                  <span key={k} className={tokenClass[t.type]}>
                    {t.text}
                  </span>
                ))}
              </code>
            </div>
          );
        })}
      </div>
    </div>
  );
}
