-- ══════════════════════════════════════════════════════════
--  Migration 002: Add icon_url and version to events
--  Execute this in Supabase SQL Editor (Dashboard > SQL)
-- ══════════════════════════════════════════════════════════

-- Add icon_url column (nullable, for custom image URLs)
alter table public.events
  add column if not exists icon_url text;

-- Add version column (default 1, incremented on edits)
alter table public.events
  add column if not exists version int not null default 1;
