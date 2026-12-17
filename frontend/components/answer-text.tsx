"use client";

import type { ReactNode } from "react";

import type { Citation } from "@/lib/types";

/** NFKC folds the narrow no-break space the model writes into a plain one. */
const normalize = (locator: string) => locator.normalize("NFKC").replace(/\s+/g, " ").trim();

interface Props {
  text: string;
  citations: Citation[];
  onCite: (index: number) => void;
}

/** The answer with each `[locator]` turned into a numbered chip that opens its source. */
export function AnswerText({ text, citations, onCite }: Props) {
  const positions = new Map(citations.map((c, i) => [normalize(c.locator), i]));

  function render(paragraph: string, p: number) {
    const parts: ReactNode[] = [];
    let last = 0;
    for (const match of paragraph.matchAll(/\[([^\]]+)\]/g)) {
      const hits = match[1].split(/;\s*/).map((l) => positions.get(normalize(l)));
      if (hits.some((h) => h === undefined)) continue;
      parts.push(paragraph.slice(last, match.index));
      for (const hit of hits as number[]) {
        parts.push(
          <button
            key={`${p}-${match.index}-${hit}`}
            type="button"
            onClick={() => onCite(hit)}
            title={citations[hit].locator}
            aria-label={`Source ${hit + 1}: ${citations[hit].locator}`}
            className="relative mx-0.5 inline-flex h-5 min-w-5 -translate-y-px after:absolute after:-inset-3 after:content-[''] items-center justify-center rounded-md bg-primary/10 px-1.5 align-middle text-xs font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
          >
            {hit + 1}
          </button>,
        );
      }
      last = (match.index ?? 0) + match[0].length;
    }
    parts.push(paragraph.slice(last));
    return parts;
  }

  return (
    <div className="space-y-3 text-[15px] leading-7 [overflow-wrap:anywhere]">
      {text.split(/\n{2,}/).map((paragraph, p) => (
        <p key={p}>{render(paragraph, p)}</p>
      ))}
    </div>
  );
}
