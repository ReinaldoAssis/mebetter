"use client";

import { useState } from "react";
import { Card, Label, Button } from "@/components/ui";
import { AnalysisBuilder } from "@/components/analytics/analysis-builder";
import { AnalysisCard } from "@/components/analytics/analysis-card";
import { getDashboardAnalyses } from "@/lib/actions/analytics";
import { useLocalFirstData } from "@/hooks/use-local-first-data";
import type { DbDashboardAnalysis } from "@/lib/types";

interface AnalyticsSectionProps {
  period: string;
}

export function AnalyticsSection({ period }: AnalyticsSectionProps) {
  const [expanded, setExpanded] = useState(true);
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingAnalysis, setEditingAnalysis] = useState<DbDashboardAnalysis | null>(null);

  const {
    data: analyses,
    isLoading,
    isSyncing,
    refresh,
  } = useLocalFirstData<DbDashboardAnalysis[]>({
    key: "dashboard:analyses",
    fetcher: getDashboardAnalyses,
    fallbackData: [],
    ttlMs: 3 * 60 * 1000,
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-serif text-lg font-bold text-mb-text">Análise</div>
          <Label>{isSyncing ? "sincronizando" : `${analyses.length} gráfico${analyses.length !== 1 ? "s" : ""}`}</Label>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setExpanded((p) => !p)}>
            {expanded ? "Ocultar" : "Mostrar"}
          </Button>
          <Button size="sm" onClick={() => setShowBuilder((p) => !p)}>
            + Gráfico
          </Button>
        </div>
      </div>

      {(showBuilder || editingAnalysis) && (
        <AnalysisBuilder
          initialAnalysis={editingAnalysis}
          onCancel={() => {
            setShowBuilder(false);
            setEditingAnalysis(null);
          }}
          onSaved={() => {
            setShowBuilder(false);
            setEditingAnalysis(null);
            void refresh();
          }}
        />
      )}

      {expanded && (
        <>
          {isLoading && analyses.length === 0 ? (
            <Card>
              <div className="py-4 text-sm text-mb-text-muted">Carregando análises...</div>
            </Card>
          ) : analyses.length === 0 ? (
            <Card>
              <div className="py-4 text-sm text-mb-text-muted">
                Nenhuma análise configurada ainda. Crie um gráfico por preset ou função JS.
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {analyses.map((analysis) => (
                <AnalysisCard
                  key={analysis.id}
                  analysis={analysis}
                  period={period}
                  onRefresh={() => void refresh()}
                  onEdit={(item) => {
                    setEditingAnalysis(item);
                    setShowBuilder(false);
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
