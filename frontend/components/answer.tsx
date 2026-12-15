"use client";

import { BookCheck, Info, SearchX, ShieldAlert } from "lucide-react";
import { useState } from "react";

import { AnswerText } from "@/components/answer-text";
import { Sources } from "@/components/sources";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { WebResults } from "@/components/web-results";
import type { AnswerState, AskResponse } from "@/lib/types";

const STATES: Record<AnswerState, { label: string; icon: typeof BookCheck; tone: string }> = {
  answered: {
    label: "Answered from the law",
    icon: BookCheck,
    tone: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  refused: {
    label: "Not covered by these documents",
    icon: SearchX,
    tone: "border-amber-200 bg-amber-50 text-amber-800",
  },
  stopped: {
    label: "Outside what this tool can do",
    icon: ShieldAlert,
    tone: "border-slate-200 bg-slate-100 text-slate-700",
  },
};

/** One answer, refusal or stop: the text, any notes, its sources, web pages, and the disclaimer. */
export function Answer({ result }: { result: AskResponse }) {
  const [open, setOpen] = useState<string[]>([]);
  const { label, icon: Icon, tone } = STATES[result.state];

  function cite(index: number) {
    const id = `src-${index}`;
    setOpen((current) => (current.includes(id) ? current : [...current, id]));
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }

  return (
    <Card className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
      <CardHeader>
        <Badge variant="outline" className={tone}>
          <Icon /> {label}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-6">
        {result.state === "answered" ? (
          <AnswerText text={result.answer} citations={result.citations} onCite={cite} />
        ) : (
          <div className="space-y-1">
            <p className="text-[15px] leading-7">{result.answer}</p>
            {result.state === "refused" && (
              <p className="text-sm text-muted-foreground">
                This tool answers only from 20 Ontario auto insurance laws, regulations and FSRA
                documents, and none of them addressed your question.
              </p>
            )}
          </div>
        )}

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

        {result.citations.length > 0 && (
          <Sources citations={result.citations} open={open} onOpenChange={setOpen} />
        )}

        {result.state === "refused" && result.web && result.web.results.length > 0 && (
          <WebResults web={result.web} />
        )}
      </CardContent>
      <CardFooter className="border-t text-xs leading-5 text-muted-foreground">
        {result.disclaimer}
      </CardFooter>
    </Card>
  );
}
