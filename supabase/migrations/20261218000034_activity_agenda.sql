-- ===== Jadwal / agenda kegiatan =====
-- Aditif: agenda per kegiatan dengan mata pelajaran terkait (opsional)
-- untuk melihat dampak jadwal pembelajaran.
create table if not exists public.activity_agenda (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  agenda_date date not null default current_date,
  start_time text not null default '',
  end_time text not null default '',
  title text not null,
  pic text not null default '',
  subject_id uuid references public.subjects(id) on delete set null,
  note text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists activity_agenda_activity_idx
  on public.activity_agenda (activity_id, agenda_date, start_time);

alter table public.activity_agenda enable row level security;

drop policy if exists activity_agenda_select on public.activity_agenda;
create policy activity_agenda_select on public.activity_agenda
  for select to authenticated using (public.is_admin() or public.is_active_user());

drop policy if exists activity_agenda_insert on public.activity_agenda;
create policy activity_agenda_insert on public.activity_agenda
  for insert to authenticated with check (public.is_admin());

drop policy if exists activity_agenda_update on public.activity_agenda;
create policy activity_agenda_update on public.activity_agenda
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists activity_agenda_delete on public.activity_agenda;
create policy activity_agenda_delete on public.activity_agenda
  for delete to authenticated using (public.is_admin());

grant select, insert, update, delete on public.activity_agenda to authenticated;
