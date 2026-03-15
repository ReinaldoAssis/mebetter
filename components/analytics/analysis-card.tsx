"use client";

import { useEffect, useState } from "react";
import { Card, Label, Tag, Button, Skeleton } from "@/components/ui";
import { getAnalyticsRecordsForAnalysis, deleteDashboardAnalysis } from "@/lib/actions/analytics";
import { runPresetAnalysis } from "@/lib/analytics/engine";
import { runCustomAnalysisInWorker } from "@/lib/analytics/custom-worker";
import { useLocalFirstData } from "@/hooks/use-local-first-data";
import type { AnalyticsExecutionResult, DbDashboardAnalysis } from "@/lib/types";
import { AnalysisChart } from "@/components/analytics/analysis-chart";

interface AnalysisCardProps {
  analysis: DbDashboardAnalysis;
  period: string;
  onRefresh: () => void;
  onEdit: (analysis: DbDashboardAnalysis) => void;
}

export function AnalysisCard({ analysis, period, onRefresh, onEdit }: AnalysisCardProps) {
  const {
    data: records,
    isLoading,
    isSyncing,
    refresh,
  } = useLocalFirstData({
    key: `analytics:records:${analysis.id}:${period}`,
    fetcher: () => getAnalyticsRecordsForAnalysis(analysis.id, period),
    fallbackData: [],
    ttlMs: 2 * 60 * 1000,
  });

  const [result, setResult] = useState<AnalyticsExecutionResult | null>(null);
  const [execError, setExecError] = useState("");
  const [running, setRunning] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const run = async () => {
      setRunning(true);
      setExecError("");
      try {
        const next =
          analysis.mode === "custom"
            ? await runCustomAnalysisInWorker(analysis, records)
            : runPresetAnalysis(analysis, records);
        if (!isMounted) return;
        setResult(next);
      } catch (error) {
        if (!isMounted) return;
        setExecError(error instanceof Error ? error.message : "Falha ao executar análise");
        setResult(null);
      } finally {
        if (isMounted) setRunning(false);
      }
    };

    void run();

    return () => {
      isMounted = false;
    };
  }, [analysis, records]);

  const handleDelete = async () => {
    if (!confirm("Excluir esta análise do dashboard?")) return;
    await deleteDashboardAnalysis(analysis.id);
    onRefresh();
  };

  return (
    <Card className="mb-content-enter">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-mb-text">{analysis.name}</div>
          <Label>
            {analysis.mode === "custom" ? "Função JS" : "Preset"}
            {isSyncing ? " · sincronizando" : ""}
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <Tag variant="muted">{analysis.chart_type}</Tag>
          <button
            onClick={() => onEdit(analysis)}
            className="cursor-pointer rounded border-none bg-transparent px-1.5 py-1 text-xs text-mb-text-muted hover:bg-mb-surface-hover hover:text-mb-accent"
            title="Editar análise"
          >
            ✎
          </button>
          <button
            onClick={handleDelete}
            className="cursor-pointer rounded border-none bg-transparent px-1.5 py-1 text-xs text-mb-text-muted hover:bg-mb-surface-hover hover:text-mb-red"
            title="Excluir análise"
          >
            ✕
          </button>
        </div>
      </div>

      {isLoading && records.length === 0 ? (
        <div>
          <Skeleton className="h-20 w-full rounded" />
          <Skeleton className="mt-2 h-3 w-24" />
        </div>
      ) : running ? (
        <div className="py-5 text-center text-xs text-mb-text-muted">Executando análise...</div>
      ) : execError ? (
        <div className="rounded-lg border border-mb-red/30 bg-mb-red/10 px-3 py-2 text-xs text-mb-red">{execError}</div>
      ) : result ? (
        <div>
          <AnalysisChart result={result} />
          <div className="mt-2 text-[11px] text-mb-text-muted">{records.length} registros analisados</div>
        </div>
      ) : (
        <div className="py-5 text-center text-xs text-mb-text-muted">Sem resultado para este gráfico.</div>
      )}

      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="outline" onClick={() => refresh()}>
          Recalcular
        </Button>
      </div>
    </Card>
  );
}
