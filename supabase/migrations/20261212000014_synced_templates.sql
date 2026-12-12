create table if not exists public.synced_templates (
  id text primary key,
  payload jsonb not null,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.synced_templates enable row level security;

create policy synced_templates_select_auth
  on public.synced_templates
  for select to authenticated using (true);

create policy synced_templates_insert_admin
  on public.synced_templates
  for insert to authenticated with check (public.is_admin());

create policy synced_templates_update_admin
  on public.synced_templates
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
