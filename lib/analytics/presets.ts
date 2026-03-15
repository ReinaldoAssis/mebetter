import type { DbDashboardAnalysis } from "@/lib/types";

export interface AnalysisPreset {
  key: string;
  name: string;
  description: string;
  defaultChart: DbDashboardAnalysis["chart_type"];
  needsField: boolean;
}

export const ANALYSIS_PRESETS: AnalysisPreset[] = [
  {
    key: "logs_per_day",
    name: "Frequencia por dia",
    description: "Conta quantos logs foram registrados por dia",
    defaultChart: "line",
    needsField: false,
  },
  {
    key: "field_numeric_trend",
    name: "Tendencia de campo numerico",
    description: "Acompanha a soma diaria de um campo numerico",
    defaultChart: "area",
    needsField: true,
  },
  {
    key: "yes_no_balance",
    name: "Distribuicao Sim/Nao",
    description: "Mostra proporcao de respostas Sim e Nao",
    defaultChart: "donut",
    needsField: true,
  },
  {
    key: "event_frequency",
    name: "Comparativo por evento",
    description: "Compara quantidade de registros entre eventos selecionados",
    defaultChart: "bar",
    needsField: false,
  },
];
