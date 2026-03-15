"use client";

import { useState, useEffect } from "react";
import { Card, Label, Tag, Pill, TextInput, Button, BackButton } from "@/components/ui";
import { useRouter, useParams } from "next/navigation";
import { getEvents } from "@/lib/actions/events";
import { getForm, updateForm, deleteForm } from "@/lib/actions/forms";
import type { EventWithFields, FormWithEvents } from "@/lib/types";

const presetFrequencies = ["Diário", "Semanal", "A cada 2 dias", "Sem lembrete", "Personalizado"] as const;
const presetValues = ["Diário", "Semanal", "A cada 2 dias", "Sem lembrete"];
const customUnits = ["dias", "semanas", "meses"] as const;

function parseCustomFrequency(freq: string): { interval: number; unit: string } | null {
  const match = freq.match(/^A cada (\d+) (dias|semanas|meses)$/);
  if (!match) return null;
  return { interval: Number(match[1]), unit: match[2] };
}

function buildCustomFrequency(interval: number, unit: string): string {
  return `A cada ${interval} ${unit}`;
}

export default function EditFormularioPage() {
  const router = useRouter();
  const params = useParams();
  const formId = params.id as string;

  const [form, setForm] = useState<FormWithEvents | null>(null);
  const [events, setEvents] = useState<EventWithFields[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("📋");
  const [frequency, setFrequency] = useState<string>("Diário");
  const [isCustomFreq, setIsCustomFreq] = useState(false);
  const [customInterval, setCustomInterval] = useState(3);
  const [customUnit, setCustomUnit] = useState<string>("dias");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getForm(formId), getEvents()]).then(([formData, eventData]) => {
      if (!formData) {
        router.push("/formularios");
        return;
      }
      setForm(formData);
      setEvents(eventData);
      setName(formData.name);
      setIcon(formData.icon);
      setFrequency(formData.frequency);
      // Detect if form uses custom frequency
      const parsed = parseCustomFrequency(formData.frequency);
      if (parsed && formData.frequency !== "A cada 2 dias") {
        setIsCustomFreq(true);
        setCustomInterval(parsed.interval);
        setCustomUnit(parsed.unit);
      } else if (!presetValues.includes(formData.frequency)) {
        setIsCustomFreq(true);
      }
      setSelectedIds(
        formData.form_events
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((fe) => fe.event_id)
      );
      setLoading(false);
    });
  }, [formId, router]);

  const toggle = (eventId: string) =>
    setSelectedIds((s) =>
      s.includes(eventId) ? s.filter((id) => id !== eventId) : [...s, eventId]
    );

  const handleSave = async () => {
    if (!name.trim()) {
      setError("Digite um nome para o formulário");
      return;
    }
    if (selectedIds.length === 0) {
      setError("Selecione pelo menos um evento");
      return;
    }

    setSaving(true);
    setError("");

    const result = await updateForm({
      id: formId,
      name: name.trim(),
      icon,
      frequency: isCustomFreq ? buildCustomFrequency(customInterval, customUnit) : frequency,
      event_ids: selectedIds,
    });

    setSaving(false);

    if (result.error) {
      setError(result.error);
    } else {
      router.push("/formularios");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Excluir este formulário?")) return;
    await deleteForm(formId);
    router.push("/formularios");
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <BackButton onClick={() => router.push("/formularios")} />
          <h1 className="font-serif text-xl font-bold text-mb-text">Carregando...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <BackButton onClick={() => router.push("/formularios")} />
        <div>
          <h1 className="font-serif text-xl font-bold text-mb-text">
            Editar Formulário
          </h1>
          <Label>Modifique nome, frequência e eventos</Label>
        </div>
      </div>

      {/* Form name + icon */}
      <Card>
        <Label size="sm">Nome do formulário</Label>
        <div className="mt-2 flex gap-2">
          <input
            type="text"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            className="w-12 rounded-lg border border-mb-border bg-mb-surface px-2 py-2 text-center text-xl"
            maxLength={2}
          />
          <div className="flex-1">
            <TextInput
              placeholder="ex: Check-in Diário..."
              large
              value={name}
              onChange={(v) => setName(v)}
            />
          </div>
        </div>
      </Card>

      {/* Frequency */}
      <Card>
        <Label size="sm">Frequência / lembrete</Label>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {presetFrequencies.map((opt) => (
            <Pill
              key={opt}
              label={opt}
              active={opt === "Personalizado" ? isCustomFreq : (!isCustomFreq && frequency === opt)}
              onClick={() => {
                if (opt === "Personalizado") {
                  setIsCustomFreq(true);
                } else {
                  setIsCustomFreq(false);
                  setFrequency(opt);
                }
              }}
            />
          ))}
        </div>
        {isCustomFreq && (
          <div className="mt-3 flex items-center gap-2">
            <Label size="sm">A cada</Label>
            <input
              type="number"
              min={1}
              max={365}
              value={customInterval}
              onChange={(e) => setCustomInterval(Math.max(1, Number(e.target.value)))}
              className="w-16 rounded-lg border border-mb-border bg-mb-surface-hover px-2 py-1.5 text-center font-mono text-sm text-mb-text outline-none focus:border-mb-accent/50"
            />
            <div className="flex gap-1.5">
              {customUnits.map((u) => (
                <Pill key={u} label={u} active={customUnit === u} onClick={() => setCustomUnit(u)} />
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Events selection */}
      <div>
        <div className="mb-2.5 flex justify-between">
          <Label size="sm">Eventos incluídos ({selectedIds.length})</Label>
        </div>

        {events.length === 0 ? (
          <div className="py-4 text-center text-sm text-mb-text-muted">
            Nenhum evento criado.{" "}
            <a href="/eventos/novo" className="text-mb-accent underline">
              Criar evento
            </a>
          </div>
        ) : (
          events.map((ev) => {
            const isSelected = selectedIds.includes(ev.id);
            return (
              <div
                key={ev.id}
                onClick={() => toggle(ev.id)}
                className={`mb-1.5 flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-all ${
                  isSelected
                    ? "border-mb-accent/[0.33] bg-mb-accent/[0.13]"
                    : "border-transparent bg-transparent hover:bg-mb-surface-hover"
                }`}
              >
                <div
                  className={`flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded border-2 text-[11px] transition-colors ${
                    isSelected
                      ? "border-mb-accent bg-mb-accent text-mb-bg"
                      : "border-mb-border bg-transparent"
                  }`}
                >
                  {isSelected ? "✓" : ""}
                </div>
                <span className="text-lg">{ev.icon}</span>
                <span
                  className={`text-sm ${
                    isSelected ? "text-mb-accent" : "text-mb-text-muted"
                  }`}
                >
                  {ev.name}
                </span>
                <div
                  className="ml-1 h-2 w-2 rounded-full"
                  style={{ background: ev.color }}
                />
                {isSelected && (
                  <Tag variant="accent" className="ml-auto">
                    #{selectedIds.indexOf(ev.id) + 1}
                  </Tag>
                )}
              </div>
            );
          })
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-mb-red/30 bg-mb-red/10 px-4 py-2 text-sm text-mb-red">
          {error}
        </div>
      )}

      <Button className="w-full" onClick={handleSave} disabled={saving}>
        {saving ? "Salvando..." : "Salvar alterações"}
      </Button>

      <button
        onClick={handleDelete}
        className="w-full cursor-pointer rounded-[10px] border border-mb-red/30 bg-transparent py-3 font-serif text-sm text-mb-red transition-colors hover:bg-mb-red/10"
      >
        Excluir formulário
      </button>
    </div>
  );
}
