"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { addDays, format } from "date-fns";
import { useForm, type Resolver } from "react-hook-form";

import {
  acceptExperiment,
  completeExperiment,
  createExperiment,
  rejectExperiment,
} from "@/features/experiments/actions";
import { experimentSchema, type ExperimentFormValues } from "@/lib/validation/schemas";
import type { Commitment, Experiment, Json } from "@/types/database";
import { EXPERIMENT_TYPES } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

type ExperimentsClientProps = {
  experiments: Experiment[];
  commitments: Commitment[];
};

type ResultPayload = {
  baseline?: { eligible?: number; completionRate?: number };
  intervention?: { eligible?: number; completionRate?: number };
  absoluteDifference?: number;
  medianStartDelayDifferenceMs?: number | null;
  evidenceWarning?: string | null;
};

const experimentTypeLabels: Record<(typeof EXPERIMENT_TYPES)[number], string> = {
  move_time_of_day: "Move time of day",
  reduce_duration: "Reduce duration",
  clearer_first_step: "Clearer first step",
  minimum_version_first: "Minimum version first",
  reduce_frequency: "Reduce frequency",
  change_location: "Change location",
  remove_distraction: "Remove distraction",
};

function ExperimentsClient({ experiments, commitments }: ExperimentsClientProps) {
  return (
    <div className="space-y-6">
      <CreateExperimentForm commitments={commitments} />
      <div className="space-y-4">
        {experiments.map((experiment) => (
          <ExperimentCard key={experiment.id} experiment={experiment} />
        ))}
      </div>
    </div>
  );
}

function CreateExperimentForm({ commitments }: { commitments: Commitment[] }) {
  const [message, setMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const today = format(new Date(), "yyyy-MM-dd");
  const form = useForm<ExperimentFormValues>({
    resolver: zodResolver(experimentSchema) as Resolver<ExperimentFormValues>,
    defaultValues: {
      commitment_id: commitments[0]?.id ?? "",
      title: "",
      hypothesis: "",
      experiment_type: "clearer_first_step",
      intervention_description: "",
      baseline_start: "",
      baseline_end: "",
      intervention_start: today,
      intervention_end: format(addDays(new Date(), 13), "yyyy-MM-dd"),
      outcome_metric: "completion_rate",
    },
  });

  function onSubmit(values: ExperimentFormValues) {
    setMessage(null);
    startTransition(async () => {
      const result = await createExperiment({
        ...values,
        baseline_start: values.baseline_start || null,
        baseline_end: values.baseline_end || null,
      });
      if ("error" in result) {
        setMessage(result.error);
        return;
      }
      form.reset({
        ...form.getValues(),
        title: "",
        hypothesis: "",
        intervention_description: "",
      });
      setMessage("Experiment created.");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create an experiment</CardTitle>
        <CardDescription>Change one condition, observe what happens, and keep what works.</CardDescription>
      </CardHeader>
      <CardContent>
        {commitments.length === 0 ? (
          <p className="text-sm text-muted-foreground">Create a commitment before starting an experiment.</p>
        ) : (
          <Form {...form}>
            <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
              <FormField
                control={form.control}
                name="commitment_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Commitment</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose commitment" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {commitments.map((commitment) => (
                          <SelectItem key={commitment.id} value={commitment.id}>
                            {commitment.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField name="title" label="Title" placeholder="Try mornings for writing" />
                <FormField
                  control={form.control}
                  name="experiment_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {EXPERIMENT_TYPES.map((type) => (
                            <SelectItem key={type} value={type}>
                              {experimentTypeLabels[type]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <TextareaField name="hypothesis" label="Hypothesis" />
              <TextareaField name="intervention_description" label="What will change?" />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField name="baseline_start" label="Baseline start" type="date" />
                <TextField name="baseline_end" label="Baseline end" type="date" />
                <TextField name="intervention_start" label="Intervention start" type="date" />
                <TextField name="intervention_end" label="Intervention end" type="date" />
              </div>
              {message ? <p className="text-sm text-muted-foreground" role="status">{message}</p> : null}
              <Button type="submit" disabled={isPending}>
                {isPending ? "Creating..." : "Create experiment"}
              </Button>
            </form>
          </Form>
        )}
      </CardContent>
    </Card>
  );
}

function ExperimentCard({ experiment }: { experiment: Experiment }) {
  const [message, setMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const results = readResults(experiment.result_payload);

  function runAction(action: "accept" | "reject" | "complete") {
    setMessage(null);
    startTransition(async () => {
      const result =
        action === "accept"
          ? await acceptExperiment(experiment.id)
          : action === "reject"
            ? await rejectExperiment(experiment.id)
            : await completeExperiment(experiment.id);
      setMessage("error" in result ? result.error : "Experiment updated.");
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>{experiment.title}</CardTitle>
            <CardDescription>{experiment.hypothesis}</CardDescription>
          </div>
          <Badge variant="outline">{experiment.status}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-6 text-muted-foreground">{experiment.intervention_description}</p>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <ResultItem label="Baseline" value={`${experiment.baseline_start ?? "auto"} to ${experiment.baseline_end ?? "auto"}`} />
          <ResultItem label="Intervention" value={`${experiment.intervention_start ?? "not set"} to ${experiment.intervention_end ?? "not set"}`} />
        </div>
        {results ? (
          <div className="grid gap-3 rounded-xl bg-muted/40 p-4 text-sm sm:grid-cols-2">
            <ResultItem label="Baseline rate" value={formatRate(results.baseline?.completionRate)} />
            <ResultItem label="Intervention rate" value={formatRate(results.intervention?.completionRate)} />
            <ResultItem label="Absolute difference" value={formatSignedRate(results.absoluteDifference)} />
            <ResultItem label="Median start delay difference" value={formatDelayDifference(results.medianStartDelayDifferenceMs)} />
            <ResultItem
              label="Sample size"
              value={`${results.baseline?.eligible ?? 0} baseline, ${results.intervention?.eligible ?? 0} intervention`}
            />
            <ResultItem label="Evidence warning" value={results.evidenceWarning ?? "No warning"} />
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {experiment.status === "proposed" ? (
            <>
              <Button type="button" size="sm" onClick={() => runAction("accept")} disabled={isPending}>
                Accept
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => runAction("reject")} disabled={isPending}>
                Reject
              </Button>
            </>
          ) : null}
          {experiment.status === "active" ? (
            <Button type="button" size="sm" onClick={() => runAction("complete")} disabled={isPending}>
              Complete and calculate results
            </Button>
          ) : null}
        </div>
        {message ? <p className="text-sm text-muted-foreground" role="status">{message}</p> : null}
      </CardContent>
    </Card>
  );
}

function TextField({
  name,
  label,
  type = "text",
  placeholder,
}: {
  name: keyof ExperimentFormValues;
  label: string;
  type?: string;
  placeholder?: string;
}) {
  return (
    <FormField
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input type={type} placeholder={placeholder} {...field} value={String(field.value ?? "")} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function TextareaField({ name, label }: { name: keyof ExperimentFormValues; label: string }) {
  return (
    <FormField
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Textarea {...field} value={String(field.value ?? "")} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function ResultItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium text-foreground">{value}</p>
    </div>
  );
}

function readResults(payload: Record<string, Json>): ResultPayload | null {
  if (!payload || Object.keys(payload).length === 0) {
    return null;
  }

  return payload as ResultPayload;
}

function formatRate(value: number | undefined) {
  return typeof value === "number" ? `${Math.round(value * 100)}%` : "Not calculated";
}

function formatSignedRate(value: number | undefined) {
  if (typeof value !== "number") {
    return "Not calculated";
  }

  const sign = value > 0 ? "+" : "";
  return `${sign}${Math.round(value * 100)} pts`;
}

function formatDelayDifference(value: number | null | undefined) {
  if (typeof value !== "number") {
    return "Not enough start data";
  }

  const minutes = Math.round(Math.abs(value) / 60000);
  if (minutes === 0) {
    return "No change";
  }

  return value > 0 ? `${minutes} min later` : `${minutes} min earlier`;
}

export { ExperimentsClient };
