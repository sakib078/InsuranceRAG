"use client";

import { ExternalLink } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { Citation } from "@/lib/types";
import { formatDate } from "@/lib/utils";

interface Props {
  citations: Citation[];
  open: string[];
  onOpenChange: (open: string[]) => void;
}

/** One row per cited provision; opening it shows the text, document, date and ontario.ca link. */
export function Sources({ citations, open, onOpenChange }: Props) {
  return (
    <section aria-labelledby="sources-heading">
      <h3 id="sources-heading" className="mb-1 text-sm font-semibold">
        Sources
      </h3>
      <Accordion type="multiple" value={open} onValueChange={onOpenChange}>
        {citations.map((c, i) => (
          <AccordionItem key={c.locator} value={`src-${i}`} id={`src-${i}`} className="scroll-mt-24">
            <AccordionTrigger className="hover:no-underline">
              <span className="flex items-start gap-3 text-left">
                <span className="mt-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-primary/10 px-1.5 text-xs font-semibold text-primary">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-medium">{c.locator}</span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {c.document}
                  </span>
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="pl-8">
              <blockquote className="border-l-2 border-primary/30 pl-4 text-sm leading-6 whitespace-pre-line">
                {c.text}
              </blockquote>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>Consolidated {formatDate(c.consolidated)}</span>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  Read it on ontario.ca <ExternalLink className="size-3" />
                </a>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
