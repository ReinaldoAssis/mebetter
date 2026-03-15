"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BackButton, Card, Label, Tag, Button, EventIcon, Skeleton } from "@/components/ui";
import { getRecentLogs } from "@/lib/actions/logs";
import { useLocalFirstData } from "@/hooks/use-local-first-data";
import { colorToVariant, timeAgo } from "@/lib/utils";
import type { LogWithDetails } from "@/lib/types";

const PAGE_SIZE = 20;

export default function HistoricoLogsPage() {
  const router = useRouter();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const { data: logs, isLoading, isSyncing, isFromCache } = useLocalFirstData<LogWithDetails[]>({
    key: "eventos:historico-logs",
    fetcher: () => getRecentLogs(100),
    fallbackData: [],
    ttlMs: 2 * 60 * 1000,
  });

  const loading = isLoading && logs.length === 0;

  const visibleLogs = useMemo(() => logs.slice(0, visibleCount), [logs, visibleCount]);
  const hasMore = visibleCount < logs.length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <BackButton onClick={() => router.push("/eventos")} />
        <div>
          <h1 className="font-serif text-xl font-bold text-mb-text">Historico de Logs</h1>
          <Label>
            {loading
              ? "Carregando..."
              : `${logs.length} registro${logs.length !== 1 ? "s" : ""} recente${logs.length !== 1 ? "s" : ""}${
                  isSyncing ? " · sincronizando" : ""
                }${isFromCache ? " · cache local" : ""}`}
          </Label>
        </div>
      </div>

      {loading && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={`history-skeleton-${i}`}>
              <div className="flex items-start gap-3.5">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <div className="flex-1">
                  <div className="mb-2 flex items-center gap-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <div className="flex gap-1.5">
                    <Skeleton className="h-5 w-24 rounded-full" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && logs.length === 0 && (
        <Card className="text-center">
          <div className="py-6">
            <div className="text-3xl">🕒</div>
            <div className="mt-2 text-sm text-mb-text-muted">Nenhum log registrado ainda.</div>
            <Link href="/eventos/novo-log">
              <Button className="mt-3" size="sm">Criar primeiro log</Button>
            </Link>
          </div>
        </Card>
      )}

      {visibleLogs.map((log) => (
        <Card key={log.id} className="mb-content-enter">
          <div className="flex items-start gap-3.5">
            <EventIcon icon={log.event.icon} iconUrl={log.event.icon_url} size="lg" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="text-[15px] font-semibold text-mb-text">{log.event.name}</div>
                <Label>{timeAgo(log.logged_at)}</Label>
              </div>
              {log.log_values.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {log.log_values.map((lv) => (
                    <Tag key={lv.id} variant={colorToVariant(log.event.color)}>
                      {lv.field?.label}: {lv.value}
                    </Tag>
                  ))}
                </div>
              ) : (
                <div className="mt-2 text-xs text-mb-text-muted">Sem valores preenchidos.</div>
              )}
            </div>
          </div>
        </Card>
      ))}

      {!loading && hasMore && (
        <Button variant="outline" onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}>
          Ver mais 20
        </Button>
      )}
    </div>
  );
}
