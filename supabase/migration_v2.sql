-- ══════════════════════════════════════════════════════════
--  MeBetter · Migration v2
--  Adds: event versioning, log update policy, form update events policy
--  Execute this in Supabase SQL Editor (Dashboard > SQL)
-- ══════════════════════════════════════════════════════════

-- ── Add version column to events ─────────────────────────
alter table public.events
  add column if not exists version int not null default 1;

-- ── Add icon_url column to events (custom image icons) ───
alter table public.events
  add column if not exists icon_url text default null;

-- ── Allow updating logs (for editing log values) ─────────
create policy "Users can update own logs"
  on public.logs for update
  using (auth.uid() = user_id);

-- ── Allow updating log_values ────────────────────────────
create policy "Users can update own log values"
  on public.log_values for update
  using (exists (
    select 1 from public.logs l where l.id = log_id and l.user_id = auth.uid()
  ));

-- ── Allow deleting log_values ────────────────────────────
create policy "Users can delete own log values"
  on public.log_values for delete
  using (exists (
    select 1 from public.logs l where l.id = log_id and l.user_id = auth.uid()
  ));

-- ── Allow updating form_events (for editing forms) ───────
create policy "Users can update own form events"
  on public.form_events for update
  using (exists (
    select 1 from public.forms f where f.id = form_id and f.user_id = auth.uid()
  ));
