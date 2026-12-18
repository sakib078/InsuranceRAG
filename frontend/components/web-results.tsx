import { Globe, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { WebBlock } from "@/lib/types";
import { LABEL } from "@/lib/styles";
import { formatDate, hostname } from "@/lib/utils";

/** Public pages shown beneath a refusal: never part of the answer, always labelled unverified. */
export function WebResults({ web }: { web: WebBlock }) {
  return (
    <section aria-labelledby="web-heading" className="space-y-3 rounded-[22px] border border-sand bg-cream p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Globe className="size-4 text-muted-foreground" />
        <h3 id="web-heading" className="text-sm font-semibold">
          Related public web pages
        </h3>
        <Badge variant="outline" className={`${LABEL} rounded-full border-gold-soft bg-white text-gold`}>
          <TriangleAlert /> Unverified
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        Not checked against the law and not part of the answer. Open a page to judge it yourself.
      </p>
      {web.summary && <p className="rounded-2xl bg-white p-3 text-sm leading-6">{web.summary}</p>}
      <ul className="space-y-2">
        {web.results.map((r) => (
          <li key={r.url} className="rounded-2xl border border-sand/70 bg-white p-3 [overflow-wrap:anywhere]">
            <a
              href={r.url}
              target="_blank"
              rel="noreferrer nofollow"
              className="inline-block py-1 font-semibold text-ink underline decoration-gold/35 underline-offset-4 hover:opacity-70 pointer-coarse:py-2.5 max-sm:py-2.5"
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
