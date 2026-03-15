"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { FormWithEvents, DbEventField } from "@/lib/types";

/* ── Get all forms with events ───────────────────────── */

export async function getForms(): Promise<FormWithEvents[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: forms, error } = await supabase
    .from("forms")
    .select(
      `
      *,
      form_events(
        *,
        event:events(
          *,
          event_fields(*)
        )
      )
    `
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("getForms error:", error);
    return [];
  }

  // Enrich with streak and last answered
  const enriched: FormWithEvents[] = [];

  for (const form of forms ?? []) {
    // Sort form_events by sort_order
    const sortedFormEvents = (form.form_events ?? [])
      .sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order)
      .map((fe: { event?: { event_fields?: DbEventField[] }; [key: string]: unknown }) => ({
        ...fe,
        event: {
          ...fe.event,
          event_fields: (fe.event?.event_fields ?? []).sort(
            (a: DbEventField, b: DbEventField) => a.sort_order - b.sort_order
          ),
        },
      }));

    // Get last response
    const { data: lastResponse } = await supabase
      .from("form_responses")
      .select("answered_at")
      .eq("form_id", form.id)
      .order("answered_at", { ascending: false })
      .limit(1)
      .single();

    // Calculate streak: consecutive days with a response
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 30);

    const { data: responses } = await supabase
      .from("form_responses")
      .select("answered_at")
      .eq("form_id", form.id)
      .gte("answered_at", fourteenDaysAgo.toISOString())
      .order("answered_at", { ascending: false });

    // Count consecutive days from today
    let streak = 0;
    if (responses && responses.length > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const responseDays = new Set(
        responses.map((r: { answered_at: string }) => {
          const d = new Date(r.answered_at);
          d.setHours(0, 0, 0, 0);
          return d.toISOString();
        })
      );

      for (let i = 0; i < 30; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(checkDate.getDate() - i);
        checkDate.setHours(0, 0, 0, 0);
        if (responseDays.has(checkDate.toISOString())) {
          streak++;
        } else {
          break;
        }
      }
    }

    enriched.push({
      ...form,
      form_events: sortedFormEvents,
      streak,
      last_answered_at: lastResponse?.answered_at ?? null,
    });
  }

  return enriched;
}

/* ── Create form ─────────────────────────────────────── */

interface CreateFormInput {
  name: string;
  icon: string;
  frequency: string;
  event_ids: string[];
}

export async function createForm(input: CreateFormInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: form, error: formErr } = await supabase
    .from("forms")
    .insert({
      user_id: user.id,
      name: input.name,
      icon: input.icon,
      frequency: input.frequency,
    })
    .select()
    .single();

  if (formErr || !form) return { error: formErr?.message ?? "Failed" };

  // Insert form events
  if (input.event_ids.length > 0) {
    const rows = input.event_ids.map((eid, i) => ({
      form_id: form.id,
      event_id: eid,
      sort_order: i,
    }));

    const { error: feErr } = await supabase.from("form_events").insert(rows);
    if (feErr) return { error: feErr.message };
  }

  revalidatePath("/formularios");
  revalidatePath("/");
  return { data: form };
}

/* ── Record form response ────────────────────────────── */

export async function recordFormResponse(formId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase.from("form_responses").insert({
    form_id: formId,
    user_id: user.id,
  });

  if (error) return { error: error.message };
  revalidatePath("/formularios");
  revalidatePath("/");
  return { data: true };
}

/* ── Delete form ─────────────────────────────────────── */

export async function deleteForm(formId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("forms").delete().eq("id", formId);
  if (error) return { error: error.message };
  revalidatePath("/formularios");
  revalidatePath("/");
  return { data: true };
}

/* ── Update form ─────────────────────────────────────── */

interface UpdateFormInput {
  id: string;
  name: string;
  icon: string;
  frequency: string;
  event_ids: string[];
}

export async function updateForm(input: UpdateFormInput) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error: formErr } = await supabase
    .from("forms")
    .update({
      name: input.name,
      icon: input.icon,
      frequency: input.frequency,
    })
    .eq("id", input.id)
    .eq("user_id", user.id);

  if (formErr) return { error: formErr.message };

  // Delete existing form_events and re-insert
  await supabase.from("form_events").delete().eq("form_id", input.id);

  if (input.event_ids.length > 0) {
    const rows = input.event_ids.map((eid, i) => ({
      form_id: input.id,
      event_id: eid,
      sort_order: i,
    }));

    const { error: feErr } = await supabase.from("form_events").insert(rows);
    if (feErr) return { error: feErr.message };
  }

  revalidatePath("/formularios");
  revalidatePath("/");
  return { data: true };
}

/* ── Get single form ─────────────────────────────────── */

export async function getForm(formId: string): Promise<FormWithEvents | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: form, error } = await supabase
    .from("forms")
    .select(`
      *,
      form_events(
        *,
        event:events(
          *,
          event_fields(*)
        )
      )
    `)
    .eq("id", formId)
    .eq("user_id", user.id)
    .single();

  if (error || !form) return null;

  const sortedFormEvents = (form.form_events ?? [])
    .sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order)
    .map((fe: { event?: { event_fields?: DbEventField[] }; [key: string]: unknown }) => ({
      ...fe,
      event: {
        ...fe.event,
        event_fields: (fe.event?.event_fields ?? []).sort(
          (a: DbEventField, b: DbEventField) => a.sort_order - b.sort_order
        ),
      },
    }));

  return {
    ...form,
    form_events: sortedFormEvents,
    streak: 0,
    last_answered_at: null,
  } as FormWithEvents;
}

/* ── Check unanswered forms today ────────────────────── */

export async function getUnansweredFormsToday(): Promise<
  { id: string; name: string; icon: string }[]
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: forms } = await supabase
    .from("forms")
    .select("id, name, icon, frequency")
    .eq("user_id", user.id)
    .neq("frequency", "Sem lembrete");

  if (!forms || forms.length === 0) return [];

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const unanswered: { id: string; name: string; icon: string }[] = [];

  for (const form of forms) {
    const { count } = await supabase
      .from("form_responses")
      .select("*", { count: "exact", head: true })
      .eq("form_id", form.id)
      .gte("answered_at", todayStart.toISOString());

    if (!count || count === 0) {
      unanswered.push({ id: form.id, name: form.name, icon: form.icon });
    }
  }

  return unanswered;
}
