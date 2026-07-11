import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { listCommitments } from "@/features/commitments/actions";
import { listExperiments } from "@/features/experiments/actions";
import { ExperimentsClient } from "@/features/experiments/components/experiments-client";

export default async function ExperimentsPage() {
  const [experimentsResult, commitmentsResult] = await Promise.all([
    listExperiments(),
    listCommitments(),
  ]);

  if ("error" in experimentsResult || "error" in commitmentsResult) {
    const errorMessage =
      "error" in experimentsResult ? experimentsResult.error : "error" in commitmentsResult ? commitmentsResult.error : "Unable to load experiments.";

    return (
      <>
        <PageHeader
          title="Experiments"
          description="Change one condition, observe what happens, and keep what works."
        />
        <EmptyState
          title="Unable to load experiments"
          description={errorMessage}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Experiments"
        description="Change one condition, observe what happens, and keep what works."
      />
      <ExperimentsClient
        experiments={experimentsResult.data ?? []}
        commitments={commitmentsResult.data ?? []}
      />
    </>
  );
}
