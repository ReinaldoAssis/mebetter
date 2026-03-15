"use client";

import { useState, useEffect } from "react";
import { Card, Label, Tag, Button, PageHeader, EventIcon } from "@/components/ui";
import { MiniBar } from "@/components/charts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getEventsWithStats, deleteEvent } from "@/lib/actions/events";
import { timeAgo, colorToVariant } from "@/lib/utils";
import type { EventWithStats } from "@/lib/types";

export default function EventosPage() {
  const router = useRouter();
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
        <Card key={ev.id} onClick={() => router.push(`/eventos/${ev.id}`)}>
          <div className="flex items-start gap-3.5">
            <EventIcon icon={ev.icon} iconUrl={ev.icon_url} size="lg" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="text-[15px] font-semibold text-mb-text">
                  {ev.name}
                </div>
                {ev.version > 1 && (
                  <span className="font-mono text-[10px] text-mb-text-faint">v{ev.version}</span>
                )}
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
            <div className="flex gap-1.5">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  router.push(`/eventos/${ev.id}`);
                }}
                className="cursor-pointer border-none bg-transparent text-sm text-mb-text-faint hover:text-mb-accent"
              >
                ✎
              </button>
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
