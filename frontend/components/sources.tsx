"use client";

import { ExternalLink } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { Citation } from "@/lib/types";
import { LABEL } from "@/lib/styles";
import { formatDate } from "@/lib/utils";

interface Props {
  citations: Citation[];
  idPrefix: string;
  open: string[];
  onOpenChange: (open: string[]) => void;
}

/** One row per cited provision; opening it shows the text, document, date and ontario.ca link. */
export function Sources({ citations, idPrefix, open, onOpenChange }: Props) {
  return (
    <section aria-labelledby={`${idPrefix}-heading`}>
      <h3 id={`${idPrefix}-heading`} className={`${LABEL} mb-1 text-gold`}>
        Where this comes from
      </h3>
      <Accordion type="multiple" value={open} onValueChange={onOpenChange}>
        {citations.map((c, i) => (
          <AccordionItem key={c.locator} value={`src-${i}`} id={`${idPrefix}-${i}`} className="scroll-mt-24">
            <AccordionTrigger className="hover:no-underline">
              <span className="flex min-w-0 items-start gap-3 text-left">
                <span className="mt-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-sun/70 px-1.5 font-mono text-[11px] font-medium text-ink">
                  {i + 1}
                </span>
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <span className="block font-mono text-[13px] font-medium">{c.locator}</span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {c.document}
                  </span>
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="sm:pl-8">
              <blockquote className="rounded-[20px] border border-sand bg-cream p-4 font-mono text-[12.5px] leading-[1.8] whitespace-pre-line text-stone">
                {c.text}
              </blockquote>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>Law as of {formatDate(c.consolidated)}</span>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-gold underline decoration-gold/35 underline-offset-4 hover:opacity-70 pointer-coarse:min-h-11 max-sm:min-h-11"
                >
                  Read the full rule <ExternalLink className="size-3" />
                </a>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
