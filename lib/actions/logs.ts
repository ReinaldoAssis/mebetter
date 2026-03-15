"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { LogWithDetails } from "@/lib/types";

/* ── Create a log entry ──────────────────────────────── */

interface CreateLogInput {
  event_id: string;
  logged_at: string; // ISO string
  values: { field_id: string; value: string }[];
}

export async function createLog(input: CreateLogInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Insert log
  const { data: log, error: logErr } = await supabase
    .from("logs")
    .insert({
      user_id: user.id,
      event_id: input.event_id,
      logged_at: input.logged_at,
    })
    .select()
    .single();

  if (logErr || !log) return { error: logErr?.message ?? "Failed to create log" };

  // Insert values
  if (input.values.length > 0) {
    const rows = input.values
      .filter((v) => v.value.trim() !== "")
      .map((v) => ({
        log_id: log.id,
        field_id: v.field_id,
        value: v.value,
      }));

    if (rows.length > 0) {
      const { error: valErr } = await supabase.from("log_values").insert(rows);
      if (valErr) return { error: valErr.message };
    }
  }

  revalidatePath("/");
  revalidatePath("/log");
  revalidatePath("/eventos");
  return { data: log };
}

/* ── Get recent logs ─────────────────────────────────── */

export async function getRecentLogs(limit = 10): Promise<LogWithDetails[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: logs, error } = await supabase
    .from("logs")
    .select(
      `
      *,
      event:events(*),
      log_values(
        *,
        field:event_fields(*)
      )
    `
    )
    .eq("user_id", user.id)
    .order("logged_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("getRecentLogs error:", error);
    return [];
  }

  return (logs ?? []) as LogWithDetails[];
}

/* ── Get log count for period ────────────────────────── */

export async function getLogCountForPeriod(
  periodDays: number
): Promise<number> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return 0;

  const since = new Date();
  since.setDate(since.getDate() - periodDays);

  const { count } = await supabase
    .from("logs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("logged_at", since.toISOString());

  return count ?? 0;
}

/* ── Get total log count ─────────────────────────────── */

export async function getTotalLogCount(): Promise<number> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return 0;

  const { count } = await supabase
    .from("logs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  return count ?? 0;
}

/* ── Get daily log counts (for sparkline) ────────────── */

export async function getDailyLogCounts(
  days: number
): Promise<number[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Array(days).fill(0);

  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data } = await supabase
    .from("logs")
    .select("logged_at")
    .eq("user_id", user.id)
    .gte("logged_at", since.toISOString())
    .order("logged_at", { ascending: true });

  const counts = new Array(days).fill(0);
  for (const log of data ?? []) {
    const d = new Date(log.logged_at);
    const idx = Math.floor(
      (d.getTime() - since.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (idx >= 0 && idx < days) counts[idx]++;
  }

  return counts;
}

/* ── Calculate streak (consecutive days with at least 1 log) */

export async function getStreak(): Promise<{
  current: number;
  days: number[];
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { current: 0, days: [] };

  // Last 14 days
  const since = new Date();
  since.setDate(since.getDate() - 13); // 14 days including today
  since.setHours(0, 0, 0, 0);

  const { data } = await supabase
    .from("logs")
    .select("logged_at")
    .eq("user_id", user.id)
    .gte("logged_at", since.toISOString())
    .order("logged_at", { ascending: true });

  // Build array of 14 booleans
  const dayFlags = new Array(14).fill(0);
  for (const log of data ?? []) {
    const d = new Date(log.logged_at);
    const idx = Math.floor(
      (d.getTime() - since.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (idx >= 0 && idx < 14) dayFlags[idx] = 1;
  }

  // Count consecutive days from today backwards
  let streak = 0;
  for (let i = dayFlags.length - 1; i >= 0; i--) {
    if (dayFlags[i]) streak++;
    else break;
  }

  return { current: streak, days: dayFlags };
}

/* ── Delete log ──────────────────────────────────────── */

export async function deleteLog(logId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("logs").delete().eq("id", logId);
  if (error) return { error: error.message };
  revalidatePath("/");
  revalidatePath("/eventos");
  return { data: true };
}

/* ── Update log values ───────────────────────────────── */

interface UpdateLogInput {
  log_id: string;
  logged_at?: string;
  values: { field_id: string; value: string }[];
}

export async function updateLog(input: UpdateLogInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  // Optionally update logged_at
  if (input.logged_at) {
    const { error: logErr } = await supabase
      .from("logs")
      .update({ logged_at: input.logged_at })
      .eq("id", input.log_id)
      .eq("user_id", user.id);
    if (logErr) return { error: logErr.message };
  }

  // Delete existing values and re-insert
  await supabase.from("log_values").delete().eq("log_id", input.log_id);

  const rows = input.values
    .filter((v) => v.value.trim() !== "")
    .map((v) => ({
      log_id: input.log_id,
      field_id: v.field_id,
      value: v.value,
    }));

  if (rows.length > 0) {
    const { error: valErr } = await supabase.from("log_values").insert(rows);
    if (valErr) return { error: valErr.message };
  }

  revalidatePath("/");
  revalidatePath("/eventos");
  return { data: true };
}
