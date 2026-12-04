-- LIVE_DB_PUBLISH.sql — publish-form columns for the experiences table.
-- Run once in the Supabase SQL Editor (idempotent; safe to re-run).
-- Adds the city / tip / best_time / avoid columns the publish form sends.
-- No data is changed; existing rows keep NULL in the new columns.

alter table public.experiences add column if not exists city text;
alter table public.experiences add column if not exists tip text;
alter table public.experiences add column if not exists best_time text;
alter table public.experiences add column if not exists avoid text;
