"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  completeOccurrence,
  pauseOccurrence,
} from "@/features/occurrences/actions";
import type { OccurrenceWithCommitment } from "@/types/database";

type CurrentFocusCardProps = {
  occurrence: OccurrenceWithCommitment;
  readOnly?: boolean;
};

function formatElapsed(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function CurrentFocusCard({ occurrence, readOnly = false }: CurrentFocusCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const startedAtMs = occurrence.actual_start_at
    ? Date.parse(occurrence.actual_start_at)
    : Date.now();
  const [elapsedSeconds, setElapsedSeconds] = React.useState(() =>
    Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)),
  );

  React.useEffect(() => {
    const interval = window.setInterval(() => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [startedAtMs]);

  function runAction(action: "complete" | "pause" | "end") {
    setError(null);
    startTransition(async () => {
      const result =
        action === "pause"
          ? await pauseOccurrence(occurrence.id)
          : await completeOccurrence(
              occurrence.id,
              action === "complete" ? "completed" : "partially_completed",
            );

      if ("error" in result) {
        setError(result.error);
        return;
      }

      router.refresh();
    });
  }

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardHeader>
        <CardDescription>Current focus</CardDescription>
        <CardTitle>{occurrence.commitments?.title ?? "Commitment session"}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-6">
          {occurrence.commitments?.why_it_matters ??
            "Stay with the next small step. You only need this session right now."}
        </p>
        <div>
          <p className="text-sm text-muted-foreground">Elapsed time</p>
          <p className="font-display text-3xl font-semibold tracking-tight">
            {formatElapsed(elapsedSeconds)}
          </p>
        </div>
        {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
      </CardContent>
      {readOnly ? null : (
        <CardFooter className="flex-wrap">
          <Button onClick={() => runAction("complete")} disabled={isPending}>
            Complete
          </Button>
          <Button variant="outline" onClick={() => runAction("pause")} disabled={isPending}>
            Pause
          </Button>
          <Button variant="ghost" onClick={() => runAction("end")} disabled={isPending}>
            End session
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

export { CurrentFocusCard };
