import { CircleAlert, Clock, Loader2 } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AskError } from "@/lib/api";
import { CARD } from "@/lib/styles";

/** Shown while the agent runs: an honest timer, no fake progress steps. */
export function Loading({ seconds }: { seconds: number }) {
  return (
    <Card className={`${CARD} py-5 sm:py-6`}>
      <CardContent className="space-y-4 px-4 sm:px-6">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Finding the rules that apply…
          <span className="ml-auto tabular-nums">{seconds}s</span>
        </p>
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        {seconds >= 15 && (
          <p className="text-xs text-muted-foreground">
            Answers usually take 10 to 30 seconds. The first question after a quiet spell takes
            longer while the service starts.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

const TITLES: Record<number, string> = {
  0: "Can't connect",
  400: "Check your question",
  429: "Please slow down",
  503: "Unavailable right now",
  504: "Took too long",
};

/** A failed request: what happened and, for 429, when to try again. */
export function ErrorNotice({ error, waitSeconds }: { error: AskError; waitSeconds: number }) {
  const limited = error.status === 429;
  return (
    <Alert variant={limited ? "default" : "destructive"}>
      {limited ? <Clock /> : <CircleAlert />}
      <AlertTitle>{TITLES[error.status] ?? "Something went wrong"}</AlertTitle>
      <AlertDescription>
        {error.message}
        {waitSeconds > 0 && ` You can ask again in ${waitSeconds}s.`}
      </AlertDescription>
    </Alert>
  );
}
