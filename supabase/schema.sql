-- ══════════════════════════════════════════════════════════
--  MeBetter · Database Schema
--  Execute this in Supabase SQL Editor (Dashboard > SQL)
-- ══════════════════════════════════════════════════════════

-- ── Events ───────────────────────────────────────────────
-- An "event" is a trackable activity (e.g. Leitura, Exercício)
create table public.events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  icon        text not null default '📋',
  icon_url    text,
  color       text not null default '#c9a84c',
  version     int not null default 1,
  created_at  timestamptz not null default now()
);

alter table public.events enable row level security;

create policy "Users can view own events"
  on public.events for select
  using (auth.uid() = user_id);

create policy "Users can insert own events"
  on public.events for insert
  with check (auth.uid() = user_id);

create policy "Users can update own events"
  on public.events for update
  using (auth.uid() = user_id);

create policy "Users can delete own events"
  on public.events for delete
  using (auth.uid() = user_id);

-- ── Event Fields ─────────────────────────────────────────
-- Each event has dynamic fields (properties) the user defines
create table public.event_fields (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events(id) on delete cascade,
  label       text not null,
  field_type  text not null default 'Texto',  -- Número, Texto, Seletor, Escala 1-5, Sim/Não, Hora, Data
  required    boolean not null default false,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

alter table public.event_fields enable row level security;

create policy "Users can view own event fields"
  on public.event_fields for select
  using (exists (
    select 1 from public.events e where e.id = event_id and e.user_id = auth.uid()
  ));

create policy "Users can insert own event fields"
  on public.event_fields for insert
  with check (exists (
    select 1 from public.events e where e.id = event_id and e.user_id = auth.uid()
  ));

create policy "Users can update own event fields"
  on public.event_fields for update
  using (exists (
    select 1 from public.events e where e.id = event_id and e.user_id = auth.uid()
  ));

create policy "Users can delete own event fields"
  on public.event_fields for delete
  using (exists (
    select 1 from public.events e where e.id = event_id and e.user_id = auth.uid()
  ));

-- ── Logs ─────────────────────────────────────────────────
-- Each log is a single entry for an event at a point in time
create table public.logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  event_id    uuid not null references public.events(id) on delete cascade,
  logged_at   timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

alter table public.logs enable row level security;

create policy "Users can view own logs"
  on public.logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own logs"
  on public.logs for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own logs"
  on public.logs for delete
  using (auth.uid() = user_id);

-- ── Log Values ───────────────────────────────────────────
-- Each log has values for the event's fields
create table public.log_values (
  id          uuid primary key default gen_random_uuid(),
  log_id      uuid not null references public.logs(id) on delete cascade,
  field_id    uuid not null references public.event_fields(id) on delete cascade,
  value       text not null default ''
);

alter table public.log_values enable row level security;

create policy "Users can view own log values"
  on public.log_values for select
  using (exists (
    select 1 from public.logs l where l.id = log_id and l.user_id = auth.uid()
  ));

create policy "Users can insert own log values"
  on public.log_values for insert
  with check (exists (
    select 1 from public.logs l where l.id = log_id and l.user_id = auth.uid()
  ));

-- ── Forms ────────────────────────────────────────────────
-- A form groups multiple events to answer together
create table public.forms (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  icon        text not null default '📋',
  frequency   text not null default 'Diário', -- Diário, Semanal, A cada 2 dias, Sem lembrete
  created_at  timestamptz not null default now()
);

alter table public.forms enable row level security;

create policy "Users can view own forms"
  on public.forms for select
  using (auth.uid() = user_id);

create policy "Users can insert own forms"
  on public.forms for insert
  with check (auth.uid() = user_id);

create policy "Users can update own forms"
  on public.forms for update
  using (auth.uid() = user_id);

create policy "Users can delete own forms"
  on public.forms for delete
  using (auth.uid() = user_id);

-- ── Form Events ──────────────────────────────────────────
-- Which events are in a form and in what order
create table public.form_events (
  id          uuid primary key default gen_random_uuid(),
  form_id     uuid not null references public.forms(id) on delete cascade,
  event_id    uuid not null references public.events(id) on delete cascade,
  sort_order  int not null default 0
);

alter table public.form_events enable row level security;

create policy "Users can view own form events"
  on public.form_events for select
  using (exists (
    select 1 from public.forms f where f.id = form_id and f.user_id = auth.uid()
  ));

create policy "Users can insert own form events"
  on public.form_events for insert
  with check (exists (
    select 1 from public.forms f where f.id = form_id and f.user_id = auth.uid()
  ));

create policy "Users can delete own form events"
  on public.form_events for delete
  using (exists (
    select 1 from public.forms f where f.id = form_id and f.user_id = auth.uid()
  ));

-- ── Form Responses ───────────────────────────────────────
-- Records when a form was fully answered (for streaks)
create table public.form_responses (
  id          uuid primary key default gen_random_uuid(),
  form_id     uuid not null references public.forms(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  answered_at timestamptz not null default now()
);

alter table public.form_responses enable row level security;

create policy "Users can view own form responses"
  on public.form_responses for select
  using (auth.uid() = user_id);

create policy "Users can insert own form responses"
  on public.form_responses for insert
  with check (auth.uid() = user_id);

-- ── Indexes ──────────────────────────────────────────────
create index idx_events_user on public.events(user_id);
create index idx_event_fields_event on public.event_fields(event_id, sort_order);
create index idx_logs_user on public.logs(user_id, logged_at desc);
create index idx_logs_event on public.logs(event_id, logged_at desc);
create index idx_log_values_log on public.log_values(log_id);
create index idx_forms_user on public.forms(user_id);
create index idx_form_events_form on public.form_events(form_id, sort_order);
create index idx_form_responses_form on public.form_responses(form_id, answered_at desc);
