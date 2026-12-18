"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";

import { savePending } from "@/lib/pending";
import { MAX_QUESTION } from "@/lib/types";
import { cn } from "@/lib/utils";

const EXAMPLES = [
  "Is physiotherapy covered after a minor injury?",
  "My insurer stopped my wage loss payments",
  "What counts as an accident?",
];

interface Props {
  examples?: boolean;
  center?: boolean;
  className?: string;
}

/** The landing ask box: hands the question to /chat, which asks it straight away. */
export function AskBox({ examples = false, center = false, className }: Props) {
  const router = useRouter();
  const id = useId();
  const [question, setQuestion] = useState("");

  function go(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    savePending(trimmed);
    router.push("/chat");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    go(question);
  }

  return (
    <div className={className}>
      <form
        onSubmit={submit}
        className={cn(
          "flex max-w-xl items-center gap-2 rounded-full bg-white p-1.5 pl-5 shadow-[0_24px_48px_-24px_rgba(10,10,10,0.4)] ring-1 ring-ink/5 focus-within:ring-2 focus-within:ring-ink/20",
          center && "mx-auto",
        )}
      >
        <label htmlFor={id} className="sr-only">
          Your question
        </label>
        <input
          id={id}
          value={question}
          maxLength={MAX_QUESTION}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask in your own words"
          className="min-w-0 flex-1 bg-transparent py-2.5 text-base outline-none placeholder:text-ink/40"
        />
        <button
          type="submit"
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-sun px-5 text-sm font-semibold ring-1 ring-ink/10 transition hover:brightness-95 active:scale-95"
        >
          <ArrowRight className="size-4" />
          Ask
        </button>
      </form>
      {examples && (
        <div className={cn("mt-4 flex flex-wrap gap-2", center && "justify-center")}>
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => go(example)}
              className="min-h-11 rounded-full border border-ink/15 bg-white/35 px-4 py-2 text-left text-[13.5px] transition hover:bg-white/70"
            >
              {example}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
