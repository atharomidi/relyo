"use server";

import { revalidatePath } from "next/cache";

import { recordEvent } from "@/lib/events";
import { generateOccurrences } from "@/lib/recurrence/generator";
import { createClient } from "@/lib/supabase/server";
import {
  commitmentFormSchema,
  type CommitmentFormValues,
} from "@/lib/validation/schemas";
import type { Commitment, CommitmentStatus, CommitmentWithOccurrences, Profile } from "@/types/database";
import type { Json, TablesInsert, TablesUpdate } from "@/types/supabase";

type ActionResult<T = unknown> = { success: true; data?: T } | { error: string };

async function getAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { supabase, error: "You must be signed in." as const };
  }

  return { supabase, user };
}

async function getProfileTimezone(userId: string, supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.from("profiles").select("timezone").eq("id", userId).maybeSingle();
  return (data as Pick<Profile, "timezone"> | null)?.timezone ?? "UTC";
}

function commitmentInsertFromValues(
  userId: string,
  values: CommitmentFormValues,
): TablesInsert<"commitments"> {
  return {
    user_id: userId,
    title: values.title,
    description: values.description ?? null,
    category: values.category,
    why_it_matters: values.why_it_matters,
    success_definition: values.success_definition,
    minimum_version: values.minimum_version,
    frequency_type: values.frequency_type,
    target_per_week: values.target_per_week ?? null,
    preferred_days: values.preferred_days as Json,
    preferred_time: values.preferred_time ?? null,
    expected_duration_minutes: values.expected_duration_minutes,
    difficulty_rating: values.difficulty_rating ?? null,
    importance_rating: values.importance_rating ?? null,
    location: values.location ?? null,
    start_date: values.start_date,
    end_date: values.end_date ?? null,
    status: values.status,
  };
}

function commitmentUpdateFromValues(values: CommitmentFormValues): TablesUpdate<"commitments"> {
  return {
    title: values.title,
    description: values.description ?? null,
    category: values.category,
    why_it_matters: values.why_it_matters,
    success_definition: values.success_definition,
    minimum_version: values.minimum_version,
    frequency_type: values.frequency_type,
    target_per_week: values.target_per_week ?? null,
    preferred_days: values.preferred_days as Json,
    preferred_time: values.preferred_time ?? null,
    expected_duration_minutes: values.expected_duration_minutes,
    difficulty_rating: values.difficulty_rating ?? null,
    importance_rating: values.importance_rating ?? null,
    location: values.location ?? null,
    start_date: values.start_date,
    end_date: values.end_date ?? null,
    status: values.status,
  };
}

export async function listCommitments(): Promise<ActionResult<Commitment[]>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data, error } = await auth.supabase
    .from("commitments")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return { error: error.message };
  }

  return { success: true, data: (data ?? []) as Commitment[] };
}

export async function getCommitment(id: string): Promise<ActionResult<CommitmentWithOccurrences | null>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data, error } = await auth.supabase
    .from("commitments")
    .select("*, commitment_occurrences(*)")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (error) {
    return { error: error.message };
  }

  return { success: true, data: (data ?? null) as CommitmentWithOccurrences | null };
}

export async function countActiveCommitments(): Promise<ActionResult<number>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { count, error } = await auth.supabase
    .from("commitments")
    .select("id", { count: "exact", head: true })
    .eq("user_id", auth.user.id)
    .eq("status", "active");

  if (error) {
    return { error: error.message };
  }

  return { success: true, data: count ?? 0 };
}

export async function createCommitment(values: CommitmentFormValues): Promise<ActionResult<Commitment>> {
  const parsed = commitmentFormSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid commitment." };
  }

  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  if (parsed.data.status === "active" && !parsed.data.force_over_limit) {
    const activeCount = await countActiveCommitments();
    if ("error" in activeCount) {
      return activeCount;
    }

    if ((activeCount.data ?? 0) >= 3) {
      return { error: "You already have 3 active commitments. Pause one or confirm that you want to continue." };
    }
  }

  const timezone = await getProfileTimezone(auth.user.id, auth.supabase);
  const { data, error } = await auth.supabase
    .from("commitments")
    .insert(commitmentInsertFromValues(auth.user.id, parsed.data))
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  const commitment = data as Commitment;
  const occurrences = generateOccurrences({ commitment, timezone, daysAhead: 28 }).map(
    (occurrence): TablesInsert<"commitment_occurrences"> => ({
      ...occurrence,
      commitment_id: commitment.id,
      user_id: auth.user.id,
      status: "scheduled",
    }),
  );

  if (occurrences.length > 0) {
    const { error: occurrenceError } = await auth.supabase.from("commitment_occurrences").insert(occurrences);
    if (occurrenceError) {
      return { error: occurrenceError.message };
    }
  }

  await recordEvent(auth.user.id, "commitment_created", {
    commitmentId: commitment.id,
    payload: {
      title: commitment.title,
      generated_occurrences: occurrences.length,
      force_over_limit: parsed.data.force_over_limit,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/commitments");
  return { success: true, data: commitment };
}

export async function updateCommitment(
  id: string,
  values: Partial<CommitmentFormValues>,
): Promise<ActionResult<Commitment>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data: existing, error: existingError } = await auth.supabase
    .from("commitments")
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .single();

  if (existingError) {
    return { error: existingError.message };
  }

  const merged = {
    ...(existing as Commitment),
    ...values,
    force_over_limit: values.force_over_limit ?? true,
  };
  const parsed = commitmentFormSchema.safeParse(merged);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid commitment update." };
  }

  const { data, error } = await auth.supabase
    .from("commitments")
    .update(commitmentUpdateFromValues(parsed.data))
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  await recordEvent(auth.user.id, "commitment_updated", {
    commitmentId: id,
    payload: { changed_fields: Object.keys(values).filter((key) => key !== "force_over_limit") },
  });

  revalidatePath("/dashboard");
  revalidatePath("/commitments");
  return { success: true, data: data as Commitment };
}

async function setCommitmentStatus(
  id: string,
  status: CommitmentStatus,
  eventType: string,
): Promise<ActionResult<Commitment>> {
  const auth = await getAuthenticatedUser();
  if ("error" in auth) {
    return { error: auth.error ?? "You must be signed in." };
  }

  const { data, error } = await auth.supabase
    .from("commitments")
    .update({ status })
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    return { error: error.message };
  }

  await recordEvent(auth.user.id, eventType, {
    commitmentId: id,
    payload: { status },
  });

  revalidatePath("/dashboard");
  revalidatePath("/commitments");
  return { success: true, data: data as Commitment };
}

export async function pauseCommitment(id: string) {
  return setCommitmentStatus(id, "paused", "commitment_paused");
}

export async function abandonCommitment(id: string) {
  return setCommitmentStatus(id, "abandoned", "commitment_abandoned");
}

export async function archiveCommitment(id: string) {
  return setCommitmentStatus(id, "archived", "commitment_archived");
}
