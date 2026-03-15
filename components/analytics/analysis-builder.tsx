"use client";

import { useMemo, useState } from "react";
import { Button, Card, Label, Pill, TextInput } from "@/components/ui";
import { getEvents } from "@/lib/actions/events";
import { createDashboardAnalysis, updateDashboardAnalysis } from "@/lib/actions/analytics";
import { ANALYSIS_PRESETS } from "@/lib/analytics/presets";
import { useLocalFirstData } from "@/hooks/use-local-first-data";
import type { AnalysisChartType, AnalysisMode, DbDashboardAnalysis, EventWithFields } from "@/lib/types";

interface AnalysisBuilderProps {
  onSaved: () => void;
  onCancel: () => void;
  initialAnalysis?: DbDashboardAnalysis | null;
}

const chartTypes: AnalysisChartType[] = ["line", "bar", "donut", "scatter", "area"];

const customTemplate = `// Retorne no formato { chartType, title, series }
// series: [{ name: "Serie", points: [{ x: "2026-03-15", y: 7 }] }]

const grouped = helpers.groupByDay(records);
const points = [];

for (const [day, items] of grouped.entries()) {
  points.push({ x: day, y: items.length });
}

return {
  chartType: "line",
  title: "Minha analise",
  series: [{ name: "Registros", points }],
};`;

export function AnalysisBuilder({ onSaved, onCancel, initialAnalysis = null }: AnalysisBuilderProps) {
  const isEdit = Boolean(initialAnalysis);

  const [name, setName] = useState(initialAnalysis?.name ?? "Nova análise");
  const [mode, setMode] = useState<AnalysisMode>(initialAnalysis?.mode ?? "preset");
  const [chartType, setChartType] = useState<AnalysisChartType>(initialAnalysis?.chart_type ?? "line");
  const [presetKey, setPresetKey] = useState(initialAnalysis?.preset_key ?? "logs_per_day");
  const [timeRange, setTimeRange] = useState(initialAnalysis?.time_range ?? "30d");
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>(initialAnalysis?.scope_event_ids ?? []);
  const [fieldId, setFieldId] = useState<string>(initialAnalysis?.field_id ?? "");
  const [customJs, setCustomJs] = useState(initialAnalysis?.custom_js ?? customTemplate);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const { data: events } = useLocalFirstData<EventWithFields[]>({
    key: "analytics:builder:events",
    fetcher: getEvents,
    fallbackData: [],
    ttlMs: 20 * 60 * 1000,
  });

  const availableFields = useMemo(() => {
    const selected = new Set(selectedEventIds);
    const list = events
      .filter((ev) => selected.size === 0 || selected.has(ev.id))
      .flatMap((ev) => ev.event_fields.map((field) => ({
        id: field.id,
        label: `${ev.name} · ${field.label}`,
      })));

    const seen = new Set<string>();
    return list.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [events, selectedEventIds]);

  const selectedPreset = ANALYSIS_PRESETS.find((preset) => preset.key === presetKey);

  const toggleEvent = (eventId: string) => {
    setSelectedEventIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId]
    );
  };

  const handleSave = async () => {
    setError("");
    if (!name.trim()) {
      setError("Informe um nome para a análise.");
      return;
    }

    if (mode === "preset" && selectedPreset?.needsField && !fieldId) {
      setError("Este preset exige a seleção de um campo.");
      return;
    }

    if (mode === "custom" && !customJs.trim()) {
      setError("Informe a função JavaScript da análise.");
      return;
    }

    setSaving(true);

    const payload = {
      name: name.trim(),
      mode,
      chart_type: chartType,
      preset_key: mode === "preset" ? presetKey : null,
      field_id: fieldId || null,
      scope_event_ids: selectedEventIds,
      custom_js: mode === "custom" ? customJs : null,
      time_range: timeRange,
    };

    const result = isEdit && initialAnalysis
      ? await updateDashboardAnalysis({ id: initialAnalysis.id, ...payload })
      : await createDashboardAnalysis(payload);

    setSaving(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    onSaved();
  };

  return (
    <Card className="border-mb-accent/30">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-semibold text-mb-text">{isEdit ? "Editar gráfico" : "Novo gráfico de análise"}</div>
        <button
          onClick={onCancel}
          className="cursor-pointer border-none bg-transparent text-xs text-mb-text-muted hover:text-mb-text"
        >
          fechar
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <Label size="sm">Nome</Label>
          <div className="mt-1">
            <TextInput value={name} onChange={setName} placeholder="Ex.: Tendência do Sono" />
          </div>
        </div>

        <div>
          <Label size="sm">Modo</Label>
          <div className="mt-1 flex gap-2">
            <Pill label="Preset" active={mode === "preset"} onClick={() => setMode("preset")} />
            <Pill label="Função JS" active={mode === "custom"} onClick={() => setMode("custom")} />
          </div>
        </div>

        <div>
          <Label size="sm">Tipo de gráfico</Label>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {chartTypes.map((type) => (
              <Pill key={type} label={type} active={chartType === type} onClick={() => setChartType(type)} />
            ))}
          </div>
        </div>

        <div>
          <Label size="sm">Escopo de eventos</Label>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {events.map((event) => (
              <Pill
                key={event.id}
                label={`${event.icon} ${event.name}`}
                active={selectedEventIds.includes(event.id)}
                onClick={() => toggleEvent(event.id)}
              />
            ))}
          </div>
          <div className="mt-1 text-[11px] text-mb-text-muted">Sem seleção = todos os eventos</div>
        </div>

        <div>
          <Label size="sm">Período</Label>
          <div className="mt-1 flex gap-2">
            {[
              { key: "7d", label: "7d" },
              { key: "30d", label: "30d" },
              { key: "3m", label: "3m" },
            ].map((period) => (
              <Pill
                key={period.key}
                label={period.label}
                active={timeRange === period.key}
                onClick={() => setTimeRange(period.key)}
              />
            ))}
          </div>
        </div>

        {mode === "preset" ? (
          <>
            <div>
              <Label size="sm">Preset</Label>
              <div className="mt-1">
                <select
                  value={presetKey}
                  onChange={(e) => setPresetKey(e.target.value)}
                  className="w-full rounded-lg border border-mb-border bg-mb-surface-hover px-3 py-2.5 font-mono text-sm text-mb-text"
                >
                  {ANALYSIS_PRESETS.map((preset) => (
                    <option key={preset.key} value={preset.key}>
                      {preset.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-1 text-[11px] text-mb-text-muted">{selectedPreset?.description}</div>
            </div>

            <div>
              <Label size="sm">Campo (opcional)</Label>
              <div className="mt-1">
                <select
                  value={fieldId}
                  onChange={(e) => setFieldId(e.target.value)}
                  className="w-full rounded-lg border border-mb-border bg-mb-surface-hover px-3 py-2.5 font-mono text-sm text-mb-text"
                >
                  <option value="">Selecionar campo...</option>
                  {availableFields.map((field) => (
                    <option key={field.id} value={field.id}>
                      {field.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </>
        ) : (
          <div>
            <Label size="sm">Função JavaScript</Label>
            <textarea
              value={customJs}
              onChange={(e) => setCustomJs(e.target.value)}
              className="mt-1 h-52 w-full rounded-lg border border-mb-border bg-mb-surface-hover px-3 py-2.5 font-mono text-xs text-mb-text outline-none focus:border-mb-accent/50"
            />
          </div>
        )}

        {error && <div className="rounded-lg border border-mb-red/30 bg-mb-red/10 px-3 py-2 text-xs text-mb-red">{error}</div>}

        <div className="flex gap-2">
          <Button onClick={handleSave} disabled={saving}>{saving ? "Salvando..." : isEdit ? "Salvar alterações" : "Salvar análise"}</Button>
          <Button variant="outline" onClick={onCancel}>Cancelar</Button>
        </div>
      </div>
    </Card>
  );
}
