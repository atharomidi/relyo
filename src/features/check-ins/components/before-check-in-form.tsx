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
import { submitBeforeCheckIn } from "@/features/check-ins/actions";
import { checkInBeforeSchema, type CheckInBeforeValues } from "@/lib/validation/schemas";
import {
  BLOCKER_CATEGORIES,
  BLOCKER_LABELS,
  type BlockerCategory,
} from "@/types/database";

const inputClassName =
  "flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

type BeforeCheckInFormProps = {
  occurrenceId: string;
};

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-sm font-medium text-destructive">{message}</p> : null;
}

function BeforeCheckInForm({ occurrenceId }: BeforeCheckInFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const {
    formState: { errors },
    handleSubmit,
    register,
    setValue,
    watch,
  } = useForm<CheckInBeforeValues>({
    resolver: zodResolver(checkInBeforeSchema) as Resolver<CheckInBeforeValues>,
    defaultValues: {
      energy_rating: 3,
      focus_rating: 3,
      clarity_rating: true,
      note: null,
      action: "start",
      reschedule_to: null,
      primary_blocker: null,
      secondary_blockers: [],
    },
  });

  const secondaryBlockers = watch("secondary_blockers") ?? [];
  const clarityRating = watch("clarity_rating");

  function toggleSecondaryBlocker(blocker: BlockerCategory, checked: boolean | "indeterminate") {
    const nextBlockers = checked
      ? [...new Set([...secondaryBlockers, blocker])]
      : secondaryBlockers.filter((value) => value !== blocker);
    setValue("secondary_blockers", nextBlockers, { shouldDirty: true, shouldValidate: true });
  }

  function submitWithAction(action: CheckInBeforeValues["action"]) {
    setValue("action", action);
    void handleSubmit((values) => {
      setServerError(null);
      startTransition(async () => {
        const result = await submitBeforeCheckIn(occurrenceId, { ...values, action });
        if ("error" in result) {
          setServerError(result.error);
          return;
        }

        router.push("/dashboard");
        router.refresh();
      });
    })();
  }

  return (
    <form className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="energy_rating">Energy, 1 to 5</Label>
          <Input
            id="energy_rating"
            type="number"
            min={1}
            max={5}
            {...register("energy_rating", { valueAsNumber: true })}
          />
          <FieldError message={errors.energy_rating?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="focus_rating">Focus, 1 to 5</Label>
          <Input
            id="focus_rating"
            type="number"
            min={1}
            max={5}
            {...register("focus_rating", { valueAsNumber: true })}
          />
          <FieldError message={errors.focus_rating?.message} />
        </div>
      </div>

      <div className="flex items-start gap-3">
        <Checkbox
          id="clarity_rating"
          checked={clarityRating}
          onCheckedChange={(checked) =>
            setValue("clarity_rating", checked === true, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        />
        <div className="space-y-1">
          <Label htmlFor="clarity_rating">The first step is clear</Label>
          <p className="text-sm leading-6 text-muted-foreground">
            If it is not clear, choose the minimum version or reschedule with a better first step.
          </p>
        </div>
      </div>
      <FieldError message={errors.clarity_rating?.message} />

      <div className="space-y-2">
        <Label htmlFor="note">Optional note</Label>
        <Textarea
          id="note"
          placeholder="What would make starting easier?"
          {...register("note", { setValueAs: (value) => value || null })}
        />
        <FieldError message={errors.note?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="reschedule_to">New time if rescheduling</Label>
        <Input
          id="reschedule_to"
          type="datetime-local"
          {...register("reschedule_to", {
            setValueAs: (value) =>
              value ? new Date(value).toISOString() : null,
          })}
        />
        <FieldError message={errors.reschedule_to?.message} />
      </div>

      <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-4">
        <div>
          <Label htmlFor="primary_blocker">Blocker if skipping</Label>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Label these as blockers, not excuses. The goal is better information.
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
          <legend className="text-sm font-medium text-foreground">Secondary blockers</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {BLOCKER_CATEGORIES.map((blocker) => (
              <div key={blocker} className="flex items-center gap-2">
                <Checkbox
                  id={`before-secondary-${blocker}`}
                  checked={secondaryBlockers.includes(blocker)}
                  onCheckedChange={(checked) => toggleSecondaryBlocker(blocker, checked)}
                />
                <Label htmlFor={`before-secondary-${blocker}`} className="font-normal">
                  {BLOCKER_LABELS[blocker]}
                </Label>
              </div>
            ))}
          </div>
          <FieldError message={errors.secondary_blockers?.message} />
        </fieldset>
      </div>

      {serverError ? <p className="text-sm font-medium text-destructive">{serverError}</p> : null}

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => submitWithAction("start")} disabled={isPending}>
          Start now
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => submitWithAction("start_minimum")}
          disabled={isPending}
        >
          Start minimum version
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => submitWithAction("reschedule")}
          disabled={isPending}
        >
          Reschedule
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => submitWithAction("skip")}
          disabled={isPending}
        >
          Skip
        </Button>
      </div>
    </form>
  );
}

export { BeforeCheckInForm };
