"use client";

import { useState } from "react";
import { Card, Label, Tag, Button, PageHeader, TextInput, BackButton, Pill, Skeleton } from "@/components/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getForms, recordFormResponse, deleteForm } from "@/lib/actions/forms";
import { createLog } from "@/lib/actions/logs";
import { useLocalFirstData } from "@/hooks/use-local-first-data";
import { timeAgo, colorToVariant } from "@/lib/utils";
import type { FormWithEvents, DbEventField } from "@/lib/types";

function FormAnswer({
  form,
  onBack,
  onComplete,
}: {
  form: FormWithEvents;
  onBack: () => void;
  onComplete: () => void;
}) {
  const events = form.form_events.map((fe) => fe.event);
  const [step, setStep] = useState(0);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const currentEvent = events[step];
  if (!currentEvent) return null;

  const handleFieldChange = (fieldId: string, value: string) => {
    setFieldValues((prev) => ({ ...prev, [fieldId]: value }));
  };

  const renderFieldInput = (field: DbEventField) => {
    const value = fieldValues[field.id] ?? "";

    if (field.field_type === "Escala 1-5") {
      return (
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleFieldChange(field.id, String(n))}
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
              onClick={() => handleFieldChange(field.id, opt)}
            />
          ))}
        </div>
      );
    }

    return (
      <TextInput
        placeholder={`${field.label}...`}
        value={value}
        onChange={(v) => handleFieldChange(field.id, v)}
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

  const handleNext = async () => {
    // Validate required fields for current event
    const missing = currentEvent.event_fields.filter(
      (f) => f.required && !fieldValues[f.id]?.trim()
    );
    if (missing.length > 0) {
      setError(`Preencha: ${missing.map((f) => f.label).join(", ")}`);
      return;
    }

    setSaving(true);
    setError("");

    // Save log for current event
    const result = await createLog({
      event_id: currentEvent.id,
      logged_at: new Date().toISOString(),
      values: currentEvent.event_fields
        .filter((f) => fieldValues[f.id]?.trim())
        .map((f) => ({ field_id: f.id, value: fieldValues[f.id] })),
    });

    if (result.error) {
      setError(result.error);
      setSaving(false);
      return;
    }

    // Move to next event or finish
    if (step < events.length - 1) {
      setStep(step + 1);
      setFieldValues({});
      setSaving(false);
    } else {
      // Record form response
      await recordFormResponse(form.id);
      setSaving(false);
      onComplete();
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-2.5">
        <BackButton onClick={onBack} />
        <div>
          <h2 className="font-serif text-lg font-bold text-mb-text">
            {form.icon} {form.name}
          </h2>
          <Label>{events.length} eventos</Label>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 rounded-sm bg-mb-border">
        <div
          className="h-1 rounded-sm bg-mb-accent transition-all"
          style={{ width: `${((step + 1) / events.length) * 100}%` }}
        />
      </div>
      <Label>
        {step + 1} de {events.length} eventos
      </Label>

      {events.map((ev, i) => (
        <Card key={ev.id} className={i !== step ? "opacity-40" : ""}>
          <div className="mb-2.5 flex justify-between">
            <span className="text-sm font-semibold text-mb-text">
              {ev.icon} {ev.name}
            </span>
            {i < step ? (
              <Tag variant="green">Concluído</Tag>
            ) : i === step ? (
              <Tag variant="accent">Em andamento</Tag>
            ) : (
              <Tag variant="faint">Aguardando</Tag>
            )}
          </div>
          {i === step && (
            <div className="flex flex-col gap-2">
              {currentEvent.event_fields.map((field) => (
                <div key={field.id}>
                  <div className="mb-1 flex items-center gap-1.5">
                    <Label size="sm">{field.label}</Label>
                    {field.required && <Tag variant="accent">obrigatório</Tag>}
                  </div>
                  {renderFieldInput(field)}
                </div>
              ))}
            </div>
          )}
        </Card>
      ))}

      {error && (
        <div className="rounded-lg border border-mb-red/30 bg-mb-red/10 px-4 py-2 text-sm text-mb-red">
          {error}
        </div>
      )}

      <Button className="w-full" onClick={handleNext} disabled={saving}>
        {saving
          ? "Salvando..."
          : step < events.length - 1
          ? "Próximo →"
          : "Finalizar ✓"}
      </Button>
    </div>
  );
}

export default function FormulariosPage() {
  const router = useRouter();
  const [answering, setAnswering] = useState<string | null>(null);

  const {
    data: forms,
    isLoading,
    isSyncing,
    isFromCache,
    refresh,
  } = useLocalFirstData<FormWithEvents[]>({
    key: "formularios:list",
    fetcher: getForms,
    fallbackData: [],
    ttlMs: 10 * 60 * 1000,
  });

  const handleDelete = async (formId: string) => {
    await deleteForm(formId);
    await refresh();
  };

  const answeringForm = forms.find((f) => f.id === answering);

  if (answeringForm) {
    return (
      <FormAnswer
        form={answeringForm}
        onBack={() => setAnswering(null)}
        onComplete={() => {
          setAnswering(null);
          void refresh();
        }}
      />
    );
  }

  if (isLoading && forms.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Formulários" subtitle="Carregando..." />
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={`form-skeleton-${i}`}>
            <div className="flex items-start gap-3">
              <Skeleton className="h-9 w-9 rounded-lg" />
              <div className="flex-1">
                <Skeleton className="h-4 w-36" />
                <div className="mt-2 flex gap-1.5">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-5 w-24 rounded-full" />
                </div>
                <div className="mt-2 flex gap-2">
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
              </div>
            </div>
            <div className="mt-3.5 flex gap-2">
              <Skeleton className="h-10 flex-1 rounded-lg" />
              <Skeleton className="h-10 w-10 rounded-lg" />
              <Skeleton className="h-10 w-10 rounded-lg" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Formulários"
        subtitle={`Responda múltiplos eventos de uma vez${
          isSyncing ? " · sincronizando" : ""
        }${isFromCache ? " · cache local" : ""}`}
        action={
          <Link href="/formularios/novo">
            <Button size="sm">+ Novo</Button>
          </Link>
        }
      />

      {forms.length === 0 && (
        <div className="py-8 text-center text-sm text-mb-text-muted">
          Nenhum formulário criado ainda.
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {forms.map((form) => (
        <Card key={form.id} className="mb-content-enter">
          <div className="flex items-start gap-3">
            <span className="text-2xl">{form.icon}</span>
            <div className="flex-1">
              <div className="text-[15px] font-semibold text-mb-text">
                {form.name}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {form.form_events.map((fe) => (
                  <Tag key={fe.id} variant={colorToVariant(fe.event.color)}>
                    {fe.event.icon} {fe.event.name}
                  </Tag>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {form.streak > 0 && (
                  <Tag variant="accent">🔥 {form.streak} dias</Tag>
                )}
                <Tag variant="muted">{form.frequency}</Tag>
                <Tag variant="faint">
                  último: {timeAgo(form.last_answered_at)}
                </Tag>
              </div>
            </div>
          </div>
          <div className="mt-3.5 flex gap-2">
            <button
              onClick={() => setAnswering(form.id)}
              className="flex-1 cursor-pointer rounded-lg border border-mb-accent bg-transparent py-2.5 font-serif text-[13px] text-mb-accent transition-colors hover:bg-mb-accent/[0.1]"
            >
              Responder agora →
            </button>
            <button
              onClick={() => router.push(`/formularios/${form.id}`)}
              className="cursor-pointer rounded-lg border border-mb-border bg-transparent px-3 py-2.5 font-serif text-[13px] text-mb-text-faint transition-colors hover:border-mb-text-muted hover:text-mb-text"
            >
              ✎
            </button>
            <button
              onClick={() => handleDelete(form.id)}
              className="cursor-pointer rounded-lg border border-mb-red/30 bg-transparent px-3 py-2.5 font-serif text-[13px] text-mb-red transition-colors hover:bg-mb-red/[0.1]"
            >
              ✕
            </button>
          </div>
        </Card>
      ))}
      </div>
    </div>
  );
}
