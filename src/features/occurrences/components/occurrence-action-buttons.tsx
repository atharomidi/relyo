"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  rescheduleOccurrence,
  startOccurrence,
} from "@/features/occurrences/actions";
import type { CommitmentOccurrence } from "@/types/database";

type OccurrenceActionButtonsProps = {
  occurrence: CommitmentOccurrence;
};

function OccurrenceActionButtons({ occurrence }: OccurrenceActionButtonsProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [showReschedule, setShowReschedule] = React.useState(false);
  const [rescheduleTo, setRescheduleTo] = React.useState(() =>
    format(new Date(occurrence.planned_start_at), "yyyy-MM-dd'T'HH:mm"),
  );

  function runStart() {
    setError(null);
    startTransition(async () => {
      const result = await startOccurrence(occurrence.id);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function runReschedule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const nextStart = new Date(rescheduleTo);
      if (Number.isNaN(nextStart.getTime())) {
        setError("Choose a valid new time.");
        return;
      }

      const result = await rescheduleOccurrence(occurrence.id, nextStart.toISOString());
      if ("error" in result) {
        setError(result.error);
        return;
      }

      setShowReschedule(false);
      router.refresh();
    });
  }

  const canStart = occurrence.status === "scheduled" || occurrence.status === "ready";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          onClick={runStart}
          disabled={!canStart || isPending}
        >
          Start
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href={`/check-in/${occurrence.id}`}>Check-in</Link>
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setShowReschedule((value) => !value)}
        >
          Reschedule
        </Button>
      </div>

      {showReschedule ? (
        <form onSubmit={runReschedule} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <Label htmlFor={`reschedule-${occurrence.id}`}>New start time</Label>
            <Input
              id={`reschedule-${occurrence.id}`}
              type="datetime-local"
              value={rescheduleTo}
              onChange={(event) => setRescheduleTo(event.target.value)}
              required
            />
          </div>
          <Button type="submit" size="sm" disabled={isPending}>
            Save time
          </Button>
        </form>
      ) : null}

      {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
    </div>
  );
}

export { OccurrenceActionButtons };
