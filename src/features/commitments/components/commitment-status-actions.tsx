"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  abandonCommitment,
  pauseCommitment,
} from "@/features/commitments/actions";

type CommitmentStatusActionsProps = {
  commitmentId: string;
};

function CommitmentStatusActions({ commitmentId }: CommitmentStatusActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function runAction(action: "pause" | "abandon") {
    setError(null);
    startTransition(async () => {
      const result =
        action === "pause"
          ? await pauseCommitment(commitmentId)
          : await abandonCommitment(commitmentId);

      if ("error" in result) {
        setError(result.error);
        return;
      }

      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => runAction("pause")} disabled={isPending}>
          Pause
        </Button>
        <Button variant="ghost" onClick={() => runAction("abandon")} disabled={isPending}>
          Abandon
        </Button>
      </div>
      {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
    </div>
  );
}

export { CommitmentStatusActions };
