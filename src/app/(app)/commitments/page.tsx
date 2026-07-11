import Link from "next/link";

import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listCommitments } from "@/features/commitments/actions";
import {
  CATEGORY_LABELS,
  COMMITMENT_STATUS_LABELS,
  type Commitment,
} from "@/types/database";

const frequencyLabels: Record<Commitment["frequency_type"], string> = {
  once: "Once",
  daily: "Daily",
  weekly: "Weekly",
  custom: "Custom",
};

export default async function CommitmentsPage() {
  const result = await listCommitments();
  const commitments = "success" in result ? result.data ?? [] : [];
  const activeCount = commitments.filter((commitment) => commitment.status === "active").length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Commitments"
        description="Keep the list small enough that each commitment can receive honest attention."
        actions={
          <Button asChild>
            <Link href="/commitments/new">New commitment</Link>
          </Button>
        }
      />

      {activeCount >= 3 ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-5">
            <p className="text-sm leading-6">
              You have {activeCount} active commitments. Reliable follow-through is easier
              when your commitments stay limited.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {commitments.length > 0 ? (
        <div className="space-y-3">
          {commitments.map((commitment) => (
            <Card key={commitment.id}>
              <CardContent className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/commitments/${commitment.id}`}
                        className="text-lg font-semibold underline-offset-4 hover:underline"
                      >
                        {commitment.title}
                      </Link>
                      <Badge variant="outline">{COMMITMENT_STATUS_LABELS[commitment.status]}</Badge>
                    </div>
                    <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
                      {commitment.success_definition}
                    </p>
                    <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <div>
                        <dt className="sr-only">Category</dt>
                        <dd>{CATEGORY_LABELS[commitment.category]}</dd>
                      </div>
                      <div>
                        <dt className="sr-only">Frequency</dt>
                        <dd>{frequencyLabels[commitment.frequency_type]}</dd>
                      </div>
                      {commitment.target_per_week ? (
                        <div>
                          <dt className="sr-only">Weekly target</dt>
                          <dd>{commitment.target_per_week} per week</dd>
                        </div>
                      ) : null}
                    </dl>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/commitments/${commitment.id}`}>View</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No commitments yet"
          description="Start with one commitment that matters enough to measure."
          cta={
            <Button asChild>
              <Link href="/commitments/new">Create your first commitment</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
