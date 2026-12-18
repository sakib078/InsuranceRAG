"use client";

import { useEffect, useRef, useState } from "react";

import { Composer } from "@/components/ask-form";
import { SiteFooter, SiteHeader } from "@/components/site";
import { EmptyChat, LimitsNotice, Thread, type Turn } from "@/components/thread";
import { useCountdown, useElapsed } from "@/hooks/use-seconds";
import { ask, AskError } from "@/lib/api";
import { takePending } from "@/lib/pending";

const LANDING_URL = process.env.NEXT_PUBLIC_LANDING_URL || "/";

export default function Home() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [retryUntil, setRetryUntil] = useState(0);
  const inflight = useRef<AbortController | null>(null);
  const nextId = useRef(0);
  const busy = turns.at(-1)?.status === "loading";
  const elapsed = useElapsed(busy);
  const wait = useCountdown(retryUntil);

  function update(id: string, patch: Partial<Turn>) {
    setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)));
  }

  async function onAsk(question: string) {
    if (busy) return;
    const controller = new AbortController();
    inflight.current = controller;
    const id = String(++nextId.current);
    setTurns((all) => [...all, { id, question, status: "loading" }]);
    try {
      update(id, { status: "done", result: await ask(question, controller.signal) });
    } catch (err) {
      if (controller.signal.aborted) return;
      const error = err instanceof AskError ? err : new AskError(0);
      update(id, { status: "error", error });
      if (error.retryAfter) setRetryUntil(Date.now() + error.retryAfter * 1000);
    }
  }

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const question = takePending();
    if (question) onAsk(question);
  }, []);

  function clear() {
    inflight.current?.abort();
    inflight.current = null;
    setTurns([]);
  }

  function logout() {
    clear();
    window.location.assign(LANDING_URL);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader onNewChat={clear} onLogout={logout} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
        <LimitsNotice />
        {turns.length === 0 ? (
          <EmptyChat onAsk={onAsk} />
        ) : (
          <Thread turns={turns} elapsed={elapsed} wait={wait} />
        )}
      </main>
      <SiteFooter />
      <Composer busy={busy} waitSeconds={wait} onAsk={onAsk} />
    </div>
  );
}
