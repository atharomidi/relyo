import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";

import { PageHeader } from "@/components/layout/page-header";
import { OccurrenceStatusBadge } from "@/components/status/occurrence-status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getOccurrence } from "@/features/occurrences/actions";
import { AfterCheckInForm } from "@/features/check-ins/components/after-check-in-form";
import { BeforeCheckInForm } from "@/features/check-ins/components/before-check-in-form";
import { CATEGORY_LABELS } from "@/types/database";

type CheckInPageProps = {
  params: Promise<{ occurrenceId: string }>;
};

export default async function CheckInPage({ params }: CheckInPageProps) {
  const { occurrenceId } = await params;
  const result = await getOccurrence(occurrenceId);

  if ("error" in result || !result.data) {
    notFound();
  }

  const occurrence = result.data;
  const commitment = occurrence.commitments;
  const afterSession = occurrence.status === "started" || occurrence.status === "paused";
  const finished = [
    "completed",
    "minimum_completed",
    "partially_completed",
    "skipped",
    "abandoned",
    "missed",
    "rescheduled",
  ].includes(occurrence.status);

  return (
    <div className="space-y-8">
      <PageHeader
        title={afterSession ? "After the session" : "Before you begin"}
        description={
          afterSession
            ? "Record what actually happened while it is still easy to remember."
            : "Check your starting conditions, then choose the next honest action."
        }
      />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <OccurrenceStatusBadge status={occurrence.status} />
            {commitment ? (
              <span className="text-sm text-muted-foreground">
                {CATEGORY_LABELS[commitment.category]}
              </span>
            ) : null}
          </div>
          <CardTitle>{commitment?.title ?? "Commitment occurrence"}</CardTitle>
          <CardDescription>
            Planned for {format(new Date(occurrence.planned_start_at), "PPP 'at' p")} ·{" "}
            {occurrence.estimated_duration_minutes} minutes
          </CardDescription>
        </CardHeader>
        {commitment ? (
          <CardContent className="space-y-3">
            <p className="text-sm leading-6">
              <span className="font-medium text-foreground">Why it matters: </span>
              {commitment.why_it_matters}
            </p>
            <p className="text-sm leading-6">
              <span className="font-medium text-foreground">Minimum version: </span>
              {commitment.minimum_version}
            </p>
          </CardContent>
        ) : null}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{afterSession ? "What happened?" : "Ready check"}</CardTitle>
          <CardDescription>
            {afterSession
              ? "Completion is useful data. So are blockers and partial starts."
              : "A small clear start beats a perfect plan that never begins."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {finished ? (
            <div className="space-y-4">
              <p className="text-sm leading-6">
                This occurrence is already marked {occurrence.status.replaceAll("_", " ")}.
              </p>
              <Button asChild>
                <Link href="/dashboard">Back to dashboard</Link>
              </Button>
            </div>
          ) : afterSession ? (
            <AfterCheckInForm
              occurrenceId={occurrence.id}
              estimatedDurationMinutes={occurrence.estimated_duration_minutes}
            />
          ) : (
            <BeforeCheckInForm occurrenceId={occurrence.id} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
