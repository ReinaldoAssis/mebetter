"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { validateCustomJsCode } from "@/lib/analytics/safety";
import type { AnalyticsRecord, DbDashboardAnalysis } from "@/lib/types";

function periodToDays(period: string): number {
  if (period === "7d") return 7;
  if (period === "30d") return 30;
  if (period === "3m") return 90;
  return 30;
}

export async function getDashboardAnalyses(): Promise<DbDashboardAnalysis[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("dashboard_analyses")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    console.error("getDashboardAnalyses error:", error);
    return [];
  }

  return (data ?? []) as DbDashboardAnalysis[];
}

interface CreateDashboardAnalysisInput {
  name: string;
  mode: "preset" | "custom";
  chart_type: "line" | "bar" | "donut" | "scatter" | "area";
  preset_key?: string | null;
  field_id?: string | null;
  scope_event_ids?: string[];
  custom_js?: string | null;
  custom_params?: Record<string, unknown>;
  time_range?: string;
}

export async function createDashboardAnalysis(input: CreateDashboardAnalysisInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  if (input.mode === "custom") {
    const validation = validateCustomJsCode(input.custom_js ?? "");
    if (validation) return { error: validation };
  }

  const { count } = await supabase
    .from("dashboard_analyses")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  const sortOrder = count ?? 0;

  const { data, error } = await supabase
    .from("dashboard_analyses")
    .insert({
      user_id: user.id,
      name: input.name,
      mode: input.mode,
      chart_type: input.chart_type,
      preset_key: input.preset_key ?? null,
      field_id: input.field_id ?? null,
      scope_event_ids: input.scope_event_ids ?? [],
      custom_js: input.custom_js ?? null,
      custom_params: input.custom_params ?? {},
      time_range: input.time_range ?? "30d",
      sort_order: sortOrder,
      is_active: true,
    })
    .select("*")
    .single();

  if (error || !data) return { error: error?.message ?? "Failed to create analysis" };

  revalidatePath("/");
  return { data: data as DbDashboardAnalysis };
}

interface UpdateDashboardAnalysisInput {
  id: string;
  name?: string;
  mode?: "preset" | "custom";
  chart_type?: "line" | "bar" | "donut" | "scatter" | "area";
  preset_key?: string | null;
  field_id?: string | null;
  scope_event_ids?: string[];
  custom_js?: string | null;
  custom_params?: Record<string, unknown>;
  time_range?: string;
  is_active?: boolean;
}

export async function updateDashboardAnalysis(input: UpdateDashboardAnalysisInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: currentAnalysis } = await supabase
    .from("dashboard_analyses")
    .select("mode, custom_js")
    .eq("id", input.id)
    .eq("user_id", user.id)
    .single();

  const nextMode = input.mode ?? currentAnalysis?.mode ?? "preset";
  if (nextMode === "custom") {
    const jsToValidate =
      typeof input.custom_js !== "undefined"
        ? input.custom_js ?? ""
        : currentAnalysis?.custom_js ?? "";
    const validation = validateCustomJsCode(jsToValidate);
    if (validation) return { error: validation };
  }

  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (typeof input.name !== "undefined") updatePayload.name = input.name;
  if (typeof input.mode !== "undefined") updatePayload.mode = input.mode;
  if (typeof input.chart_type !== "undefined") updatePayload.chart_type = input.chart_type;
  if (typeof input.preset_key !== "undefined") updatePayload.preset_key = input.preset_key;
  if (typeof input.field_id !== "undefined") updatePayload.field_id = input.field_id;
  if (typeof input.scope_event_ids !== "undefined") updatePayload.scope_event_ids = input.scope_event_ids;
  if (typeof input.custom_js !== "undefined") updatePayload.custom_js = input.custom_js;
  if (typeof input.custom_params !== "undefined") updatePayload.custom_params = input.custom_params;
  if (typeof input.time_range !== "undefined") updatePayload.time_range = input.time_range;
  if (typeof input.is_active !== "undefined") updatePayload.is_active = input.is_active;

  const { error } = await supabase
    .from("dashboard_analyses")
    .update(updatePayload)
    .eq("id", input.id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/");
  return { data: true };
}

export async function deleteDashboardAnalysis(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("dashboard_analyses")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/");
  return { data: true };
}

export async function getAnalyticsRecordsForAnalysis(
  analysisId: string,
  periodOverride?: string
): Promise<AnalyticsRecord[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: analysis, error: analysisError } = await supabase
    .from("dashboard_analyses")
    .select("*")
    .eq("id", analysisId)
    .eq("user_id", user.id)
    .single();

  if (analysisError || !analysis) {
    console.error("getAnalyticsRecordsForAnalysis analysis error:", analysisError);
    return [];
  }

  const period = periodOverride ?? analysis.time_range;
  const since = new Date();
  since.setDate(since.getDate() - periodToDays(period));

  let query = supabase
    .from("logs")
    .select(
      `
      id,
      event_id,
      logged_at,
      event:events(id, name, color, icon),
      log_values(
        field_id,
        value,
        field:event_fields(id, label)
      )
    `
    )
    .eq("user_id", user.id)
    .gte("logged_at", since.toISOString())
    .order("logged_at", { ascending: true });

  if (Array.isArray(analysis.scope_event_ids) && analysis.scope_event_ids.length > 0) {
    query = query.in("event_id", analysis.scope_event_ids);
  }

  const { data: logs, error } = await query;

  if (error) {
    console.error("getAnalyticsRecordsForAnalysis logs error:", error);
    return [];
  }

  return (logs ?? []).map((log: Record<string, unknown>) => {
    const values = (log.log_values ?? []) as Array<{
      field_id: string;
      value: string;
      field?: { label?: string };
    }>;

    const field_values: Record<string, string> = {};
    const field_labels: Record<string, string> = {};

    for (const lv of values) {
      field_values[lv.field_id] = lv.value;
      field_labels[lv.field_id] = lv.field?.label ?? lv.field_id;
    }

    const event = (log.event ?? {}) as { id?: string; name?: string; color?: string; icon?: string };

    return {
      log_id: String(log.id),
      logged_at: String(log.logged_at),
      event_id: String(log.event_id),
      event_name: event.name ?? "Evento",
      event_color: event.color ?? "#c9a84c",
      event_icon: event.icon ?? "📋",
      field_values,
      field_labels,
    };
  });
}
