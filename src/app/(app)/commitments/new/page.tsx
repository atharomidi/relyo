import { PageHeader } from "@/components/layout/page-header";
import { CommitmentForm } from "@/features/commitments/components/commitment-form";

export default function NewCommitmentPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="New commitment"
        description="Define the promise, the minimum version, and the schedule before you begin."
      />
      <CommitmentForm />
    </div>
  );
}
