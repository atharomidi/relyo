import { notFound } from "next/navigation";
import { format } from "date-fns";

import { PageHeader } from "@/components/layout/page-header";
import { OccurrenceStatusBadge } from "@/components/status/occurrence-status-badge";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCommitment } from "@/features/commitments/actions";
import { CommitmentStatusActions } from "@/features/commitments/components/commitment-status-actions";
import {
  CATEGORY_LABELS,
  COMMITMENT_STATUS_LABELS,
  DAY_LABELS,
  type Commitment,
} from "@/types/database";

const frequencyLabels: Record<Commitment["frequency_type"], string> = {
  once: "Once",
  daily: "Daily",
  weekly: "Weekly",
  custom: "Custom",
};

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm leading-6 text-foreground">{value || "Not set"}</dd>
    </div>
  );
}

type CommitmentDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CommitmentDetailPage({ params }: CommitmentDetailPageProps) {
  const { id } = await params;
  const result = await getCommitment(id);

  if ("error" in result || !result.data) {
    notFound();
  }

  const commitment = result.data;
  const upcomingOccurrences = (commitment.commitment_occurrences ?? [])
    .filter((occurrence) => Date.parse(occurrence.planned_start_at) >= Date.now())
    .sort((left, right) => Date.parse(left.planned_start_at) - Date.parse(right.planned_start_at))
    .slice(0, 8);

  const preferredDays =
    commitment.preferred_days.length > 0
      ? commitment.preferred_days.map((day) => DAY_LABELS[day]).join(", ")
      : "No preferred days";

  return (
    <div className="space-y-8">
      <PageHeader
        title={commitment.title}
        description={commitment.success_definition}
        actions={<CommitmentStatusActions commitmentId={commitment.id} />}
      />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{COMMITMENT_STATUS_LABELS[commitment.status]}</Badge>
            <Badge variant="secondary">{CATEGORY_LABELS[commitment.category]}</Badge>
          </div>
          <CardTitle>Commitment details</CardTitle>
          <CardDescription>All fields used to measure and schedule this commitment.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-5 sm:grid-cols-2">
            <Field label="Why it matters" value={commitment.why_it_matters} />
            <Field label="Minimum version" value={commitment.minimum_version} />
            <Field label="Description" value={commitment.description} />
            <Field label="Frequency" value={frequencyLabels[commitment.frequency_type]} />
            <Field label="Target per week" value={commitment.target_per_week} />
            <Field label="Preferred days" value={preferredDays} />
            <Field label="Preferred time" value={commitment.preferred_time} />
            <Field label="Expected duration" value={`${commitment.expected_duration_minutes} minutes`} />
            <Field label="Difficulty" value={commitment.difficulty_rating} />
            <Field label="Importance" value={commitment.importance_rating} />
            <Field label="Location" value={commitment.location} />
            <Field label="Start date" value={format(new Date(commitment.start_date), "PPP")} />
            <Field
              label="End date"
              value={commitment.end_date ? format(new Date(commitment.end_date), "PPP") : null}
            />
          </dl>
        </CardContent>
      </Card>

      <section aria-labelledby="upcoming-occurrences-heading" className="space-y-4">
        <div>
          <h2
            id="upcoming-occurrences-heading"
            className="font-display text-2xl font-semibold tracking-tight"
          >
            Upcoming occurrences
          </h2>
          <p className="text-sm text-muted-foreground">The next scheduled chances to follow through.</p>
        </div>

        {upcomingOccurrences.length > 0 ? (
          <div className="space-y-3">
            {upcomingOccurrences.map((occurrence) => (
              <Card key={occurrence.id}>
                <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">
                      {format(new Date(occurrence.planned_start_at), "PPP 'at' p")}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {occurrence.estimated_duration_minutes} minutes
                    </p>
                  </div>
                  <OccurrenceStatusBadge status={occurrence.status} />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-5">
              <p className="text-sm leading-6">No upcoming occurrences are scheduled yet.</p>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
