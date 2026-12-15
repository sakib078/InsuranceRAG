"use client";

import { ArrowUp, Loader2, Lock } from "lucide-react";
import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MAX_QUESTION } from "@/lib/types";

const EXAMPLES = [
  "Is physiotherapy covered after a minor injury?",
  "When can an insurer refuse to pay income replacement benefits?",
  "How long do I have to apply for accident benefits?",
];

interface Props {
  busy: boolean;
  waitSeconds: number;
  onAsk: (question: string) => void;
}

/** The question box: 500-character limit, Enter to send, example questions. */
export function AskForm({ busy, waitSeconds, onAsk }: Props) {
  const [question, setQuestion] = useState("");
  const trimmed = question.trim();
  const blocked = busy || waitSeconds > 0;

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!blocked && trimmed) onAsk(trimmed);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="rounded-xl border bg-card shadow-sm transition focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
        <label htmlFor="question" className="sr-only">
          Your question
        </label>
        <Textarea
          id="question"
          value={question}
          maxLength={MAX_QUESTION}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Ask about Ontario auto insurance, e.g. what accident benefits cover after a minor injury"
          className="min-h-28 resize-none border-0 bg-transparent px-4 pt-4 text-base shadow-none focus-visible:ring-0 md:text-base"
        />
        <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3 shrink-0" />
            Leave out names and policy or claim numbers. They are removed before any model sees
            your question.
          </p>
          <div className="flex shrink-0 items-center gap-3">
            <span className="text-xs tabular-nums text-muted-foreground">
              {question.length}/{MAX_QUESTION}
            </span>
            <Button type="submit" disabled={blocked || !trimmed}>
              {busy ? <Loader2 className="animate-spin" /> : <ArrowUp />}
              {waitSeconds > 0 ? `Wait ${waitSeconds}s` : "Ask"}
            </Button>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <Button
            key={example}
            type="button"
            variant="outline"
            size="sm"
            disabled={blocked}
            className="h-auto rounded-full py-1.5 font-normal whitespace-normal text-muted-foreground"
            onClick={() => {
              setQuestion(example);
              onAsk(example);
            }}
          >
            {example}
          </Button>
        ))}
      </div>
    </form>
  );
}
