"use server";

import { createClient } from "@/lib/supabase/server";
import { buildAllEventsCsv, buildEventCsv } from "@/lib/export/csv";
import { buildAllEventsJson } from "@/lib/export/json";
import type { AnalyticsRecord, EventWithFields } from "@/lib/types";

function normalizeRecords(
  logs: Array<Record<string, unknown>>
): AnalyticsRecord[] {
  return logs.map((log) => {
    const values = (log.log_values ?? []) as Array<{
      field_id: string;
      value: string;
      field?: { label?: string };
    }>;

    const field_values: Record<string, string> = {};
    const field_labels: Record<string, string> = {};

    for (const lv of values) {
      field_values[lv.field_id] = lv.value;
      field_labels[lv.field_id] = lv.field?.label ?? lv.field_id;
    }

    const event = (log.event ?? {}) as { name?: string; color?: string; icon?: string };

    return {
      log_id: String(log.id),
      logged_at: String(log.logged_at),
      event_id: String(log.event_id),
      event_name: event.name ?? "Evento",
      event_color: event.color ?? "#c9a84c",
      event_icon: event.icon ?? "📋",
      field_values,
      field_labels,
    };
  });
}

export async function exportSingleEventCsv(eventId: string): Promise<{ fileName: string; content: string } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("id, name, event_fields(id, label, sort_order)")
    .eq("id", eventId)
    .eq("user_id", user.id)
    .single();

  if (eventError || !event) {
    return { error: eventError?.message ?? "Evento não encontrado" };
  }

  const { data: logs, error } = await supabase
    .from("logs")
    .select(
      `
      id,
      event_id,
      logged_at,
      event:events(name, color, icon),
      log_values(field_id, value, field:event_fields(label))
    `
    )
    .eq("user_id", user.id)
    .eq("event_id", eventId)
    .order("logged_at", { ascending: true });

  if (error) return { error: error.message };

  const records = normalizeRecords((logs ?? []) as Array<Record<string, unknown>>);
  const fieldOrder = ((event.event_fields ?? []) as Array<{ id: string; label: string; sort_order: number }>)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((f) => ({ id: f.id, label: f.label }));

  const rows = records.map((record) => ({
    logged_at: record.logged_at,
    fieldMap: record.field_values,
  }));

  const csv = buildEventCsv(event.name, rows, fieldOrder);
  const safeName = event.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  const fileName = `evento_${safeName}_${new Date().toISOString().slice(0, 10)}.csv`;

  return { fileName, content: csv };
}

async function getAllEventRecordsAndMeta(userId: string): Promise<{ records: AnalyticsRecord[]; events: EventWithFields[] }> {
  const supabase = await createClient();

  const [{ data: events }, { data: logs }] = await Promise.all([
    supabase
      .from("events")
      .select("*, event_fields(*)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("logs")
      .select(
        `
        id,
        event_id,
        logged_at,
        event:events(name, color, icon),
        log_values(field_id, value, field:event_fields(label))
      `
      )
      .eq("user_id", userId)
      .order("logged_at", { ascending: true }),
  ]);

  return {
    records: normalizeRecords((logs ?? []) as Array<Record<string, unknown>>),
    events: (events ?? []) as EventWithFields[],
  };
}

export async function exportAllEventsCsv(): Promise<{ fileName: string; content: string } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { records } = await getAllEventRecordsAndMeta(user.id);
  const csv = buildAllEventsCsv(records);

  return {
    fileName: `eventos_todos_${new Date().toISOString().slice(0, 10)}.csv`,
    content: csv,
  };
}

export async function exportAllEventsJson(): Promise<{ fileName: string; content: string } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { records, events } = await getAllEventRecordsAndMeta(user.id);
  const json = buildAllEventsJson(events, records);

  return {
    fileName: `eventos_todos_${new Date().toISOString().slice(0, 10)}.json`,
    content: json,
  };
}
