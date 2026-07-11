import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { WeeklyReviewForm } from "@/features/reviews/components/weekly-review-form";
import { getWeeklyReviewData } from "@/features/reviews/actions";
import { BLOCKER_LABELS } from "@/types/database";

function formatDelay(ms: number | null) {
  if (ms == null) {
    return "Not enough data";
  }

  const minutes = Math.round(Math.abs(ms) / 60000);
  return ms < 0 ? `${minutes} min early` : `${minutes} min late`;
}

function formatMinutes(value: number | null) {
  if (value == null) {
    return "Not enough data";
  }

  return `${Math.round(value)} min`;
}

export default async function WeeklyReviewPage() {
  const result = await getWeeklyReviewData();

  if ("error" in result) {
    return (
      <>
        <PageHeader
          title="Weekly review"
          description="The goal is not a perfect week. The goal is a more accurate understanding of what helps you follow through."
        />
        <EmptyState title="Unable to load review" description={result.error} />
      </>
    );
  }

  const data = result.data;
  if (!data || data.occurrences.length === 0) {
    return (
      <>
        <PageHeader
          title="Weekly review"
          description="The goal is not a perfect week. The goal is a more accurate understanding of what helps you follow through."
        />
        <EmptyState
          title="Your first review will help turn individual check-ins into a useful pattern."
          description="After you have scheduled commitments this week, this page will collect the signals worth reviewing."
        />
      </>
    );
  }

  const actualDurations = data.occurrences
    .map((occurrence) => occurrence.actual_duration_minutes)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  const averageActualDuration =
    actualDurations.length > 0
      ? actualDurations.reduce((sum, value) => sum + value, 0) / actualDurations.length
      : null;
  const topBlocker = data.metrics.topBlockers[0];
  const experimentSuggestion = topBlocker
    ? `Change one condition related to ${BLOCKER_LABELS[topBlocker.category].toLowerCase()} and observe what happens next week.`
    : "Choose one commitment and make the first step smaller for the next seven days.";

  return (
    <>
      <PageHeader
        title="Weekly review"
        description="The goal is not a perfect week. The goal is a more accurate understanding of what helps you follow through."
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>What happened</CardTitle>
            <CardDescription>A five-minute view of this week&apos;s commitments.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <SummaryItem label="Scheduled" value={`${data.occurrences.length}`} />
            <SummaryItem label="Completed" value={`${data.metrics.completed}`} />
            <SummaryItem label="Minimum" value={`${data.metrics.minimumCompleted}`} />
            <SummaryItem label="Missed" value={`${data.metrics.missed}`} />
            <SummaryItem label="Median start delay" value={formatDelay(data.metrics.medianStartDelayMs)} />
            <SummaryItem label="Avg actual duration" value={formatMinutes(averageActualDuration)} />
            <SummaryItem
              label="Most common blocker"
              value={topBlocker ? `${BLOCKER_LABELS[topBlocker.category]} (${topBlocker.count})` : "None recorded"}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reflection</CardTitle>
            <CardDescription>Keep it brief. The value is in noticing, not judging.</CardDescription>
          </CardHeader>
          <CardContent>
            <WeeklyReviewForm
              weekStartDate={data.weekStartDate}
              review={data.review}
              commitments={data.commitments}
              experimentSuggestion={experimentSuggestion}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/50 p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}
