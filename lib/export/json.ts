import type { AnalyticsRecord, EventWithFields } from "@/lib/types";

export function buildAllEventsJson(events: EventWithFields[], records: AnalyticsRecord[]): string {
  const grouped = new Map<string, AnalyticsRecord[]>();

  for (const record of records) {
    const list = grouped.get(record.event_id) ?? [];
    list.push(record);
    grouped.set(record.event_id, list);
  }

  const payload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    events: events.map((event) => ({
      id: event.id,
      name: event.name,
      icon: event.icon,
      color: event.color,
      fields: event.event_fields.map((f) => ({
        id: f.id,
        label: f.label,
        field_type: f.field_type,
        required: f.required,
        sort_order: f.sort_order,
      })),
      logs: (grouped.get(event.id) ?? []).map((record) => ({
        id: record.log_id,
        logged_at: record.logged_at,
        values: record.field_values,
      })),
    })),
  };

  return JSON.stringify(payload, null, 2);
}
