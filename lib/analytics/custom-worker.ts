"use client";

import type { AnalyticsExecutionResult, AnalyticsRecord, DbDashboardAnalysis } from "@/lib/types";

interface WorkerResponse {
  ok: boolean;
  result?: AnalyticsExecutionResult;
  error?: string;
}

export async function runCustomAnalysisInWorker(
  analysis: DbDashboardAnalysis,
  records: AnalyticsRecord[]
): Promise<AnalyticsExecutionResult> {
  const code = analysis.custom_js?.trim();
  if (!code) throw new Error("Função JS vazia");

  if (typeof window === "undefined") {
    throw new Error("Execução custom disponível apenas no cliente");
  }

  const worker = new Worker("/workers/analytics-worker.js");

  return await new Promise<AnalyticsExecutionResult>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      worker.terminate();
      reject(new Error("Tempo limite excedido na função custom (500ms)"));
    }, 500);

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      window.clearTimeout(timeout);
      worker.terminate();
      if (!event.data.ok || !event.data.result) {
        reject(new Error(event.data.error ?? "Falha na execução da função custom"));
        return;
      }
      resolve(event.data.result);
    };

    worker.onerror = () => {
      window.clearTimeout(timeout);
      worker.terminate();
      reject(new Error("Erro interno no worker de análise"));
    };

    worker.postMessage({
      chartType: analysis.chart_type,
      title: analysis.name,
      code,
      records,
      params: analysis.custom_params ?? {},
    });
  });
}
