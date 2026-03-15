import type { AnalyticsRecord } from "@/lib/types";

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, " ");
  if (safe.includes(",") || safe.includes('"')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildEventCsv(
  eventName: string,
  rows: Array<{ logged_at: string; fieldMap: Record<string, string> }>,
  fieldOrder: Array<{ id: string; label: string }>
): string {
  const headers = ["Evento", "DataHora", ...fieldOrder.map((f) => f.label)].map(escapeCsvCell);
  const csvRows = [headers.join(",")];

  for (const row of rows) {
    const line = [
      eventName,
      new Date(row.logged_at).toISOString(),
      ...fieldOrder.map((f) => row.fieldMap[f.id] ?? ""),
    ].map((v) => escapeCsvCell(String(v)));
    csvRows.push(line.join(","));
  }

  return csvRows.join("\n");
}

export function buildAllEventsCsv(records: AnalyticsRecord[]): string {
  const fieldKeys = new Set<string>();
  const fieldLabels = new Map<string, string>();

  for (const record of records) {
    for (const fieldId of Object.keys(record.field_values)) {
      fieldKeys.add(fieldId);
      fieldLabels.set(fieldId, record.field_labels[fieldId] ?? fieldId);
    }
  }

  const orderedFieldIds = Array.from(fieldKeys).sort((a, b) => {
    const la = fieldLabels.get(a) ?? a;
    const lb = fieldLabels.get(b) ?? b;
    return la.localeCompare(lb);
  });

  const headers = ["Evento", "DataHora", ...orderedFieldIds.map((id) => fieldLabels.get(id) ?? id)].map(escapeCsvCell);
  const lines = [headers.join(",")];

  for (const record of records) {
    const row = [
      record.event_name,
      new Date(record.logged_at).toISOString(),
      ...orderedFieldIds.map((id) => record.field_values[id] ?? ""),
    ].map((v) => escapeCsvCell(String(v)));

    lines.push(row.join(","));
  }

  return lines.join("\n");
}
