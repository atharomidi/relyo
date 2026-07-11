"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import type { z } from "zod";

import { completeOnboarding } from "@/features/onboarding/actions";
import { onboardingSchema, type OnboardingValues } from "@/lib/validation/schemas";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  DAY_LABELS,
  FREQUENCY_TYPES,
  type Category,
  type FrequencyType,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type OnboardingFormValues = z.input<typeof onboardingSchema>;

const steps = [
  {
    title: "Welcome",
    eyebrow: "Step 1",
    description:
      "Relyo works best when the first promise is small, specific, and observable.",
  },
  {
    title: "Choose one area",
    eyebrow: "Step 2",
    description: "Pick one part of life where follow-through would matter this week.",
  },
  {
    title: "Define the commitment",
    eyebrow: "Step 3",
    description: "Make the promise clear enough that future you can record it honestly.",
  },
  {
    title: "Schedule the first occurrence",
    eyebrow: "Step 4",
    description: "Give this commitment a real place on the calendar.",
  },
  {
    title: "Confirm",
    eyebrow: "Step 5",
    description: "You are ready to start with one measured commitment.",
  },
];

const fieldsByStep: Record<number, FieldPath<OnboardingFormValues>[]> = {
  1: ["category"],
  2: [
    "title",
    "why_it_matters",
    "success_definition",
    "minimum_version",
    "frequency_type",
    "target_per_week",
    "preferred_days",
    "expected_duration_minutes",
  ],
  3: [
    "planned_date",
    "planned_start_time",
    "expected_duration_minutes",
    "location",
    "reminder_enabled",
  ],
};

const frequencyLabels: Record<FrequencyType, string> = {
  once: "Once",
  daily: "Daily",
  weekly: "Weekly",
  custom: "Custom",
};

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function getTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

type OnboardingFormProps = {
  displayName: string;
};

function getActionError(
  result: Awaited<ReturnType<typeof completeOnboarding>> | undefined,
) {
  return result && "error" in result ? result.error : null;
}

export function OnboardingForm({ displayName }: OnboardingFormProps) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const progress = ((step + 1) / steps.length) * 100;

  const form = useForm<OnboardingFormValues, unknown, OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    mode: "onBlur",
    defaultValues: {
      category: "health",
      title: "",
      why_it_matters: "",
      success_definition: "",
      minimum_version: "",
      frequency_type: "weekly",
      target_per_week: 3,
      preferred_days: [],
      preferred_time: "09:00",
      expected_duration_minutes: 30,
      planned_date: todayIsoDate(),
      planned_start_time: "09:00",
      location: "",
      reminder_enabled: false,
      display_name: displayName,
      timezone: getTimezone(),
    },
  });

  const selectedCategory = form.watch("category");
  const selectedFrequency = form.watch("frequency_type");
  const summary = form.watch();

  const categoryOptions = useMemo(
    () =>
      CATEGORIES.map((category) => ({
        value: category,
        label: CATEGORY_LABELS[category],
      })),
    [],
  );

  async function goNext() {
    const fields = fieldsByStep[step];
    const isValid = fields ? await form.trigger(fields) : true;

    if (isValid) {
      setStep((current) => Math.min(current + 1, steps.length - 1));
    }
  }

  function goBack() {
    setStep((current) => Math.max(current - 1, 0));
  }

  function onSubmit(values: OnboardingValues) {
    setError(null);

    startTransition(async () => {
      const result = await completeOnboarding({
        ...values,
        preferred_time: values.planned_start_time,
      });
      const actionError = getActionError(result);

      if (actionError) {
        setError(actionError);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <aside className="rounded-2xl border border-border bg-card/72 p-5 shadow-sm backdrop-blur">
        <Progress value={progress} />
        <ol className="mt-6 space-y-3">
          {steps.map((item, index) => (
            <li
              key={item.title}
              className={
                index === step
                  ? "rounded-xl bg-accent p-3 text-foreground"
                  : "rounded-xl p-3 text-muted-foreground"
              }
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">
                {item.eyebrow}
              </p>
              <p className="mt-1 font-semibold">{item.title}</p>
            </li>
          ))}
        </ol>
      </aside>

      <Card className="border-border/80 bg-card/90 shadow-lg shadow-primary/5 backdrop-blur">
        <CardContent className="p-6 sm:p-8">
          <div className="mb-8">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-primary">
              {steps[step].eyebrow}
            </p>
            <h1 className="mt-3 text-4xl sm:text-5xl">{steps[step].title}</h1>
            <p className="mt-4 max-w-2xl text-lg leading-8">
              {steps[step].description}
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {step === 0 ? (
                <div className="space-y-5">
                  <p className="max-w-2xl text-xl leading-9 text-foreground">
                    You do not need a perfect system today. Start by choosing one
                    commitment that matters, define what success means, and schedule the
                    first honest attempt.
                  </p>
                  <p className="max-w-2xl leading-7">
                    Relyo will help you compare the plan with reality, then turn
                    those observations into calmer, better decisions.
                  </p>
                </div>
              ) : null}

              {step === 1 ? (
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Area</FormLabel>
                      <FormControl>
                        <RadioGroup
                          value={field.value}
                          onValueChange={field.onChange}
                          className="grid gap-3 sm:grid-cols-2"
                        >
                          {categoryOptions.map((category) => (
                            <label
                              key={category.value}
                              className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background/70 p-4 transition-colors hover:border-primary/40 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent"
                            >
                              <RadioGroupItem value={category.value} />
                              <span className="font-semibold">{category.label}</span>
                            </label>
                          ))}
                        </RadioGroup>
                      </FormControl>
                      <FormDescription>
                        Keep this first commitment focused on one area.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              {step === 2 ? (
                <div className="grid gap-6">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Commitment title</FormLabel>
                        <FormControl>
                          <Input placeholder="Walk for 30 minutes" {...field} />
                        </FormControl>
                        <FormDescription>
                          Use an action you can observe, not a mood or identity.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="why_it_matters"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Why this matters</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="I want steadier energy and a routine that supports my health."
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid gap-6 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="success_definition"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>What counts as success?</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="I leave the house and walk for the planned duration."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="minimum_version"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Minimum version</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Put on shoes and walk around the block for 5 minutes."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid gap-6 md:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="frequency_type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Frequency</FormLabel>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Choose frequency" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {FREQUENCY_TYPES.map((frequency) => (
                                <SelectItem key={frequency} value={frequency}>
                                  {frequencyLabels[frequency]}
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
                      name="target_per_week"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target per week</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              max={7}
                              value={field.value ?? ""}
                              onChange={(event) =>
                                field.onChange(event.target.valueAsNumber)
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="expected_duration_minutes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Duration</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              max={1440}
                              value={field.value}
                              onChange={(event) =>
                                field.onChange(event.target.valueAsNumber)
                              }
                            />
                          </FormControl>
                          <FormDescription>Minutes</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {selectedFrequency === "weekly" || selectedFrequency === "custom" ? (
                    <FormField
                      control={form.control}
                      name="preferred_days"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Preferred days</FormLabel>
                          <div className="flex flex-wrap gap-2">
                            {DAY_LABELS.map((label, day) => (
                              <label
                                key={label}
                                className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-2 text-sm font-semibold transition-colors hover:border-primary/40 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent"
                              >
                                <Checkbox
                                  checked={(field.value ?? []).includes(day)}
                                  onCheckedChange={(checked) => {
                                    const currentDays = field.value ?? [];
                                    const next = checked
                                      ? [...currentDays, day]
                                      : currentDays.filter((value) => value !== day);
                                    field.onChange([...new Set(next)].sort());
                                  }}
                                />
                                {label}
                              </label>
                            ))}
                          </div>
                          <FormDescription>
                            Optional, but useful if certain days tend to work better.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ) : null}
                </div>
              ) : null}

              {step === 3 ? (
                <div className="grid gap-6">
                  <div className="grid gap-6 md:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="planned_date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="planned_start_time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start time</FormLabel>
                          <FormControl>
                            <Input type="time" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="expected_duration_minutes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Duration</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              max={1440}
                              value={field.value}
                              onChange={(event) =>
                                field.onChange(event.target.valueAsNumber)
                              }
                            />
                          </FormControl>
                          <FormDescription>Minutes</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Kitchen table, gym, library, park"
                            value={field.value ?? ""}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormDescription>Optional</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="reminder_enabled"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background/70 p-4">
                        <div>
                          <FormLabel>Reminder</FormLabel>
                          <FormDescription>
                            Turn this on if a small nudge would help the first attempt.
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              ) : null}

              {step === 4 ? (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-primary/25 bg-accent p-5">
                    <p className="text-xl leading-8 text-foreground">
                      You are not promising perfection. You are making one promise
                      observable, so you can learn from what happens next.
                    </p>
                  </div>
                  <dl className="grid gap-4 rounded-2xl border border-border bg-background/70 p-5 sm:grid-cols-2">
                    <div>
                      <dt className="text-sm font-semibold text-muted-foreground">
                        Area
                      </dt>
                      <dd className="mt-1 font-semibold">
                        {CATEGORY_LABELS[selectedCategory as Category]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-semibold text-muted-foreground">
                        Commitment
                      </dt>
                      <dd className="mt-1 font-semibold">{summary.title}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-semibold text-muted-foreground">
                        First occurrence
                      </dt>
                      <dd className="mt-1 font-semibold">
                        {summary.planned_date} at {summary.planned_start_time}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-semibold text-muted-foreground">
                        Minimum version
                      </dt>
                      <dd className="mt-1 font-semibold">{summary.minimum_version}</dd>
                    </div>
                  </dl>
                </div>
              ) : null}

              {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}

              <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={goBack}
                  disabled={step === 0 || isPending}
                >
                  Back
                </Button>

                {step < steps.length - 1 ? (
                  <Button type="button" onClick={goNext}>
                    Continue
                  </Button>
                ) : (
                  <Button type="submit" disabled={isPending}>
                    {isPending ? "Creating commitment..." : "Complete onboarding"}
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
