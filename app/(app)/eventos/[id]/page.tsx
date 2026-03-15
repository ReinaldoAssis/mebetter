"use client";

import { useState, useEffect } from "react";
import { Card, Label, Tag, Pill, TextInput, Button, BackButton, EventIcon } from "@/components/ui";
import { useRouter, useParams } from "next/navigation";
import { getEvent, updateEvent, deleteEvent } from "@/lib/actions/events";
import { exportSingleEventCsv } from "@/lib/actions/export";
import { eventColorPalette } from "@/lib/utils";
import type { EventWithFields } from "@/lib/types";

const fieldTypes = [
  "Número",
  "Texto",
  "Seletor",
  "Escala 1-5",
  "Sim/Não",
  "Hora",
  "Data",
];

const iconOptions = ["📖", "🏋️", "🌙", "🧘", "🥗", "💊", "🎯", "💻", "🎵", "✏️", "🚶", "🚗"];

interface Field {
  id?: string;
  label: string;
  type: string;
  required: boolean;
}

export default function EditEventoPage() {
  const router = useRouter();
  const params = useParams();
  const eventId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [event, setEvent] = useState<EventWithFields | null>(null);
  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("📖");
  const [iconUrl, setIconUrl] = useState("");
  const [useUrlIcon, setUseUrlIcon] = useState(false);
  const [selectedColor, setSelectedColor] = useState<string>(eventColorPalette[0].hex);
  const [fields, setFields] = useState<Field[]>([]);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const downloadText = (content: string, fileName: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    getEvent(eventId).then((ev) => {
      if (!ev) {
        router.push("/eventos");
        return;
      }
      setEvent(ev);
      setName(ev.name);
      setSelectedIcon(ev.icon);
      setIconUrl(ev.icon_url ?? "");
      setUseUrlIcon(!!ev.icon_url);
      setSelectedColor(ev.color);
      setFields(
        ev.event_fields.map((f) => ({
          id: f.id,
          label: f.label,
          type: f.field_type,
          required: f.required,
        }))
      );
      setLoading(false);
    });
  }, [eventId, router]);

  const addField = () =>
    setFields([...fields, { label: "", type: "Texto", required: false }]);

  const removeField = (index: number) =>
    setFields(fields.filter((_, i) => i !== index));

  const updateFieldLabel = (index: number, label: string) => {
    const f = [...fields];
    f[index].label = label;
    setFields(f);
  };

  const toggleRequired = (index: number) => {
    const f = [...fields];
    f[index].required = !f[index].required;
    setFields(f);
  };

  const setFieldType = (index: number, type: string) => {
    const f = [...fields];
    f[index].type = type;
    setFields(f);
  };

  const handleSave = async () => {
    setError(null);
    if (!name.trim()) {
      setError("Nome do evento é obrigatório.");
      return;
    }

    const validFields = fields.filter((f) => f.label.trim());
    if (validFields.length === 0) {
      setError("Adicione pelo menos um campo com nome.");
      return;
    }

    setSaving(true);
    const result = await updateEvent({
      id: eventId,
      name: name.trim(),
      icon: selectedIcon,
      icon_url: useUrlIcon && iconUrl.trim() ? iconUrl.trim() : null,
      color: selectedColor,
      fields: validFields.map((f) => ({
        label: f.label.trim(),
        field_type: f.type,
        required: f.required,
      })),
    });

    if (result.error) {
      setError(result.error);
      setSaving(false);
    } else {
      router.push("/eventos");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Excluir este evento e todos os seus logs?")) return;
    await deleteEvent(eventId);
    router.push("/eventos");
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setExportMessage(null);

    const result = await exportSingleEventCsv(eventId);
    setExporting(false);

    if ("error" in result) {
      setExportMessage(`Erro ao exportar: ${result.error}`);
      return;
    }

    downloadText(result.content, result.fileName, "text/csv;charset=utf-8");
    setExportMessage("CSV exportado com sucesso.");
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <BackButton onClick={() => router.push("/eventos")} />
          <h1 className="font-serif text-xl font-bold text-mb-text">Carregando...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <BackButton onClick={() => router.push("/eventos")} />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-xl font-bold text-mb-text">
              Editar Evento
            </h1>
            {event && (
              <Tag variant="faint">v{event.version}</Tag>
            )}
          </div>
          <Label>Alterações incrementam a versão</Label>
        </div>
        <Button size="sm" variant="outline" onClick={handleExportCsv} disabled={exporting}>
          {exporting ? "Exportando..." : "Exportar CSV"}
        </Button>
      </div>

      {exportMessage && (
        <div className={`rounded-lg border px-3 py-2 text-xs ${
          exportMessage.startsWith("Erro")
            ? "border-mb-red/30 bg-mb-red/10 text-mb-red"
            : "border-mb-green/30 bg-mb-green/10 text-mb-green"
        }`}>
          {exportMessage}
        </div>
      )}

      {/* Event name & icon */}
      <Card>
        <Label size="sm">Nome do evento</Label>
        <div className="mt-2">
          <TextInput
            placeholder="ex: Leitura, Treino, Humor..."
            large
            value={name}
            onChange={setName}
          />
        </div>

        {/* Icon type toggle */}
        <div className="mt-3.5">
          <div className="flex items-center gap-2 mb-2">
            <Label size="sm">Ícone</Label>
            <div className="flex gap-1.5">
              <Pill label="Emoji" active={!useUrlIcon} onClick={() => setUseUrlIcon(false)} />
              <Pill label="URL" active={useUrlIcon} onClick={() => setUseUrlIcon(true)} />
            </div>
          </div>

          {useUrlIcon ? (
            <div className="flex items-center gap-3">
              <TextInput
                placeholder="https://exemplo.com/icone.png"
                value={iconUrl}
                onChange={setIconUrl}
              />
              {iconUrl && (
                <EventIcon icon="" iconUrl={iconUrl} size="lg" />
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {iconOptions.map((ic) => (
                <button
                  key={ic}
                  onClick={() => setSelectedIcon(ic)}
                  className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border text-lg transition-colors ${
                    selectedIcon === ic
                      ? "border-mb-accent bg-mb-accent/[0.13]"
                      : "border-mb-border bg-mb-surface-hover hover:border-mb-text-faint"
                  }`}
                >
                  {ic}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-3.5">
          <Label size="sm">Cor</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {eventColorPalette.map((c) => (
              <button
                key={c.hex}
                onClick={() => setSelectedColor(c.hex)}
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 transition-all ${
                  selectedColor === c.hex
                    ? "border-white scale-110"
                    : "border-transparent"
                }`}
                style={{ background: c.hex }}
              />
            ))}
          </div>
        </div>
      </Card>

      {/* Fields */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <Label size="sm">Propriedades ({fields.length})</Label>
          <button
            onClick={addField}
            className="cursor-pointer rounded-md border border-mb-border bg-transparent px-2.5 py-1 font-mono text-xs text-mb-text-muted transition-colors hover:border-mb-text-muted hover:text-mb-text"
          >
            + campo
          </button>
        </div>

        {fields.map((field, i) => (
          <Card key={i} className="mb-2">
            <div className="mb-2.5 flex gap-2">
              <input
                placeholder="Nome do campo..."
                value={field.label}
                onChange={(e) => updateFieldLabel(i, e.target.value)}
                className="flex-1 rounded-lg border border-mb-border bg-mb-surface-hover px-3 py-2 font-mono text-[13px] text-mb-text outline-none transition-colors focus:border-mb-accent/50"
              />
              <div className="flex items-center gap-1.5">
                <Label>obrig.</Label>
                <button
                  onClick={() => toggleRequired(i)}
                  className={`flex h-[18px] w-8 cursor-pointer items-center rounded-full px-0.5 transition-colors ${
                    field.required ? "bg-mb-accent" : "bg-mb-border"
                  }`}
                  style={{ border: "none" }}
                >
                  <div
                    className="h-3.5 w-3.5 rounded-full bg-white transition-transform"
                    style={{
                      transform: field.required
                        ? "translateX(14px)"
                        : "translateX(0)",
                    }}
                  />
                </button>
              </div>
              {fields.length > 1 && (
                <button
                  onClick={() => removeField(i)}
                  className="cursor-pointer border-none bg-transparent text-sm text-mb-text-faint hover:text-mb-red"
                >
                  ✕
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {fieldTypes.map((t) => (
                <Pill
                  key={t}
                  label={t}
                  active={field.type === t}
                  onClick={() => setFieldType(i, t)}
                />
              ))}
            </div>
          </Card>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-mb-red/30 bg-mb-red/10 px-3 py-2 text-xs text-mb-red">
          {error}
        </div>
      )}

      <Button
        className={`w-full ${saving ? "opacity-60" : ""}`}
        onClick={handleSave}
      >
        {saving ? "Salvando..." : "Salvar alterações"}
      </Button>

      <button
        onClick={handleDelete}
        className="w-full cursor-pointer rounded-[10px] border border-mb-red/30 bg-transparent py-3 font-serif text-sm text-mb-red transition-colors hover:bg-mb-red/10"
      >
        Excluir evento
      </button>
    </div>
  );
}
