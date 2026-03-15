/* ══════════════════════════════════════════════════════════
 * MeBetter · Database types (mirrors supabase/schema.sql)
 * ══════════════════════════════════════════════════════════ */

export interface DbEvent {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  icon_url: string | null;
  color: string;
  version: number;
  created_at: string;
}

export interface DbEventField {
  id: string;
  event_id: string;
  label: string;
  field_type: string; // Número | Texto | Seletor | Escala 1-5 | Sim/Não | Hora | Data
  required: boolean;
  sort_order: number;
  created_at: string;
}

export interface DbLog {
  id: string;
  user_id: string;
  event_id: string;
  logged_at: string;
  created_at: string;
}

export interface DbLogValue {
  id: string;
  log_id: string;
  field_id: string;
  value: string;
}

export interface DbForm {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  frequency: string; // Diário | Semanal | A cada 2 dias | Sem lembrete
  created_at: string;
}

export interface DbFormEvent {
  id: string;
  form_id: string;
  event_id: string;
  sort_order: number;
}

export interface DbFormResponse {
  id: string;
  form_id: string;
  user_id: string;
  answered_at: string;
}

export type AnalysisChartType = "line" | "bar" | "donut" | "scatter" | "area";
export type AnalysisMode = "preset" | "custom";

export interface DbDashboardAnalysis {
  id: string;
  user_id: string;
  name: string;
  mode: AnalysisMode;
  chart_type: AnalysisChartType;
  preset_key: string | null;
  field_id: string | null;
  scope_event_ids: string[];
  custom_js: string | null;
  custom_params: Record<string, unknown>;
  time_range: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AnalyticsRecord {
  log_id: string;
  logged_at: string;
  event_id: string;
  event_name: string;
  event_color: string;
  event_icon: string;
  field_values: Record<string, string>;
  field_labels: Record<string, string>;
}

export interface AnalyticsSeries {
  name: string;
  points: { x: string; y: number }[];
}

export interface AnalyticsExecutionResult {
  chartType: AnalysisChartType;
  title?: string;
  series: AnalyticsSeries[];
}

/* ── Joined / enriched types used in the UI ────────────── */

export interface EventWithFields extends DbEvent {
  event_fields: DbEventField[];
}

export interface EventWithStats extends DbEvent {
  event_fields: DbEventField[];
  log_count: number;
  last_log_at: string | null;
  recent_log_counts: number[]; // last 14 days
}

export interface LogWithDetails extends DbLog {
  event: EventWithFields;
  log_values: (DbLogValue & { field: DbEventField })[];
}

export interface FormWithEvents extends DbForm {
  form_events: (DbFormEvent & { event: EventWithFields })[];
  streak: number;
  last_answered_at: string | null;
}
