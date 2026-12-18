import { Globe, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { WebBlock } from "@/lib/types";
import { formatDate, hostname } from "@/lib/utils";

/** Public pages shown beneath a refusal: never part of the answer, always labelled unverified. */
export function WebResults({ web }: { web: WebBlock }) {
  return (
    <section aria-labelledby="web-heading" className="space-y-3 rounded-lg bg-muted/60 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Globe className="size-4 text-muted-foreground" />
        <h3 id="web-heading" className="text-sm font-semibold">
          Related public web pages
        </h3>
        <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
          <TriangleAlert /> Unverified
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        Not checked against the law and not part of the answer. Open a page to judge it yourself.
      </p>
      {web.summary && <p className="rounded-md bg-card p-3 text-sm leading-6">{web.summary}</p>}
      <ul className="space-y-2">
        {web.results.map((r) => (
          <li key={r.url} className="rounded-md border bg-card p-3 [overflow-wrap:anywhere]">
            <a
              href={r.url}
              target="_blank"
              rel="noreferrer nofollow"
              className="inline-block py-1 font-medium text-primary hover:underline pointer-coarse:py-2.5 max-sm:py-2.5"
            >
              {r.title}
            </a>
            <p className="text-xs text-muted-foreground">
              {hostname(r.url)}
              {r.date && ` · ${formatDate(r.date)}`}
            </p>
            {r.passages[0] && <p className="mt-1.5 line-clamp-3 text-sm">{r.passages[0]}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
