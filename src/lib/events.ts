"use server";

import { createClient } from "@/lib/supabase/server";
import type { Json, TablesInsert } from "@/types/supabase";

export type RecordEventOptions = {
  commitmentId?: string | null;
  occurrenceId?: string | null;
  payload?: Record<string, Json>;
};

export async function recordEvent(
  userId: string,
  eventType: string,
  { commitmentId = null, occurrenceId = null, payload = {} }: RecordEventOptions = {},
) {
  const supabase = await createClient();
  const event: TablesInsert<"behavior_events"> = {
    user_id: userId,
    commitment_id: commitmentId,
    occurrence_id: occurrenceId,
    event_type: eventType,
    event_payload: payload,
  };

  const { error } = await supabase.from("behavior_events").insert(event);

  if (error) {
    console.error("Failed to record behavior event", {
      eventType,
      userId,
      commitmentId,
      occurrenceId,
      error,
    });
  }
}
