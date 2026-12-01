-- Applied 1 Dec 2026 to "Jot-App's Project" (migrations: portal_marketing_agent, portal_agent_revoke_anon).
-- Adds the weekly marketing agent: admin-only brief, runs and drafts; client-visible copy + channel on items.
alter table public.portal_items add column if not exists copy text;
alter table public.portal_items add column if not exists channel text
  check (channel is null or channel in ('linkedin_company','linkedin_md','linkedin_leader','instagram','blog','pr','email','other'));
create table if not exists public.portal_agent_brief (client_id uuid primary key references public.portal_clients(id) on delete cascade, body text not null, updated_at timestamptz not null default now());
create table if not exists public.portal_agent_runs (id uuid primary key default gen_random_uuid(), client_id uuid not null references public.portal_clients(id) on delete cascade, started_at timestamptz not null default now(), week_of date, summary text, news jsonb not null default '[]'::jsonb);
create table if not exists public.portal_agent_drafts (id uuid primary key default gen_random_uuid(), client_id uuid not null references public.portal_clients(id) on delete cascade, item_id uuid references public.portal_items(id) on delete cascade, run_id uuid references public.portal_agent_runs(id) on delete set null, channel text, title text not null, body text not null, rationale text, open_questions text, sources jsonb not null default '[]'::jsonb, status text not null default 'pending' check (status in ('pending','accepted','rejected','superseded')), created_at timestamptz not null default now(), decided_at timestamptz);
alter table public.portal_agent_brief enable row level security;
alter table public.portal_agent_runs enable row level security;
alter table public.portal_agent_drafts enable row level security;
create policy admin_all on public.portal_agent_brief  for all to authenticated using (portal_is_admin()) with check (portal_is_admin());
create policy admin_all on public.portal_agent_runs   for all to authenticated using (portal_is_admin()) with check (portal_is_admin());
create policy admin_all on public.portal_agent_drafts for all to authenticated using (portal_is_admin()) with check (portal_is_admin());
revoke all on public.portal_agent_brief, public.portal_agent_runs, public.portal_agent_drafts from anon;
-- portal_accept_draft(p_draft uuid, p_body text): copies a draft onto its item, sets status in_review, retires sibling drafts.
