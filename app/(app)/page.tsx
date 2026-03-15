"use client";

import { useState, useEffect } from "react";
import { Card, Label, Tag, Pill, Button, TextInput, BackButton, EventIcon } from "@/components/ui";
import { Sparkline } from "@/components/charts";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { getStreak, getTotalLogCount, getDailyLogCounts, getRecentLogs, deleteLog, updateLog } from "@/lib/actions/logs";
import { getUnansweredFormsToday } from "@/lib/actions/forms";
import { getEventsWithStats } from "@/lib/actions/events";
import { timeAgo, colorToVariant } from "@/lib/utils";
import type { LogWithDetails, EventWithStats, DbEventField } from "@/lib/types";

/* ── Inline log editor ──────────────────────────────── */

function LogEditor({
  log,
  onClose,
  onSaved,
}: {
  log: LogWithDetails;
  onClose: () => void;
  onSaved: () => void;
}) {
  // Build field values from existing log values
  const fields: DbEventField[] = (log.event as unknown as { event_fields?: DbEventField[] }).event_fields ?? [];
  const initialValues: Record<string, string> = {};
  for (const lv of log.log_values) {
    initialValues[lv.field_id] = lv.value;
  }

  const [fieldValues, setFieldValues] = useState<Record<string, string>>(initialValues);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    setSaving(true);
    setError("");

    const result = await updateLog({
      log_id: log.id,
      values: fields.map((f) => ({
        field_id: f.id,
        value: fieldValues[f.id] ?? "",
      })),
    });

    setSaving(false);
    if (result.error) {
      setError(result.error);
    } else {
      onSaved();
    }
  };

  return (
    <Card className="border-mb-accent/30">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <EventIcon icon={log.event.icon} iconUrl={log.event.icon_url} size="sm" />
          <span className="text-sm font-semibold text-mb-text">{log.event.name}</span>
        </div>
        <button onClick={onClose} className="cursor-pointer border-none bg-transparent text-sm text-mb-text-faint hover:text-mb-text">✕</button>
      </div>
      <div className="flex flex-col gap-2">
        {fields.map((field) => (
          <div key={field.id}>
            <Label size="sm">{field.label}</Label>
            {field.field_type === "Escala 1-5" ? (
              <div className="mt-1 flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setFieldValues((p) => ({ ...p, [field.id]: String(n) }))}
                    className={`flex-1 cursor-pointer rounded-lg py-1.5 text-center font-mono text-[12px] transition-colors ${
                      fieldValues[field.id] === String(n)
                        ? "bg-mb-accent text-mb-bg"
                        : "bg-mb-surface-hover text-mb-text-muted hover:text-mb-text"
                    }`}
                    style={{ border: "none" }}
                  >{n}</button>
                ))}
              </div>
            ) : field.field_type === "Sim/Não" ? (
              <div className="mt-1 flex gap-2">
                {["Sim", "Não"].map((opt) => (
                  <Pill key={opt} label={opt} active={fieldValues[field.id] === opt} onClick={() => setFieldValues((p) => ({ ...p, [field.id]: opt }))} />
                ))}
              </div>
            ) : (
              <TextInput
                placeholder={`${field.label}...`}
                value={fieldValues[field.id] ?? ""}
                onChange={(v) => setFieldValues((p) => ({ ...p, [field.id]: v }))}
                type={field.field_type === "Número" ? "number" : field.field_type === "Hora" ? "time" : field.field_type === "Data" ? "date" : "text"}
              />
            )}
          </div>
        ))}
      </div>
      {error && <div className="mt-2 text-xs text-mb-red">{error}</div>}
      <div className="mt-3 flex gap-2">
        <Button size="sm" onClick={handleSave} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        <Button size="sm" variant="outline" onClick={onClose}>Cancelar</Button>
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const [period, setPeriod] = useState("7d");
  const [userName, setUserName] = useState("");
  const [loading, setLoading] = useState(true);

  // Data
  const [streak, setStreak] = useState<{ current: number; days: number[] }>({ current: 0, days: [] });
  const [totalLogs, setTotalLogs] = useState(0);
  const [sparkline, setSparkline] = useState<number[]>([]);
  const [recentLogs, setRecentLogs] = useState<LogWithDetails[]>([]);
  const [unansweredForms, setUnansweredForms] = useState<{ id: string; name: string; icon: string }[]>([]);
  const [topEvents, setTopEvents] = useState<EventWithStats[]>([]);

  // Edit state
  const [editingLogId, setEditingLogId] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      const name = user?.user_metadata?.full_name ?? "";
      setUserName(name ? name.split(" ")[0] : "");
    });
  }, []);

  const loadData = () => {
    Promise.all([
      getStreak(),
      getTotalLogCount(),
      getDailyLogCounts(14),
      getRecentLogs(5),
      getUnansweredFormsToday(),
      getEventsWithStats(),
    ]).then(([streakData, total, daily, logs, forms, events]) => {
      setStreak(streakData);
      setTotalLogs(total);
      setSparkline(daily);
      setRecentLogs(logs);
      setUnansweredForms(forms);
      setTopEvents(events.sort((a, b) => b.log_count - a.log_count).slice(0, 3));
      setLoading(false);
    });
  };

  useEffect(() => {
    loadData();
  }, [period]);

  const handleDeleteLog = async (logId: string) => {
    await deleteLog(logId);
    setRecentLogs((prev) => prev.filter((l) => l.id !== logId));
    setTotalLogs((prev) => prev - 1);
  };

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Bom dia";
    if (h < 18) return "Boa tarde";
    return "Boa noite";
  };

  const formattedDate = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-[22px] font-bold tracking-tight text-mb-text">
            {getGreeting()}{userName ? `, ${userName}` : ""}
          </h1>
          <Label>{formattedDate}</Label>
        </div>
        <div className="flex gap-1.5">
          {["7d", "30d", "3m"].map((p) => (
            <Pill
              key={p}
              label={p}
              active={period === p}
              onClick={() => setPeriod(p)}
            />
          ))}
        </div>
      </div>

      {/* Quick-log banner */}
      {unansweredForms.length > 0 && (
        <Link
          href="/formularios"
          className="flex items-center gap-3 rounded-xl border border-mb-accent/[0.33] bg-mb-accent/[0.13] px-4 py-3 no-underline transition-colors hover:bg-mb-accent/[0.2]"
        >
          <div className="h-2 w-2 flex-shrink-0 rounded-full bg-mb-accent" />
          <span className="flex-1 font-serif text-[13px] text-mb-accent">
            {unansweredForms.length === 1
              ? `${unansweredForms[0].icon} ${unansweredForms[0].name} ainda não respondido hoje`
              : `${unansweredForms.length} formulários ainda não respondidos hoje`}
          </span>
          <Button size="sm">Responder →</Button>
        </Link>
      )}

      {loading ? (
        <div className="py-8 text-center text-sm text-mb-text-muted">
          Carregando dashboard...
        </div>
      ) : (
        <>
          {/* Dashboard grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Streak */}
            <Card>
              <Label>Streak ativo</Label>
              <div className="mt-2 flex items-end gap-2">
                <span className="font-serif text-[40px] leading-none text-mb-accent">
                  {streak.current}
                </span>
                <span className="mb-1.5 text-[13px] text-mb-text-muted">dias</span>
              </div>
              <div className="mt-2.5 flex gap-1">
                {streak.days.map((v, i) => (
                  <div
                    key={i}
                    className={`h-3.5 w-3.5 rounded-[3px] ${
                      v ? "bg-mb-accent" : "bg-mb-border"
                    }`}
                  />
                ))}
              </div>
            </Card>

            {/* Total logs */}
            <Card>
              <Label>Total de logs</Label>
              <div className="mt-2 flex items-end justify-between">
                <span className="font-serif text-[40px] leading-none text-mb-text">
                  {totalLogs}
                </span>
                {sparkline.length > 0 && <Sparkline data={sparkline} />}
              </div>
            </Card>

            {/* Dynamic event widgets */}
            {topEvents.map((ev) => (
              <Card key={ev.id}>
                <div className="flex items-start justify-between">
                  <div>
                    <Label><EventIcon icon={ev.icon} iconUrl={ev.icon_url} size="sm" className="inline mr-1" />{ev.name}</Label>
                    <div className="mt-1.5 font-serif text-[28px] leading-none text-mb-text">
                      {ev.log_count}
                    </div>
                    <div className="mt-1 text-xs text-mb-text-muted">
                      logs registrados
                    </div>
                  </div>
                  <Tag variant={colorToVariant(ev.color)}>
                    {ev.event_fields.length} campos
                  </Tag>
                </div>
                <div className="mt-3">
                  <Sparkline
                    data={ev.recent_log_counts}
                    w={160}
                    h={40}
                    color={ev.color}
                  />
                </div>
                <div className="mt-2">
                  <Label>último: {timeAgo(ev.last_log_at)}</Label>
                </div>
              </Card>
            ))}

            {/* Add widget slot */}
            <Link href="/eventos/novo" className="no-underline">
              <Card
                dashed
                className="flex min-h-[100px] flex-col items-center justify-center opacity-60"
              >
                <div className="text-2xl text-mb-text-faint">+</div>
                <Label>Criar evento</Label>
              </Card>
            </Link>
          </div>

          {/* Recent logs */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <Label size="sm">Logs recentes</Label>
              <Link
                href="/eventos"
                className="font-mono text-[10px] uppercase tracking-widest text-mb-accent no-underline hover:underline"
              >
                ver todos →
              </Link>
            </div>
            {recentLogs.length === 0 ? (
              <div className="py-4 text-center text-sm text-mb-text-muted">
                Nenhum log registrado ainda.
              </div>
            ) : (
              recentLogs.map((log) =>
                editingLogId === log.id ? (
                  <LogEditor
                    key={log.id}
                    log={log}
                    onClose={() => setEditingLogId(null)}
                    onSaved={() => {
                      setEditingLogId(null);
                      loadData();
                    }}
                  />
                ) : (
                  <div
                    key={log.id}
                    className="group flex items-center gap-3 border-b border-mb-border py-2.5"
                  >
                    <div
                      className="h-2 w-2 flex-shrink-0 rounded-full"
                      style={{ background: log.event.color }}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-mb-text">
                        <EventIcon icon={log.event.icon} iconUrl={log.event.icon_url} size="sm" />
                        {log.event.name}
                      </div>
                      {log.log_values.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {log.log_values.map((lv) => (
                            <Tag key={lv.id} variant={colorToVariant(log.event.color)}>
                              {lv.field?.label}: {lv.value}
                            </Tag>
                          ))}
                        </div>
                      )}
                    </div>
                    <Label>{timeAgo(log.logged_at)}</Label>
                    {/* Edit / Delete actions */}
                    <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        onClick={() => setEditingLogId(log.id)}
                        className="cursor-pointer rounded border-none bg-transparent px-1.5 py-1 text-xs text-mb-text-muted hover:bg-mb-surface-hover hover:text-mb-accent"
                        title="Editar"
                      >✎</button>
                      <button
                        onClick={() => handleDeleteLog(log.id)}
                        className="cursor-pointer rounded border-none bg-transparent px-1.5 py-1 text-xs text-mb-text-muted hover:bg-mb-surface-hover hover:text-mb-red"
                        title="Excluir"
                      >✕</button>
                    </div>
                  </div>
                )
              )
            )}
          </div>
        </>
      )}
    </div>
  );
}
