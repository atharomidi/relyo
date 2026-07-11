import Link from "next/link";
import { format } from "date-fns";

import { EmptyState } from "@/components/layout/empty-state";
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
import { getInsightsData } from "@/features/insights/actions";
import { getTodayOccurrences } from "@/features/occurrences/actions";
import { CurrentFocusCard } from "@/features/occurrences/components/current-focus-card";
import { OccurrenceActionButtons } from "@/features/occurrences/components/occurrence-action-buttons";
import { getWeeklyReviewData } from "@/features/reviews/actions";
import { getDemoDashboardPayload, isDemoMode } from "@/lib/demo/data";
import { CATEGORY_LABELS } from "@/types/database";

function formatPercent(value: number) {
  if (!Number.isFinite(value)) {
    return "0%";
  }
  return `${Math.round(value * 100)}%`;
}

function formatDelay(milliseconds: number | null) {
  if (milliseconds == null) {
    return "Not enough data";
  }
  const minutes = Math.round(milliseconds / 60000);
  if (minutes === 0) {
    return "On time";
  }
  const absMinutes = Math.abs(minutes);
  const label = absMinutes === 1 ? "minute" : "minutes";
  return minutes > 0 ? `${absMinutes} ${label} late` : `${absMinutes} ${label} early`;
}

function formatRecovery(milliseconds: number | null | undefined) {
  if (milliseconds == null) {
    return "No recovery pattern yet";
  }
  const days = Math.max(1, Math.round(milliseconds / 86_400_000));
  return days === 1 ? "Usually recovers within a day" : `Usually recovers in ${days} days`;
}

export default async function DashboardPage() {
  const demo = isDemoMode() ? getDemoDashboardPayload() : null;

  const [todayResult, weeklyResult, insightsResult] = demo
    ? [null, null, null]
    : await Promise.all([getTodayOccurrences(), getWeeklyReviewData(), getInsightsData()]);

  const todayOccurrences = demo
    ? demo.todayOccurrences
    : "success" in (todayResult ?? {}) && todayResult && "data" in todayResult
      ? todayResult.data ?? []
      : [];

  const weeklyData = demo
    ? demo.weekly
    : weeklyResult && "success" in weeklyResult
      ? weeklyResult.data
      : null;

  const weeklyMetrics = weeklyData && "metrics" in weeklyData ? weeklyData.metrics : null;
  const insightsData = demo
    ? demo.insights
    : insightsResult && "success" in insightsResult
      ? insightsResult.data
      : null;

  const currentFocus = todayOccurrences.find(
    (occurrence) => occurrence.status === "started" || occurrence.status === "paused",
  );

  const observation =
    insightsData?.activeInsights?.[0]?.observation ??
    insightsData?.persistedInsight?.observation ??
    (insightsData && "generatedInsight" in insightsData
      ? insightsData.generatedInsight?.observation
      : null) ??
    "Keep checking in. Useful patterns usually require several observations.";

  const metricCards = [
    {
      label: "Scheduled",
      value: String(
        weeklyData && "occurrences" in weeklyData ? weeklyData.occurrences.length : 0,
      ),
    },
    { label: "Completed", value: String(weeklyMetrics?.completed ?? 0) },
    { label: "Minimum completed", value: String(weeklyMetrics?.minimumCompleted ?? 0) },
    { label: "Completion rate", value: formatPercent(weeklyMetrics?.reliability ?? 0) },
    { label: "Median start delay", value: formatDelay(weeklyMetrics?.medianStartDelayMs ?? null) },
    {
      label: "Recovery",
      value: formatRecovery(insightsData?.metrics.medianRecoveryTimeMs),
    },
  ];

  return (
    <div className="space-y-8">
      {demo ? (
        <div
          role="status"
          className="rounded-lg border border-border bg-secondary/70 px-4 py-3 text-sm text-foreground"
        >
          Demo mode is on — sample data is shown because Supabase is not configured yet.
        </div>
      ) : null}

      <PageHeader
        title="What did you commit to today?"
        description="Start with the next clear action. Check in when reality gives you new information."
      />

      {currentFocus ? <CurrentFocusCard occurrence={currentFocus} readOnly={Boolean(demo)} /> : null}

      <section aria-labelledby="today-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="today-heading" className="font-display text-2xl font-semibold tracking-tight">
              Today
            </h2>
            <p className="text-sm text-muted-foreground">Your planned commitment sessions.</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/commitments/new">Add commitment</Link>
          </Button>
        </div>

        {todayOccurrences.length > 0 ? (
          <div className="space-y-3">
            {todayOccurrences.map((occurrence) => (
              <Card key={occurrence.id}>
                <CardContent className="p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold">
                          {occurrence.commitments?.title ?? "Untitled commitment"}
                        </h3>
                        <OccurrenceStatusBadge status={occurrence.status} />
                      </div>
                      <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <div>
                          <dt className="sr-only">Planned start</dt>
                          <dd>{format(new Date(occurrence.planned_start_at), "p")}</dd>
                        </div>
                        <div>
                          <dt className="sr-only">Duration</dt>
                          <dd>{occurrence.estimated_duration_minutes} minutes</dd>
                        </div>
                        {occurrence.commitments ? (
                          <div>
                            <dt className="sr-only">Category</dt>
                            <dd>{CATEGORY_LABELS[occurrence.commitments.category]}</dd>
                          </div>
                        ) : null}
                      </dl>
                    </div>
                    {!demo ? <OccurrenceActionButtons occurrence={occurrence} /> : null}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Nothing scheduled today"
            description="A quiet day can still count. Choose one commitment if there is something worth measuring."
            cta={
              <Button asChild>
                <Link href="/commitments/new">Create a commitment</Link>
              </Button>
            }
          />
        )}
      </section>

      <section aria-labelledby="weekly-summary-heading" className="space-y-4">
        <h2 id="weekly-summary-heading" className="font-display text-2xl font-semibold tracking-tight">
          Weekly summary
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {metricCards.map((metric) => (
            <Card key={metric.label}>
              <CardHeader className="p-5 pb-2">
                <CardDescription>{metric.label}</CardDescription>
                <CardTitle className="text-2xl">{metric.value}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardDescription>Observation</CardDescription>
          <CardTitle className="text-xl">One useful pattern</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-7">{observation}</p>
        </CardContent>
      </Card>
    </div>
  );
}
