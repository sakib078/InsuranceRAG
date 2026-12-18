"use client";

import { BookCheck, Info, SearchX, ShieldAlert } from "lucide-react";
import { useState } from "react";

import { AnswerText } from "@/components/answer-text";
import { Sources } from "@/components/sources";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { WebResults } from "@/components/web-results";
import { REFUSED } from "@/lib/copy";
import { CARD, LABEL } from "@/lib/styles";
import type { AnswerState, AskResponse } from "@/lib/types";

const STATES: Record<AnswerState, { label: string; icon: typeof BookCheck; tone: string }> = {
  answered: {
    label: "Answer found",
    icon: BookCheck,
    tone: "border-transparent bg-sun text-ink",
  },
  refused: {
    label: "No answer in these rules",
    icon: SearchX,
    tone: "border-sand bg-cream text-gold",
  },
  stopped: {
    label: "Can't help with this",
    icon: ShieldAlert,
    tone: "border-sand bg-secondary text-pebble",
  },
};

/** One reply: the outcome first, then the answer, its rules, and any web pages. */
export function Answer({ result }: { result: AskResponse }) {
  const [open, setOpen] = useState<string[]>([]);
  const { label, icon: Icon, tone } = STATES[result.state];
  const rules = result.citations.length;
  const idPrefix = `src-${result.request_id}`;

  function cite(index: number) {
    const value = `src-${index}`;
    setOpen((current) => (current.includes(value) ? current : [...current, value]));
    requestAnimationFrame(() =>
      document
        .getElementById(`${idPrefix}-${index}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }

  return (
    <Card className={`${CARD} gap-4 py-5 animate-in fade-in-0 slide-in-from-bottom-2 duration-300 sm:gap-6 sm:py-6`}>
      <CardHeader className="flex flex-wrap items-center gap-x-2 gap-y-1 px-4 sm:px-6">
        <Badge variant="outline" className={`${LABEL} rounded-full px-2.5 py-1 ${tone}`}>
          <Icon /> {label}
        </Badge>
        {result.state === "answered" && rules > 0 && (
          <span className="text-sm text-muted-foreground">
            Based on {rules} {rules === 1 ? "rule" : "rules"}
          </span>
        )}
      </CardHeader>
      <CardContent className="space-y-5 px-4 sm:space-y-6 sm:px-6">
        {result.state === "answered" && (
          <AnswerText text={result.answer} citations={result.citations} onCite={cite} />
        )}
        {result.state === "refused" && (
          <div className="space-y-1 text-[15px] leading-7">
            <p>{REFUSED.text}</p>
            <p className="text-muted-foreground">{REFUSED.next}</p>
          </div>
        )}
        {result.state === "stopped" && <p className="text-[15px] leading-7">{result.answer}</p>}

        {result.notes.length > 0 && (
          <Alert>
            <Info />
            <AlertTitle>Please note</AlertTitle>
            <AlertDescription>
              <ul className="space-y-1">
                {result.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {rules > 0 && (
          <Sources
            citations={result.citations}
            idPrefix={idPrefix}
            open={open}
            onOpenChange={setOpen}
          />
        )}

        {result.state === "refused" && result.web && result.web.results.length > 0 && (
          <WebResults web={result.web} />
        )}
      </CardContent>
    </Card>
  );
}
