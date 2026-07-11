"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";

import { submitWeeklyReview } from "@/features/reviews/actions";
import { weeklyReviewSchema, type WeeklyReviewValues } from "@/lib/validation/schemas";
import type { Commitment, WeeklyReview } from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type WeeklyReviewFormProps = {
  weekStartDate: string;
  review: WeeklyReview | null;
  commitments: Commitment[];
  experimentSuggestion?: string | null;
};

const adjustmentOptions = [
  { value: "keep", label: "Keep as is" },
  { value: "reduce_frequency", label: "Reduce frequency" },
  { value: "change_duration", label: "Change duration" },
  { value: "change_time", label: "Change time" },
  { value: "revise_minimum", label: "Revise minimum" },
  { value: "pause", label: "Pause" },
  { value: "abandon", label: "Abandon" },
] as const;

function WeeklyReviewForm({
  weekStartDate,
  review,
  commitments,
  experimentSuggestion,
}: WeeklyReviewFormProps) {
  const [message, setMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const form = useForm<WeeklyReviewValues>({
    resolver: zodResolver(weeklyReviewSchema) as Resolver<WeeklyReviewValues>,
    defaultValues: {
      week_start_date: weekStartDate,
      reflection_helped: review?.reflection_helped ?? "",
      reflection_hindered: review?.reflection_hindered ?? "",
      reflection_matters: review?.reflection_matters ?? "",
      reflection_change: review?.reflection_change ?? "",
      reflection_adjustment: review?.reflection_adjustment ?? "",
      experiment_accepted: review?.experiment_accepted ?? null,
      adjustments: commitments.map((commitment) => ({
        commitment_id: commitment.id,
        action: "keep",
        value: "",
      })),
    },
  });

  function onSubmit(values: WeeklyReviewValues) {
    setMessage(null);
    startTransition(async () => {
      const result = await submitWeeklyReview(values);
      setMessage("error" in result ? result.error : "Weekly review saved.");
    });
  }

  return (
    <Form {...form}>
      <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
        <input type="hidden" {...form.register("week_start_date")} />

        <div className="grid gap-4">
          <ReflectionField name="reflection_helped" label="What helped you follow through?" />
          <ReflectionField name="reflection_hindered" label="What got in the way?" />
          <ReflectionField name="reflection_matters" label="What still feels worth protecting?" />
          <ReflectionField name="reflection_change" label="What would you change next week?" />
          <ReflectionField name="reflection_adjustment" label="Any note to your future self?" />
        </div>

        {commitments.length > 0 ? (
          <div className="space-y-4 rounded-xl border border-border p-4">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-tight">Commitment adjustments</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Keep what is working and make small changes where the week gave you useful evidence.
              </p>
            </div>
            <div className="space-y-4">
              {commitments.map((commitment, index) => (
                <div key={commitment.id} className="grid gap-3 rounded-lg bg-muted/40 p-3 sm:grid-cols-[1fr_12rem_1fr]">
                  <div>
                    <p className="text-sm font-medium">{commitment.title}</p>
                    <p className="text-xs text-muted-foreground">Current minimum: {commitment.minimum_version}</p>
                  </div>
                  <FormField
                    control={form.control}
                    name={`adjustments.${index}.action`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="sr-only">Adjustment</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose action" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {adjustmentOptions.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`adjustments.${index}.value`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="sr-only">Adjustment detail</FormLabel>
                        <FormControl>
                          <Input placeholder="New value if needed" {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {experimentSuggestion ? (
          <div className="space-y-3 rounded-xl border border-border p-4">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-tight">Weekly experiment suggestion</h2>
              <p className="mt-1 text-sm text-muted-foreground">{experimentSuggestion}</p>
            </div>
            <FormField
              control={form.control}
              name="experiment_accepted"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Response</FormLabel>
                  <Select
                    value={field.value == null ? "undecided" : field.value ? "accepted" : "rejected"}
                    onValueChange={(value) => field.onChange(value === "undecided" ? null : value === "accepted")}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose response" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="undecided">Decide later</SelectItem>
                      <SelectItem value="accepted">Accept for next week</SelectItem>
                      <SelectItem value="rejected">Reject for now</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        ) : null}

        {message ? <p className="text-sm text-muted-foreground" role="status">{message}</p> : null}
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : "Save weekly review"}
        </Button>
      </form>
    </Form>
  );
}

function ReflectionField({ name, label }: { name: keyof WeeklyReviewValues; label: string }) {
  return (
    <FormField
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Textarea {...field} value={typeof field.value === "string" ? field.value : ""} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export { WeeklyReviewForm };
