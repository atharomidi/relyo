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
import { createCommitment } from "@/features/commitments/actions";
import { commitmentFormSchema, type CommitmentFormValues } from "@/lib/validation/schemas";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  DAY_LABELS,
  FREQUENCY_TYPES,
  type Category,
  type FrequencyType,
} from "@/types/database";

const inputClassName =
  "flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const frequencyLabels: Record<FrequencyType, string> = {
  once: "Once",
  daily: "Daily",
  weekly: "Weekly",
  custom: "Custom",
};

const defaultValues: CommitmentFormValues = {
  title: "",
  description: null,
  category: "health",
  why_it_matters: "",
  success_definition: "",
  minimum_version: "",
  frequency_type: "weekly",
  target_per_week: 3,
  preferred_days: [],
  preferred_time: "09:00",
  expected_duration_minutes: 30,
  difficulty_rating: null,
  importance_rating: null,
  location: null,
  start_date: new Date().toISOString().slice(0, 10),
  end_date: null,
  status: "active",
  force_over_limit: false,
};

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm font-medium text-destructive">{message}</p>;
}

function CommitmentForm() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [showOverLimitOverride, setShowOverLimitOverride] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const {
    formState: { errors },
    handleSubmit,
    register,
    setValue,
    watch,
  } = useForm<CommitmentFormValues>({
    resolver: zodResolver(commitmentFormSchema) as Resolver<CommitmentFormValues>,
    defaultValues,
  });

  const selectedDays = watch("preferred_days") ?? [];
  const forceOverLimit = watch("force_over_limit");

  function toggleDay(day: number, checked: boolean | "indeterminate") {
    const nextDays = checked
      ? [...new Set([...selectedDays, day])].sort()
      : selectedDays.filter((value) => value !== day);
    setValue("preferred_days", nextDays, { shouldDirty: true, shouldValidate: true });
  }

  function onSubmit(values: CommitmentFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = await createCommitment(values);
      if ("error" in result) {
        const isOverLimit = result.error.includes("3 active commitments");
        if (isOverLimit) {
          setShowOverLimitOverride(true);
          setServerError(
            "Reliable follow-through is easier when your commitments stay limited. Consider pausing an existing commitment first.",
          );
          return;
        }

        setServerError(result.error);
        return;
      }

      router.push(`/commitments/${result.data?.id ?? ""}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="Exercise three times per week"
              {...register("title")}
            />
            <p className="text-sm text-muted-foreground">
              Make the commitment specific enough to measure.
            </p>
            <FieldError message={errors.title?.message} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <select id="category" className={inputClassName} {...register("category")}>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {CATEGORY_LABELS[category as Category]}
                  </option>
                ))}
              </select>
              <FieldError message={errors.category?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <select id="status" className={inputClassName} {...register("status")}>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="paused">Paused</option>
              </select>
              <FieldError message={errors.status?.message} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="success_definition">Success definition</Label>
            <Textarea
              id="success_definition"
              placeholder="Complete at least 30 minutes of movement"
              {...register("success_definition")}
            />
            <FieldError message={errors.success_definition?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="minimum_version">Minimum version</Label>
            <Textarea
              id="minimum_version"
              placeholder="Walk for five minutes"
              {...register("minimum_version")}
            />
            <p className="text-sm text-muted-foreground">
              What is the smallest version you can still do on a difficult day?
            </p>
            <FieldError message={errors.minimum_version?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="why_it_matters">Why it matters</Label>
            <Textarea
              id="why_it_matters"
              placeholder="I want more energy and better health"
              {...register("why_it_matters")}
            />
            <FieldError message={errors.why_it_matters?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Notes</Label>
            <Textarea
              id="description"
              placeholder="Any context that will help you follow through."
              {...register("description", {
                setValueAs: (value) => value || null,
              })}
            />
            <FieldError message={errors.description?.message} />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="frequency_type">Frequency</Label>
              <select id="frequency_type" className={inputClassName} {...register("frequency_type")}>
                {FREQUENCY_TYPES.map((frequency) => (
                  <option key={frequency} value={frequency}>
                    {frequencyLabels[frequency]}
                  </option>
                ))}
              </select>
              <FieldError message={errors.frequency_type?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="target_per_week">Target per week</Label>
              <Input
                id="target_per_week"
                type="number"
                min={1}
                max={14}
                {...register("target_per_week", {
                  setValueAs: (value) => (value === "" ? null : Number(value)),
                })}
              />
              <FieldError message={errors.target_per_week?.message} />
            </div>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-foreground">Preferred days</legend>
            <div className="flex flex-wrap gap-3">
              {DAY_LABELS.map((label, day) => (
                <div key={label} className="flex items-center gap-2">
                  <Checkbox
                    id={`day-${day}`}
                    checked={selectedDays.includes(day)}
                    onCheckedChange={(checked) => toggleDay(day, checked)}
                  />
                  <Label htmlFor={`day-${day}`} className="font-normal">
                    {label}
                  </Label>
                </div>
              ))}
            </div>
            <FieldError message={errors.preferred_days?.message} />
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="preferred_time">Preferred time</Label>
              <Input
                id="preferred_time"
                type="time"
                {...register("preferred_time", {
                  setValueAs: (value) => value || null,
                })}
              />
              <FieldError message={errors.preferred_time?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expected_duration_minutes">Expected duration</Label>
              <Input
                id="expected_duration_minutes"
                type="number"
                min={1}
                max={1440}
                {...register("expected_duration_minutes", { valueAsNumber: true })}
              />
              <FieldError message={errors.expected_duration_minutes?.message} />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="start_date">Start date</Label>
              <Input id="start_date" type="date" {...register("start_date")} />
              <FieldError message={errors.start_date?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_date">End date</Label>
              <Input
                id="end_date"
                type="date"
                {...register("end_date", {
                  setValueAs: (value) => value || null,
                })}
              />
              <FieldError message={errors.end_date?.message} />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="difficulty_rating">Difficulty</Label>
              <Input
                id="difficulty_rating"
                type="number"
                min={1}
                max={5}
                {...register("difficulty_rating", {
                  setValueAs: (value) => (value === "" ? null : Number(value)),
                })}
              />
              <FieldError message={errors.difficulty_rating?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="importance_rating">Importance</Label>
              <Input
                id="importance_rating"
                type="number"
                min={1}
                max={5}
                {...register("importance_rating", {
                  setValueAs: (value) => (value === "" ? null : Number(value)),
                })}
              />
              <FieldError message={errors.importance_rating?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                placeholder="Gym, desk, kitchen"
                {...register("location", {
                  setValueAs: (value) => value || null,
                })}
              />
              <FieldError message={errors.location?.message} />
            </div>
          </div>
        </div>
      </div>

      {showOverLimitOverride ? (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-5">
          <div className="flex items-start gap-3">
            <Checkbox
              id="force_over_limit"
              checked={Boolean(forceOverLimit)}
              onCheckedChange={(checked) =>
                setValue("force_over_limit", checked === true, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            />
            <div className="space-y-1">
              <Label htmlFor="force_over_limit">Create this commitment anyway</Label>
              <p className="text-sm leading-6 text-muted-foreground">
                Use this only when you have deliberately chosen the extra load.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {serverError ? <p className="text-sm font-medium text-destructive">{serverError}</p> : null}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isPending || (showOverLimitOverride && !forceOverLimit)}>
          Create commitment
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/commitments")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export { CommitmentForm };
