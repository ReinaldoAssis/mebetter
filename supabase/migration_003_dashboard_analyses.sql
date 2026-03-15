-- ══════════════════════════════════════════════════════════
--  Migration 003: Dashboard Analyses
--  Adds custom/preset analytics configuration per user
-- ══════════════════════════════════════════════════════════

create table if not exists public.dashboard_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  mode text not null default 'preset', -- preset | custom
  chart_type text not null default 'line', -- line | bar | donut | scatter | area
  preset_key text,
  field_id uuid references public.event_fields(id) on delete set null,
  scope_event_ids uuid[] not null default '{}',
  custom_js text,
  custom_params jsonb not null default '{}'::jsonb,
  time_range text not null default '30d',
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.dashboard_analyses enable row level security;

create policy "Users can view own dashboard analyses"
  on public.dashboard_analyses for select
  using (auth.uid() = user_id);

create policy "Users can insert own dashboard analyses"
  on public.dashboard_analyses for insert
  with check (auth.uid() = user_id);

create policy "Users can update own dashboard analyses"
  on public.dashboard_analyses for update
  using (auth.uid() = user_id);

create policy "Users can delete own dashboard analyses"
  on public.dashboard_analyses for delete
  using (auth.uid() = user_id);

create index if not exists idx_dashboard_analyses_user_sort
  on public.dashboard_analyses(user_id, sort_order);

create index if not exists idx_dashboard_analyses_user_active
  on public.dashboard_analyses(user_id, is_active);
