"use client";

import { useState } from "react";
import { Card, Label, Tag, Pill, BackButton, TextInput, Button, EventIcon, Skeleton } from "@/components/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getEvents } from "@/lib/actions/events";
import { createLog } from "@/lib/actions/logs";
import { useLocalFirstData } from "@/hooks/use-local-first-data";
import type { EventWithFields, DbEventField } from "@/lib/types";

export default function NovoLogPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<EventWithFields | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [dateOption, setDateOption] = useState<"Agora" | "Ontem" | "Personalizado">("Agora");
  const [customDate, setCustomDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const { data: events, isLoading: loading } = useLocalFirstData<EventWithFields[]>({
    key: "eventos:for-log-select",
    fetcher: getEvents,
    fallbackData: [],
    ttlMs: 15 * 60 * 1000,
  });

  const handleSelect = (ev: EventWithFields) => {
    setSelected(ev);
    setFieldValues({});
    setDateOption("Agora");
    setCustomDate("");
    setError("");
    setSuccess(false);
  };

  const handleSave = async () => {
    if (!selected) return;

    const missing = selected.event_fields.filter(
      (f) => f.required && !fieldValues[f.id]?.trim()
    );
    if (missing.length > 0) {
      setError(`Preencha: ${missing.map((f) => f.label).join(", ")}`);
      return;
    }

    let loggedAt: string;
    if (dateOption === "Agora") {
      loggedAt = new Date().toISOString();
    } else if (dateOption === "Ontem") {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      loggedAt = yesterday.toISOString();
    } else {
      if (!customDate) {
        setError("Selecione uma data personalizada");
        return;
      }
      loggedAt = new Date(customDate).toISOString();
    }

    setSaving(true);
    setError("");

    const result = await createLog({
      event_id: selected.id,
      logged_at: loggedAt,
      values: Object.entries(fieldValues)
        .filter(([, v]) => v.trim())
        .map(([field_id, value]) => ({ field_id, value })),
    });

    setSaving(false);

    if (result.error) {
      setError(result.error);
    } else {
      setSuccess(true);
      setTimeout(() => {
        router.push("/eventos");
      }, 900);
    }
  };

  const renderFieldInput = (field: DbEventField) => {
    const value = fieldValues[field.id] ?? "";
    const onChange = (v: string) =>
      setFieldValues((prev) => ({ ...prev, [field.id]: v }));

    if (field.field_type === "Escala 1-5") {
      return (
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChange(String(n))}
              className={`flex-1 cursor-pointer rounded-lg py-2 text-center font-mono text-[13px] transition-colors ${
                value === String(n)
                  ? "bg-mb-accent text-mb-bg"
                  : "bg-mb-surface-hover text-mb-text-muted hover:text-mb-text"
              }`}
              style={{ border: "none" }}
            >
              {n}
            </button>
          ))}
        </div>
      );
    }

    if (field.field_type === "Sim/Não") {
      return (
        <div className="flex gap-2">
          {["Sim", "Não"].map((opt) => (
            <Pill
              key={opt}
              label={opt}
              active={value === opt}
              onClick={() => onChange(opt)}
            />
          ))}
        </div>
      );
    }

    return (
      <TextInput
        placeholder={`${field.label}...`}
        value={value}
        onChange={(v) => onChange(v)}
        type={
          field.field_type === "Número"
            ? "number"
            : field.field_type === "Hora"
              ? "time"
              : field.field_type === "Data"
                ? "date"
                : "text"
        }
      />
    );
  };

  if (selected) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <BackButton onClick={() => setSelected(null)} />
          <EventIcon icon={selected.icon} iconUrl={selected.icon_url} size="lg" />
          <span className="font-serif text-lg font-bold text-mb-text">
            {selected.name}
          </span>
        </div>

        {success && (
          <div className="rounded-lg border border-mb-green/30 bg-mb-green/10 px-4 py-3 text-sm text-mb-green">
            Log salvo com sucesso!
          </div>
        )}

        {selected.event_fields.map((field) => (
          <div key={field.id}>
            <div className="mb-1.5 flex items-center gap-1.5">
              <Label size="sm">{field.label}</Label>
              {field.required && <Tag variant="accent">obrigatorio</Tag>}
            </div>
            {renderFieldInput(field)}
          </div>
        ))}

        <div>
          <Label size="sm">Data / Hora</Label>
          <div className="mt-1.5 flex gap-2">
            {(["Agora", "Ontem", "Personalizado"] as const).map((opt) => (
              <Pill
                key={opt}
                label={opt}
                active={dateOption === opt}
                onClick={() => setDateOption(opt)}
              />
            ))}
          </div>
          {dateOption === "Personalizado" && (
            <div className="mt-2">
              <TextInput
                type="datetime-local"
                value={customDate}
                onChange={(v) => setCustomDate(v)}
              />
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-mb-red/30 bg-mb-red/10 px-4 py-2 text-sm text-mb-red">
            {error}
          </div>
        )}

        <Button className="mt-2 w-full" onClick={handleSave} disabled={saving}>
          {saving ? "Salvando..." : "Salvar log"}
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <BackButton onClick={() => router.push("/eventos")} />
          <div>
            <h1 className="font-serif text-xl font-bold text-mb-text">Novo Log</h1>
            <Label>Carregando eventos...</Label>
          </div>
        </div>

        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={`novo-log-skeleton-${i}`} className="flex items-center gap-3.5">
            <Skeleton className="h-10 w-10 rounded-lg" />
            <div className="flex-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-2 h-3 w-44" />
            </div>
            <Skeleton className="h-2 w-2 rounded-full" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <BackButton onClick={() => router.push("/eventos")} />
        <div>
          <h1 className="font-serif text-xl font-bold text-mb-text">
            Novo Log
          </h1>
          <Label>Selecione o evento para registrar</Label>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {events.length === 0 && (
          <div className="py-8 text-center text-sm text-mb-text-muted">
            Nenhum evento criado ainda.
          </div>
        )}

        {events.map((ev) => (
          <Card
            key={ev.id}
            onClick={() => handleSelect(ev)}
            className="flex items-center gap-3.5"
          >
            <EventIcon icon={ev.icon} iconUrl={ev.icon_url} size="lg" />
            <div className="flex-1">
              <div className="text-[15px] font-semibold text-mb-text">
                {ev.name}
              </div>
              <Label>
                {ev.event_fields.length} campos ·{" "}
                {ev.event_fields.filter((f) => f.required).length} obrigatorios
              </Label>
            </div>
            <div
              className="h-2 w-2 rounded-full"
              style={{ background: ev.color }}
            />
          </Card>
        ))}

        <Card
          dashed
          className="flex items-center gap-3.5 opacity-60"
        >
          <Link
            href="/eventos/novo"
            className="flex w-full items-center gap-3.5 no-underline"
          >
            <span className="text-[22px] text-mb-text-faint">+</span>
            <Label>Criar novo evento</Label>
          </Link>
        </Card>
      </div>
    </div>
  );
}
