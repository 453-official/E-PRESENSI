-- Log aktivitas administrator (siapa mengubah apa, kapan).
create table if not exists public.admin_activity_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null,
  detail text,
  created_at timestamptz not null default now()
);

alter table public.admin_activity_log enable row level security;

create policy admin_activity_log_select_admin
  on public.admin_activity_log
  for select to authenticated using (public.is_admin());

create policy admin_activity_log_insert_admin
  on public.admin_activity_log
  for insert to authenticated with check (public.is_admin());

create index if not exists admin_activity_log_created_idx
  on public.admin_activity_log (created_at desc);
