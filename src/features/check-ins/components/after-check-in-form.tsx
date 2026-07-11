"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitAfterCheckIn } from "@/features/check-ins/actions";
import { checkInAfterSchema, type CheckInAfterValues } from "@/lib/validation/schemas";
import {
  BLOCKER_CATEGORIES,
  BLOCKER_LABELS,
  type BlockerCategory,
} from "@/types/database";

const inputClassName =
  "flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const outcomeLabels: Record<CheckInAfterValues["outcome"], string> = {
  completed: "Completed",
  minimum_completed: "Minimum completed",
  partially_completed: "Partially completed",
  started_stopped: "Started, then stopped",
  rescheduled: "Rescheduled",
  skipped: "Skipped",
  no_longer_relevant: "No longer relevant",
};

type AfterCheckInFormProps = {
  occurrenceId: string;
  estimatedDurationMinutes: number;
};

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-sm font-medium text-destructive">{message}</p> : null;
}

function AfterCheckInForm({
  occurrenceId,
  estimatedDurationMinutes,
}: AfterCheckInFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const {
    formState: { errors },
    handleSubmit,
    register,
    setValue,
    watch,
  } = useForm<CheckInAfterValues>({
    resolver: zodResolver(checkInAfterSchema) as Resolver<CheckInAfterValues>,
    defaultValues: {
      outcome: "completed",
      actual_duration_minutes: estimatedDurationMinutes,
      perceived_difficulty: null,
      satisfaction_rating: null,
      note: null,
      primary_blocker: null,
      secondary_blockers: [],
    },
  });

  const secondaryBlockers = watch("secondary_blockers") ?? [];

  function toggleSecondaryBlocker(blocker: BlockerCategory, checked: boolean | "indeterminate") {
    const nextBlockers = checked
      ? [...new Set([...secondaryBlockers, blocker])]
      : secondaryBlockers.filter((value) => value !== blocker);
    setValue("secondary_blockers", nextBlockers, { shouldDirty: true, shouldValidate: true });
  }

  function onSubmit(values: CheckInAfterValues) {
    setServerError(null);
    startTransition(async () => {
      const result = await submitAfterCheckIn(occurrenceId, values);
      if ("error" in result) {
        setServerError(result.error);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="outcome">What happened?</Label>
        <select id="outcome" className={inputClassName} {...register("outcome")}>
          {Object.entries(outcomeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <FieldError message={errors.outcome?.message} />
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="actual_duration_minutes">Duration, minutes</Label>
          <Input
            id="actual_duration_minutes"
            type="number"
            min={0}
            max={1440}
            {...register("actual_duration_minutes", {
              setValueAs: (value) => (value === "" ? null : Number(value)),
            })}
          />
          <FieldError message={errors.actual_duration_minutes?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="perceived_difficulty">Difficulty, 1 to 5</Label>
          <Input
            id="perceived_difficulty"
            type="number"
            min={1}
            max={5}
            {...register("perceived_difficulty", {
              setValueAs: (value) => (value === "" ? null : Number(value)),
            })}
          />
          <FieldError message={errors.perceived_difficulty?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="satisfaction_rating">Satisfaction, 1 to 5</Label>
          <Input
            id="satisfaction_rating"
            type="number"
            min={1}
            max={5}
            {...register("satisfaction_rating", {
              setValueAs: (value) => (value === "" ? null : Number(value)),
            })}
          />
          <FieldError message={errors.satisfaction_rating?.message} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">Note</Label>
        <Textarea
          id="note"
          placeholder="What helped, changed, or needs attention next time?"
          {...register("note", { setValueAs: (value) => value || null })}
        />
        <FieldError message={errors.note?.message} />
      </div>

      <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-4">
        <div>
          <Label htmlFor="primary_blocker">What got in the way?</Label>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Label these as blockers, not excuses. Use them to adjust the next attempt.
          </p>
        </div>
        <select
          id="primary_blocker"
          className={inputClassName}
          {...register("primary_blocker", { setValueAs: (value) => value || null })}
        >
          <option value="">No primary blocker</option>
          {BLOCKER_CATEGORIES.map((blocker) => (
            <option key={blocker} value={blocker}>
              {BLOCKER_LABELS[blocker]}
            </option>
          ))}
        </select>
        <FieldError message={errors.primary_blocker?.message} />

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-foreground">Optional secondary blockers</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {BLOCKER_CATEGORIES.map((blocker) => (
              <div key={blocker} className="flex items-center gap-2">
                <Checkbox
                  id={`after-secondary-${blocker}`}
                  checked={secondaryBlockers.includes(blocker)}
                  onCheckedChange={(checked) => toggleSecondaryBlocker(blocker, checked)}
                />
                <Label htmlFor={`after-secondary-${blocker}`} className="font-normal">
                  {BLOCKER_LABELS[blocker]}
                </Label>
              </div>
            ))}
          </div>
          <FieldError message={errors.secondary_blockers?.message} />
        </fieldset>
      </div>

      {serverError ? <p className="text-sm font-medium text-destructive">{serverError}</p> : null}

      <Button type="submit" disabled={isPending}>
        Save check-in
      </Button>
    </form>
  );
}

export { AfterCheckInForm };
