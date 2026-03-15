"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type {
  DbEvent,
  DbEventField,
  EventWithFields,
  EventWithStats,
} from "@/lib/types";

/* ── Fetch all events (with fields) ──────────────────── */

export async function getEvents(): Promise<EventWithFields[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("events")
    .select("*, event_fields(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("getEvents error:", error);
    return [];
  }

  return (data ?? []).map((e: Record<string, unknown>) => ({
    ...e,
    event_fields: ((e.event_fields ?? []) as DbEventField[]).sort(
      (a: DbEventField, b: DbEventField) => a.sort_order - b.sort_order
    ),
  })) as EventWithFields[];
}

/* ── Fetch events with log statistics ────────────────── */

export async function getEventsWithStats(): Promise<EventWithStats[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: events } = await supabase
    .from("events")
    .select("*, event_fields(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (!events) return [];

  // Get log counts and last log for each event
  const enriched: EventWithStats[] = [];

  for (const event of events as Record<string, unknown>[]) {
    const eventId = event.id as string;
    // Total log count
    const { count } = await supabase
      .from("logs")
      .select("*", { count: "exact", head: true })
      .eq("event_id", eventId);

    // Last log
    const { data: lastLog } = await supabase
      .from("logs")
      .select("logged_at")
      .eq("event_id", eventId)
      .order("logged_at", { ascending: false })
      .limit(1)
      .single();

    // Logs per day for last 14 days
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const { data: recentLogs } = await supabase
      .from("logs")
      .select("logged_at")
      .eq("event_id", eventId)
      .gte("logged_at", fourteenDaysAgo.toISOString())
      .order("logged_at", { ascending: true });

    // Bucket into 14 days
    const dailyCounts = new Array(14).fill(0);
    for (const log of recentLogs ?? []) {
      const d = new Date(log.logged_at);
      const dayIndex = Math.floor(
        (d.getTime() - fourteenDaysAgo.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (dayIndex >= 0 && dayIndex < 14) {
        dailyCounts[dayIndex]++;
      }
    }

    enriched.push({
      ...(event as unknown as DbEvent),
      event_fields: ((event.event_fields ?? []) as DbEventField[]).sort(
        (a: DbEventField, b: DbEventField) => a.sort_order - b.sort_order
      ),
      log_count: count ?? 0,
      last_log_at: lastLog?.logged_at ?? null,
      recent_log_counts: dailyCounts,
    });
  }

  return enriched;
}

/* ── Fetch single event ──────────────────────────────── */

export async function getEvent(
  eventId: string
): Promise<EventWithFields | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("*, event_fields(*)")
    .eq("id", eventId)
    .single();

  if (error || !data) return null;

  const d = data as Record<string, unknown>;
  return {
    ...(d as unknown as DbEvent),
    event_fields: ((d.event_fields ?? []) as DbEventField[]).sort(
      (a: DbEventField, b: DbEventField) => a.sort_order - b.sort_order
    ),
  } as EventWithFields;
}

/* ── Create event ────────────────────────────────────── */

interface CreateEventInput {
  name: string;
  icon: string;
  icon_url: string | null;
  color: string;
  fields: { label: string; field_type: string; required: boolean }[];
}

export async function createEvent(input: CreateEventInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: event, error: eventErr } = await supabase
    .from("events")
    .insert({
      user_id: user.id,
      name: input.name,
      icon: input.icon,
      ...(input.icon_url ? { icon_url: input.icon_url } : {}),
      color: input.color,
    })
    .select()
    .single();

  if (eventErr || !event) return { error: eventErr?.message ?? "Failed" };

  // Insert fields
  if (input.fields.length > 0) {
    const fieldRows = input.fields.map((f, i) => ({
      event_id: event.id,
      label: f.label,
      field_type: f.field_type,
      required: f.required,
      sort_order: i,
    }));

    const { error: fieldsErr } = await supabase
      .from("event_fields")
      .insert(fieldRows);

    if (fieldsErr) return { error: fieldsErr.message };
  }

  revalidatePath("/eventos");
  revalidatePath("/log");
  revalidatePath("/");
  return { data: event as DbEvent };
}

/* ── Delete event ────────────────────────────────────── */

export async function deleteEvent(eventId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("events").delete().eq("id", eventId);
  if (error) return { error: error.message };
  revalidatePath("/eventos");
  revalidatePath("/log");
  revalidatePath("/");
  return { data: true };
}

/* ── Update event (increments version) ───────────────── */

interface UpdateEventInput {
  id: string;
  name: string;
  icon: string;
  icon_url: string | null;
  color: string;
  fields: { id?: string; label: string; field_type: string; required: boolean }[];
}

export async function updateEvent(input: UpdateEventInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Get current event
  const { data: current } = await supabase
    .from("events")
    .select("id, version")
    .eq("id", input.id)
    .eq("user_id", user.id)
    .single();

  if (!current) return { error: "Evento não encontrado" };

  const currentVersion = typeof current.version === "number" ? current.version : 1;
  const newVersion = currentVersion + 1;

  // Build update payload — only include columns that exist
  const updatePayload: Record<string, unknown> = {
    name: input.name,
    icon: input.icon,
    color: input.color,
  };
  // icon_url and version may not exist if migration hasn't run
  updatePayload.icon_url = input.icon_url;
  updatePayload.version = newVersion;

  // Update event
  const { error: eventErr } = await supabase
    .from("events")
    .update(updatePayload)
    .eq("id", input.id)
    .eq("user_id", user.id);

  if (eventErr) return { error: eventErr.message };

  // Delete existing fields and re-insert
  await supabase.from("event_fields").delete().eq("event_id", input.id);

  if (input.fields.length > 0) {
    const fieldRows = input.fields.map((f, i) => ({
      event_id: input.id,
      label: f.label,
      field_type: f.field_type,
      required: f.required,
      sort_order: i,
    }));

    const { error: fieldsErr } = await supabase
      .from("event_fields")
      .insert(fieldRows);

    if (fieldsErr) return { error: fieldsErr.message };
  }

  revalidatePath("/eventos");
  revalidatePath("/log");
  revalidatePath("/");
  return { data: { version: newVersion } };
}
