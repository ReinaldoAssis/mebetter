"use client";

import { useState, useEffect } from "react";
import { Card, Label, Tag, Button, PageHeader } from "@/components/ui";
import { MiniBar } from "@/components/charts";
import Link from "next/link";
import { getEventsWithStats, deleteEvent } from "@/lib/actions/events";
import { timeAgo, colorToVariant } from "@/lib/utils";
import type { EventWithStats } from "@/lib/types";

export default function EventosPage() {
  const [events, setEvents] = useState<EventWithStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getEventsWithStats().then((data) => {
      setEvents(data);
      setLoading(false);
    });
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir este evento e todos os seus logs?")) return;
    await deleteEvent(id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Meus Eventos"
        subtitle={
          loading
            ? "Carregando..."
            : `${events.length} evento${events.length !== 1 ? "s" : ""} criado${events.length !== 1 ? "s" : ""}`
        }
        action={
          <Link href="/eventos/novo">
            <Button size="sm">+ Novo</Button>
          </Link>
        }
      />

      {!loading && events.length === 0 && (
        <Card className="text-center">
          <div className="py-6">
            <div className="text-3xl">📋</div>
            <div className="mt-2 text-sm text-mb-text-muted">
              Nenhum evento criado ainda
            </div>
            <Link href="/eventos/novo">
              <Button className="mt-3" size="sm">
                Criar primeiro evento
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {events.map((ev) => (
        <Card key={ev.id} onClick={() => {}}>
          <div className="flex items-start gap-3.5">
            <div
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[10px] border text-lg"
              style={{
                background: `color-mix(in srgb, ${ev.color} 13%, transparent)`,
                borderColor: `color-mix(in srgb, ${ev.color} 27%, transparent)`,
              }}
            >
              {ev.icon}
            </div>
            <div className="flex-1">
              <div className="text-[15px] font-semibold text-mb-text">
                {ev.name}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2">
                <Tag variant={colorToVariant(ev.color)}>
                  {ev.event_fields.length} campos
                </Tag>
                <Tag variant="muted">{ev.log_count} logs</Tag>
                <Tag variant="faint">
                  último: {timeAgo(ev.last_log_at)}
                </Tag>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(ev.id);
              }}
              className="cursor-pointer border-none bg-transparent text-base text-mb-text-faint hover:text-mb-red"
            >
              ✕
            </button>
          </div>
          {ev.recent_log_counts.some((c) => c > 0) && (
            <div className="mt-3 border-t border-mb-border pt-3">
              <MiniBar
                data={ev.recent_log_counts}
                color={ev.color}
                height={32}
              />
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
