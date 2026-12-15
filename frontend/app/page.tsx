"use client";

import { useRef, useState } from "react";

import { Answer } from "@/components/answer";
import { AskForm } from "@/components/ask-form";
import { SiteFooter, SiteHeader } from "@/components/site";
import { ErrorNotice, Loading } from "@/components/status";
import { useCountdown, useElapsed } from "@/hooks/use-seconds";
import { ask, AskError } from "@/lib/api";
import type { AskResponse } from "@/lib/types";

export default function Home() {
  const [asked, setAsked] = useState<string | null>(null);
  const [result, setResult] = useState<AskResponse | null>(null);
  const [error, setError] = useState<AskError | null>(null);
  const [busy, setBusy] = useState(false);
  const [retryUntil, setRetryUntil] = useState(0);
  const elapsed = useElapsed(busy);
  const wait = useCountdown(retryUntil);
  const inflight = useRef<AbortController | null>(null);

  async function onAsk(question: string) {
    inflight.current?.abort();
    const controller = new AbortController();
    inflight.current = controller;
    setAsked(question);
    setResult(null);
    setError(null);
    setBusy(true);
    try {
      setResult(await ask(question, controller.signal));
    } catch (err) {
      if (controller.signal.aborted) return;
      const failure = err instanceof AskError ? err : new AskError(0);
      setError(failure);
      if (failure.retryAfter) setRetryUntil(Date.now() + failure.retryAfter * 1000);
    } finally {
      if (inflight.current === controller) setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-10">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Ask about Ontario auto insurance
          </h1>
          <p className="text-muted-foreground">
            Answers come only from 20 Ontario laws, regulations and FSRA documents, and cite each
            provision so you can check it. If the documents don&apos;t cover it, you&apos;re told
            so.
          </p>
        </div>

        <AskForm busy={busy} waitSeconds={wait} onAsk={onAsk} />

        {asked && (busy || result || error) && (
          <p className="text-sm text-muted-foreground">
            You asked: <span className="font-medium text-foreground">{asked}</span>
          </p>
        )}
        {busy && <Loading seconds={elapsed} />}
        {error && <ErrorNotice error={error} waitSeconds={wait} />}
        {result && <Answer key={result.request_id} result={result} />}
      </main>
      <SiteFooter />
    </div>
  );
}
