"use client";

import { Scale } from "lucide-react";
import { useEffect, useState } from "react";

import { health } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Pings /api/health on load, which also starts a cold function before the first question. */
function HealthBadge() {
  const [state, setState] = useState<"waking" | "ready" | "down">("waking");
  const [chunks, setChunks] = useState(0);

  useEffect(() => {
    let live = true;
    health()
      .then((h) => {
        if (!live) return;
        setChunks(h.chunks);
        setState("ready");
      })
      .catch(() => live && setState("down"));
    return () => {
      live = false;
    };
  }, []);

  const label = {
    waking: "Starting up",
    ready: `Ready · ${chunks.toLocaleString("en-CA")} provisions`,
    down: "Offline",
  }[state];
  const dot = { waking: "bg-amber-400 animate-pulse", ready: "bg-emerald-500", down: "bg-red-500" }[
    state
  ];

  return (
    <span className="inline-flex items-center gap-2 rounded-full border bg-card px-2.5 py-1 text-xs text-muted-foreground">
      <span className={cn("size-2 rounded-full", dot)} />
      {label}
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Scale className="size-4" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-none">InsuranceRAG</p>
            <p className="mt-1 text-xs text-muted-foreground">Ontario auto insurance law</p>
          </div>
        </div>
        <HealthBadge />
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto max-w-3xl space-y-2 px-4 py-6 text-xs leading-5 text-muted-foreground">
        <p>
          General information only, not insurance or legal advice. Answers quote Ontario
          legislation reproduced under King&apos;s Printer terms; this is not an official version.
          Check each source on ontario.ca.
        </p>
        <p>
          Privacy: personal details are removed from your question before it is sent to Google
          Vertex AI, whose endpoint is global. Request logs are kept for 30 days. No account, no
          history.
        </p>
        <p>
          <a
            href="https://github.com/sakib078/InsuranceRAG"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary hover:underline"
          >
            Source code and evaluation
          </a>
        </p>
      </div>
    </footer>
  );
}
