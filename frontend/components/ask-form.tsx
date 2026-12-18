"use client";

import { ArrowUp, Loader2 } from "lucide-react";
import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MAX_QUESTION } from "@/lib/types";

interface Props {
  busy: boolean;
  waitSeconds: number;
  onAsk: (question: string) => void;
}

/** The question box docked at the bottom: 500-character limit, Enter to send, empties once sent. */
export function Composer({ busy, waitSeconds, onAsk }: Props) {
  const [question, setQuestion] = useState("");
  const trimmed = question.trim();
  const blocked = busy || waitSeconds > 0;

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (blocked || !trimmed) return;
    onAsk(trimmed);
    setQuestion("");
  }

  return (
    <div className="sticky bottom-0 z-10 bg-gradient-to-t from-background from-70% to-background/0 pt-4">
      <form
        onSubmit={submit}
        className="mx-auto w-full max-w-3xl px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)]"
      >
        <div className="flex items-end gap-2 rounded-[28px] bg-white p-1.5 pl-3 shadow-[0_24px_48px_-24px_rgba(10,10,10,0.3)] ring-1 ring-ink/5 transition focus-within:ring-2 focus-within:ring-gold-soft">
          <label htmlFor="question" className="sr-only">
            Your question
          </label>
          <Textarea
            id="question"
            rows={1}
            value={question}
            maxLength={MAX_QUESTION}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Ask a question"
            className="max-h-40 min-h-11 flex-1 resize-none border-0 bg-transparent px-2 py-2.5 text-base shadow-none focus-visible:ring-0 md:text-base"
          />
          <Button
            type="submit"
            size="icon"
            disabled={blocked || !trimmed}
            aria-label={waitSeconds > 0 ? `Wait ${waitSeconds} seconds` : "Send"}
            className="size-11 shrink-0 rounded-full ring-1 ring-ink/10"
          >
            {busy ? (
              <Loader2 className="animate-spin" />
            ) : waitSeconds > 0 ? (
              <span className="text-xs tabular-nums">{waitSeconds}s</span>
            ) : (
              <ArrowUp />
            )}
          </Button>
        </div>
        <div className="mt-1.5 flex items-start justify-between gap-3 px-1 text-xs leading-5 text-muted-foreground">
          <p>
            <span className="sm:hidden">Each question is answered on its own. No personal details.</span>
            <span className="max-sm:hidden">
              Each question is answered on its own, so include the details each time. Leave out
              names and policy or claim numbers.
            </span>
          </p>
          {question.length > 0 && (
            <span className="shrink-0 tabular-nums">
              {question.length}/{MAX_QUESTION}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
