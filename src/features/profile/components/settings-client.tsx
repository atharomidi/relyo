"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";

import { deleteAccount, exportUserData, updateProfile } from "@/features/profile/actions";
import { profileSettingsSchema, type ProfileSettingsValues } from "@/lib/validation/schemas";
import type { Profile } from "@/types/database";
import { DAY_LABELS } from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

type SettingsClientProps = {
  profile: Profile | null;
};

const commonTimezones = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Australia/Sydney",
];

function SettingsClient({ profile }: SettingsClientProps) {
  const reminderPreferences = profile?.reminder_preferences ?? {};
  const [message, setMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const form = useForm<ProfileSettingsValues>({
    resolver: zodResolver(profileSettingsSchema) as Resolver<ProfileSettingsValues>,
    defaultValues: {
      display_name: profile?.display_name ?? "",
      timezone: profile?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC",
      week_start_day: profile?.week_start_day ?? 1,
      reminder_preferences: {
        enabled: reminderPreferences.enabled === true,
        minutes_before:
          typeof reminderPreferences.minutes_before === "number"
            ? reminderPreferences.minutes_before
            : 15,
      },
    },
  });

  function onSubmit(values: ProfileSettingsValues) {
    setMessage(null);
    startTransition(async () => {
      const result = await updateProfile(values);
      setMessage("error" in result ? result.error : "Settings saved.");
    });
  }

  return (
    <div className="space-y-6">
      <Form {...form}>
        <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="display_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Display name</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="timezone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Timezone</FormLabel>
                  <FormControl>
                    <Input list="common-timezones" {...field} />
                  </FormControl>
                  <datalist id="common-timezones">
                    {commonTimezones.map((timezone) => (
                      <option key={timezone} value={timezone} />
                    ))}
                  </datalist>
                  <FormDescription>Use an IANA timezone, such as America/Sao_Paulo.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="week_start_day"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Week starts on</FormLabel>
                  <Select value={String(field.value)} onValueChange={(value) => field.onChange(Number(value))}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose day" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {DAY_LABELS.map((label, index) => (
                        <SelectItem key={label} value={String(index)}>
                          {label}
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
              name="reminder_preferences.minutes_before"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reminder lead time</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      max={240}
                      {...field}
                      value={field.value ?? 15}
                      onChange={(event) => field.onChange(Number(event.target.value))}
                    />
                  </FormControl>
                  <FormDescription>Minutes before a planned start.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="reminder_preferences.enabled"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between gap-4 rounded-xl border border-border p-4">
                <div>
                  <FormLabel>Reminders</FormLabel>
                  <FormDescription>Use your reminder preferences for upcoming commitments.</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />

          {message ? <p className="text-sm text-muted-foreground" role="status">{message}</p> : null}
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : "Save settings"}
          </Button>
        </form>
      </Form>

      <div className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">Data export</h2>
          <p className="mt-1 text-sm text-muted-foreground">Download your Relyo data as JSON.</p>
        </div>
        <ExportButton />
      </div>

      <div className="rounded-xl border border-border p-4">
        <h2 className="font-display text-xl font-semibold tracking-tight">Privacy</h2>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
          <li>Behavioral data belongs to the user.</li>
          <li>Data is not sold.</li>
          <li>Coaching is not medical or psychological treatment.</li>
          <li>Users can export and delete their data.</li>
        </ul>
      </div>

      <DeleteAccountDialog />
    </div>
  );
}

function ExportButton() {
  const [message, setMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleExport() {
    setMessage(null);
    startTransition(async () => {
      const result = await exportUserData();
      if ("error" in result) {
        setMessage(result.error);
        return;
      }

      const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `commitment-export-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage("Export downloaded.");
    });
  }

  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" onClick={handleExport} disabled={isPending}>
        {isPending ? "Preparing..." : "Download JSON"}
      </Button>
      {message ? <p className="text-sm text-muted-foreground" role="status">{message}</p> : null}
    </div>
  );
}

function DeleteAccountDialog() {
  const [confirmation, setConfirmation] = React.useState("");
  const [message, setMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const canDelete = confirmation === "DELETE";

  function handleDelete() {
    if (!canDelete) {
      return;
    }

    setMessage(null);
    startTransition(async () => {
      const result = await deleteAccount();
      if ("error" in result) {
        setMessage(result.error);
        return;
      }
      window.location.href = "/";
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-destructive/30 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-display text-xl font-semibold tracking-tight">Account deletion</h2>
        <p className="mt-1 text-sm text-muted-foreground">Delete your account and associated Relyo data.</p>
      </div>
      <Dialog>
        <DialogTrigger asChild>
          <Button type="button" variant="destructive">Delete account</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete account?</DialogTitle>
            <DialogDescription>
              This removes your account data. Type DELETE to confirm.
            </DialogDescription>
          </DialogHeader>
          <Input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
          {message ? <p className="text-sm text-destructive" role="status">{message}</p> : null}
          <DialogFooter>
            <Button type="button" variant="destructive" onClick={handleDelete} disabled={!canDelete || isPending}>
              {isPending ? "Deleting..." : "Confirm deletion"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export { SettingsClient };
