import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getInsightsData } from "@/features/insights/actions";
import {
  CompletionBarChart,
  ReliabilityTrendChart,
  type CompletionDatum,
  type TrendDatum,
} from "@/features/insights/components/insight-charts";
import { BLOCKER_LABELS, CONFIDENCE_LABEL_COPY } from "@/types/database";

const MIN_OBSERVATIONS = 3;

function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function formatDuration(ms: number | null) {
  if (ms == null) {
    return "Not enough starts yet";
  }

  const absMs = Math.abs(ms);
  const minutes = Math.round(absMs / 60000);
  if (minutes < 60) {
    return ms < 0 ? `${minutes} min early` : `${minutes} min late`;
  }

  const hours = Math.round((minutes / 60) * 10) / 10;
  return ms < 0 ? `${hours} hr early` : `${hours} hr late`;
}

function formatRecovery(ms: number | null) {
  if (ms == null) {
    return "Not enough recovery data yet";
  }

  const hours = Math.round(ms / 3600000);
  if (hours < 24) {
    return `${hours} hr`;
  }

  return `${Math.round((hours / 24) * 10) / 10} days`;
}

function bucketLabel(bucket: string) {
  const labels: Record<string, string> = {
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    "0-15": "0-15 min",
    "16-30": "16-30 min",
    "31-60": "31-60 min",
    "60+": "60+ min",
  };

  return labels[bucket] ?? bucket;
}

export default async function InsightsPage() {
  const result = await getInsightsData();

  if ("error" in result) {
    return (
      <>
        <PageHeader title="Insights" description="These observations are based on your own check-ins." />
        <EmptyState title="Unable to load insights" description={result.error} />
      </>
    );
  }

  const data = result.data;
  const metrics = data?.metrics;

  if (!data || !metrics || metrics.eligible < MIN_OBSERVATIONS) {
    return (
      <>
        <PageHeader title="Insights" description="These observations are based on your own check-ins." />
        <EmptyState
          title="Patterns take time."
          description="Complete a few check-ins and this page will begin to reflect how you work."
        />
      </>
    );
  }

  const fullRate = metrics.eligible > 0 ? metrics.completed / metrics.eligible : 0;
  const minimumRate = metrics.eligible > 0 ? metrics.minimumCompleted / metrics.eligible : 0;
  const timeOfDayData: CompletionDatum[] = metrics.timeOfDayGroups.map((group) => ({
    name: bucketLabel(group.bucket),
    observations: group.observations,
    rate: group.completionRate,
  }));
  const durationData: CompletionDatum[] = metrics.durationGroups.map((group) => ({
    name: bucketLabel(group.bucket),
    observations: group.observations,
    rate: group.completionRate,
  }));
  const trendData: TrendDatum[] = metrics.rolling28DayReliability
    .filter((point) => point.eligible >= MIN_OBSERVATIONS)
    .map((point) => ({
      date: point.date.slice(5),
      eligible: point.eligible,
      reliability: point.reliability,
    }));
  const primaryInsight = data.generatedInsight
    ? {
        observation: data.generatedInsight.observation,
        evidenceCount: data.generatedInsight.evidenceCount,
        confidenceLabel: data.generatedInsight.confidenceLabel,
        recommendation: data.generatedInsight.recommendation,
      }
    : data.activeInsights[0]
      ? {
          observation: data.activeInsights[0].observation,
          evidenceCount: data.activeInsights[0].evidence_count,
          confidenceLabel: data.activeInsights[0].confidence_label,
          recommendation: data.activeInsights[0].recommendation,
        }
      : null;
  const blockerTotal = metrics.topBlockers.reduce((sum, blocker) => sum + blocker.count, 0);

  return (
    <>
      <PageHeader title="Insights" description="These observations are based on your own check-ins." />

      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2">
          <MetricCard
            label="Commitment reliability"
            value={formatPercent(metrics.reliability)}
            detail={`${metrics.completed + metrics.minimumCompleted} of ${metrics.eligible} eligible check-ins were completed or met as a minimum.`}
          />
          <MetricCard
            label="Full vs minimum"
            value={`${formatPercent(fullRate)} / ${formatPercent(minimumRate)}`}
            detail="Full completion rate first, minimum-version rate second."
          />
          <MetricCard
            label="Start reliability"
            value={formatPercent(metrics.startReliability)}
            detail="How often an eligible commitment was at least started."
          />
          <MetricCard
            label="Median start delay"
            value={formatDuration(metrics.medianStartDelayMs)}
            detail="A cautious midpoint across starts with timing data."
          />
          {metrics.medianDurationRatio != null ? (
            <MetricCard
              label="Planning accuracy"
              value={`${metrics.medianDurationRatio.toFixed(1)}x planned`}
              detail={`Your sessions usually take ${metrics.medianDurationRatio.toFixed(1)} times longer than planned.`}
            />
          ) : null}
          <MetricCard
            label="Median recovery time"
            value={formatRecovery(metrics.medianRecoveryTimeMs)}
            detail="Typical time from a missed or skipped occurrence to the next success."
          />
        </section>

        {primaryInsight ? (
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle>Primary coaching recommendation</CardTitle>
                  <CardDescription>One suggestion based on the clearest available pattern.</CardDescription>
                </div>
                <Badge variant="secondary">{CONFIDENCE_LABEL_COPY[primaryInsight.confidenceLabel]}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-6">
              <InsightRow label="Observation" value={primaryInsight.observation} />
              <InsightRow label="Evidence" value={`${primaryInsight.evidenceCount} relevant observations`} />
              <InsightRow label="Suggestion" value={primaryInsight.recommendation} />
            </CardContent>
          </Card>
        ) : null}

        <section className="grid gap-6 lg:grid-cols-2">
          {timeOfDayData.length > 0 ? (
            <ChartCard
              title="Completion by time of day"
              description="Only time groups with at least three observations are shown."
              data={timeOfDayData}
            />
          ) : null}
          {durationData.length > 0 ? (
            <ChartCard
              title="Completion by duration"
              description="Only duration buckets with at least three observations are shown."
              data={durationData}
            />
          ) : null}
        </section>

        {trendData.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Rolling 28-day reliability</CardTitle>
              <CardDescription>Shown only where the rolling window has at least three eligible observations.</CardDescription>
            </CardHeader>
            <CardContent>
              <ReliabilityTrendChart data={trendData} />
            </CardContent>
          </Card>
        ) : null}

        {metrics.topBlockers.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Most common blockers</CardTitle>
              <CardDescription>Counts come from check-ins where a blocker was recorded.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {metrics.topBlockers.slice(0, 6).map((blocker) => (
                  <div key={blocker.category} className="flex items-center justify-between gap-4 rounded-lg bg-muted/50 px-4 py-3">
                    <span className="text-sm font-medium">{BLOCKER_LABELS[blocker.category]}</span>
                    <span className="text-sm text-muted-foreground">
                      {blocker.count} ({blockerTotal > 0 ? formatPercent(blocker.count / blockerTotal) : "0%"})
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </>
  );
}

function MetricCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle>{value}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-6 text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

function InsightRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-medium text-foreground">{label}</dt>
      <dd className="mt-1 text-muted-foreground">{value}</dd>
    </div>
  );
}

function ChartCard({ title, description, data }: { title: string; description: string; data: CompletionDatum[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <CompletionBarChart data={data} />
      </CardContent>
    </Card>
  );
}
