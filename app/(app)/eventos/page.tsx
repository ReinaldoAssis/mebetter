"use client";

import { Card, Label, Tag, Button, PageHeader, EventIcon, Skeleton } from "@/components/ui";
import { MiniBar } from "@/components/charts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getEventsWithStats, deleteEvent } from "@/lib/actions/events";
import { getRecentLogs } from "@/lib/actions/logs";
import { useLocalFirstData } from "@/hooks/use-local-first-data";
import { timeAgo, colorToVariant } from "@/lib/utils";
import type { EventWithStats, LogWithDetails } from "@/lib/types";

export default function EventosPage() {
  const router = useRouter();
  const {
    data: events,
    isLoading: eventsLoading,
    isSyncing: eventsSyncing,
    isFromCache: eventsFromCache,
    refresh: refreshEvents,
  } = useLocalFirstData<EventWithStats[]>({
    key: "eventos:list",
    fetcher: getEventsWithStats,
    fallbackData: [],
    ttlMs: 10 * 60 * 1000,
  });

  const {
    data: recentLogs,
    isLoading: logsLoading,
    isSyncing: logsSyncing,
    isFromCache: logsFromCache,
    refresh: refreshLogs,
  } = useLocalFirstData<LogWithDetails[]>({
    key: "eventos:recent-logs",
    fetcher: () => getRecentLogs(5),
    fallbackData: [],
    ttlMs: 3 * 60 * 1000,
  });

  const loading = (eventsLoading && events.length === 0) || (logsLoading && recentLogs.length === 0);

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir este evento e todos os seus logs?")) return;
    await deleteEvent(id);
    await Promise.all([refreshEvents(), refreshLogs()]);
  };

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <PageHeader
        title="Eventos"
        subtitle={
          loading
            ? "Carregando..."
            : `${recentLogs.length} logs recentes · ${events.length} evento${events.length !== 1 ? "s" : ""}${
                eventsSyncing || logsSyncing ? " · sincronizando" : ""
              }${eventsFromCache || logsFromCache ? " · cache local" : ""}`
        }
        action={
          <div className="flex gap-2">
            <Link href="/eventos/novo-log">
              <Button size="sm">+ Novo Log</Button>
            </Link>
            <Link href="/eventos/novo">
              <Button size="sm" variant="outline">+ Evento</Button>
            </Link>
          </div>
        }
      />

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <Label size="sm">Logs recentes</Label>
          <Link
            href="/eventos/historico"
            className="font-mono text-[10px] uppercase tracking-widest text-mb-accent no-underline hover:underline"
          >
            ver historico →
          </Link>
        </div>

        {loading ? (
          <div className="flex flex-col gap-2 py-1">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-lg border border-mb-border bg-mb-surface-hover px-3 py-2.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <div className="flex gap-1.5">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : recentLogs.length === 0 ? (
          <div className="py-3 text-sm text-mb-text-muted">Nenhum log registrado ainda.</div>
        ) : (
          <div className="flex flex-col gap-2">
            {recentLogs.map((log) => (
              <div key={log.id} className="mb-content-enter rounded-lg border border-mb-border bg-mb-surface-hover px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-mb-text">
                    <EventIcon icon={log.event.icon} iconUrl={log.event.icon_url} size="sm" />
                    {log.event.name}
                  </div>
                  <Label>{timeAgo(log.logged_at)}</Label>
                </div>
                {log.log_values.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {log.log_values.slice(0, 2).map((lv) => (
                      <Tag key={lv.id} variant={colorToVariant(log.event.color)}>
                        {lv.field?.label}: {lv.value}
                      </Tag>
                    ))}
                    {log.log_values.length > 2 && (
                      <Tag variant="faint">+{log.log_values.length - 2} valores</Tag>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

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

      {loading
        ? <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
            <Card key={`event-skeleton-${i}`}>
              <div className="flex items-start gap-3.5">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-40" />
                  <div className="mt-2 flex gap-2">
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-5 w-24 rounded-full" />
                  </div>
                </div>
              </div>
              <div className="mt-3 border-t border-mb-border pt-3">
                <Skeleton className="h-8 w-full rounded" />
              </div>
            </Card>
          ))}
          </div>
        : <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {events.map((ev) => (
        <Card key={ev.id} onClick={() => router.push(`/eventos/${ev.id}`)} className="mb-content-enter lg:min-h-[162px]">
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
      </div>}

      {!loading && events.length > 0 && (
        <Link href="/eventos/novo" className="no-underline">
          <Card dashed className="flex min-h-[84px] items-center justify-center opacity-70">
            <Label size="sm">+ Criar mais eventos</Label>
          </Card>
        </Link>
      )}
    </div>
  );
}
