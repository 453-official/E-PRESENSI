-- ===== SIPROKS: Sistem Informasi Program Kerja Sekolah =====
create table if not exists public.siproks_programs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  bidang text not null default 'kurikulum'
    check (bidang in ('kurikulum', 'kesiswaan', 'sarpras', 'humas', 'tata_usaha', 'keagamaan', 'lainnya')),
  description text not null default '',
  pic text not null default '',
  starts_on date,
  ends_on date,
  target text not null default '',
  budget_planned numeric(14, 2) not null default 0 check (budget_planned >= 0),
  budget_realized numeric(14, 2) not null default 0 check (budget_realized >= 0),
  status text not null default 'rencana'
    check (status in ('rencana', 'berjalan', 'tertunda', 'selesai', 'batal')),
  progress integer not null default 0 check (progress between 0 and 100),
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.siproks_programs enable row level security;

create policy siproks_programs_select on public.siproks_programs
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy siproks_programs_insert_admin on public.siproks_programs
  for insert to authenticated with check (public.is_admin());
create policy siproks_programs_update_admin on public.siproks_programs
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy siproks_programs_delete_admin on public.siproks_programs
  for delete to authenticated using (public.is_admin());

create table if not exists public.siproks_reports (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.siproks_programs(id) on delete cascade,
  report_date date not null default current_date,
  progress integer check (progress between 0 and 100),
  realized_amount numeric(14, 2) not null default 0 check (realized_amount >= 0),
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.siproks_reports enable row level security;

create policy siproks_reports_select on public.siproks_reports
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy siproks_reports_insert_admin on public.siproks_reports
  for insert to authenticated with check (public.is_admin());
create policy siproks_reports_delete_admin on public.siproks_reports
  for delete to authenticated using (public.is_admin());
