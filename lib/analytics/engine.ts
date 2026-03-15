import type {
  AnalyticsExecutionResult,
  AnalyticsRecord,
  DbDashboardAnalysis,
} from "@/lib/types";

function dayKey(isoDate: string): string {
  return new Date(isoDate).toISOString().slice(0, 10);
}

function parseNumberValue(raw: string | undefined): number {
  if (!raw) return 0;

  const normalizedRaw = raw.trim().toLowerCase();
  if (normalizedRaw === "sim") return 1;
  if (normalizedRaw === "não" || normalizedRaw === "nao") return 0;

  // Treat hour values (HH:mm) as decimal hours for trend analysis.
  if (/^\d{1,2}:\d{2}$/.test(normalizedRaw)) {
    const [h, m] = normalizedRaw.split(":").map((n) => Number(n));
    if (Number.isFinite(h) && Number.isFinite(m)) {
      return h + m / 60;
    }
  }

  const normalized = raw.replace(",", ".");
  const num = Number(normalized);
  return Number.isFinite(num) ? num : 0;
}

export function runPresetAnalysis(
  analysis: DbDashboardAnalysis,
  records: AnalyticsRecord[]
): AnalyticsExecutionResult {
  const presetKey = analysis.preset_key ?? "logs_per_day";

  if (presetKey === "event_frequency") {
    const grouped = new Map<string, number>();
    for (const record of records) {
      grouped.set(record.event_name, (grouped.get(record.event_name) ?? 0) + 1);
    }

    return {
      chartType: analysis.chart_type,
      title: analysis.name,
      series: [
        {
          name: "Registros",
          points: Array.from(grouped.entries()).map(([x, y]) => ({ x, y })),
        },
      ],
    };
  }

  if (presetKey === "field_numeric_trend" && analysis.field_id) {
    const grouped = new Map<string, number>();
    for (const record of records) {
      const key = dayKey(record.logged_at);
      const value = parseNumberValue(record.field_values[analysis.field_id]);
      grouped.set(key, (grouped.get(key) ?? 0) + value);
    }

    return {
      chartType: analysis.chart_type,
      title: analysis.name,
      series: [
        {
          name: "Valor",
          points: Array.from(grouped.entries()).map(([x, y]) => ({ x, y })),
        },
      ],
    };
  }

  if (presetKey === "yes_no_balance" && analysis.field_id) {
    let yes = 0;
    let no = 0;

    for (const record of records) {
      const value = (record.field_values[analysis.field_id] ?? "").toLowerCase();
      if (value === "sim") yes += 1;
      if (value === "não" || value === "nao") no += 1;
    }

    return {
      chartType: analysis.chart_type,
      title: analysis.name,
      series: [
        {
          name: "Respostas",
          points: [
            { x: "Sim", y: yes },
            { x: "Nao", y: no },
          ],
        },
      ],
    };
  }

  const grouped = new Map<string, number>();
  for (const record of records) {
    const key = dayKey(record.logged_at);
    grouped.set(key, (grouped.get(key) ?? 0) + 1);
  }

  return {
    chartType: analysis.chart_type,
    title: analysis.name,
    series: [
      {
        name: "Logs",
        points: Array.from(grouped.entries()).map(([x, y]) => ({ x, y })),
      },
    ],
  };
}
