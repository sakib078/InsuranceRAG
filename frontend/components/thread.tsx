"use client";

import { BookOpen, ExternalLink, MessageSquareText } from "lucide-react";
import { useEffect } from "react";

import { Answer } from "@/components/answer";
import { ErrorNotice, Loading } from "@/components/status";
import type { AskError } from "@/lib/api";
import { LIMITS } from "@/lib/copy";
import { CARD, LABEL } from "@/lib/styles";
import type { AskResponse } from "@/lib/types";

export interface Turn {
  id: string;
  question: string;
  status: "loading" | "done" | "error";
  result?: AskResponse;
  error?: AskError;
}

const YOU_GET = [
  { icon: MessageSquareText, text: "A plain-language answer" },
  { icon: BookOpen, text: "The exact rule it comes from" },
  { icon: ExternalLink, text: "A link to read that rule on ontario.ca" },
];

const EXAMPLES = [
  "Is physiotherapy covered after a minor injury?",
  "When can an insurer refuse to pay income replacement benefits?",
  "How long do I have to apply for accident benefits?",
];

/** What the tool can't do, shown once at the top of the chat. */
export function LimitsNotice() {
  return (
    <p
      role="note"
      className="rounded-2xl border border-sand bg-white/70 px-4 py-2.5 text-sm leading-6 text-stone"
    >
      <span className="font-semibold text-ink">{LIMITS.title}</span> {LIMITS.body}
    </p>
  );
}

/** The empty chat: what you get, and example questions to start with. */
export function EmptyChat({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <div className="my-auto space-y-8 py-6">
      <div className="space-y-4 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          Ask about Ontario auto insurance rules
        </h1>
        <ul className="flex flex-col items-center gap-2 text-sm text-muted-foreground sm:flex-row sm:justify-center sm:gap-5">
          {YOU_GET.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2">
              <Icon className="size-4 text-gold" />
              {text}
            </li>
          ))}
        </ul>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => onAsk(example)}
            className={`${CARD} p-5 text-left text-[15px] leading-6 transition hover:-translate-y-0.5 hover:border-gold-soft`}
          >
            <span className={`${LABEL} mb-2 block text-gold`}>Try asking</span>
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ThreadProps {
  turns: Turn[];
  elapsed: number;
  wait: number;
}

/** Questions on the right, answers on the left; scrolls to the newest turn. */
export function Thread({ turns, elapsed, wait }: ThreadProps) {
  const last = turns.at(-1);

  useEffect(() => {
    if (!last) return;
    document
      .getElementById(`turn-${last.id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [last?.id, last?.status]);

  return (
    <ol className="space-y-8">
      {turns.map((turn) => (
        <li key={turn.id} id={`turn-${turn.id}`} className="scroll-mt-20 space-y-3">
          <p className="ml-auto w-fit max-w-[85%] rounded-[22px] rounded-br-md bg-sun/60 px-4 py-2.5 text-[15px] leading-6 break-words whitespace-pre-wrap text-ink">
            {turn.question}
          </p>
          {turn.status === "loading" && <Loading seconds={elapsed} />}
          {turn.status === "error" && turn.error && (
            <ErrorNotice error={turn.error} waitSeconds={turn === last ? wait : 0} />
          )}
          {turn.status === "done" && turn.result && <Answer result={turn.result} />}
        </li>
      ))}
    </ol>
  );
}
