-- Prestasi siswa: katalog penghargaan per siswa yang dapat dipakai pada sertifikat/piagam.
create table if not exists public.student_achievements (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students (id) on delete cascade,
  title       text not null,
  description text not null default '',
  level       text not null default 'sekolah'
              check (level in ('sekolah', 'kabupaten', 'provinsi', 'nasional', 'internasional')),
  issuer      text not null default '',
  achieved_on date not null default current_date,
  created_at  timestamptz not null default now()
);

create index if not exists student_achievements_student_idx
  on public.student_achievements (student_id, achieved_on desc);

alter table public.student_achievements enable row level security;

drop policy if exists student_achievements_select on public.student_achievements;
create policy student_achievements_select on public.student_achievements
  for select to authenticated
  using (public.is_admin() or public.is_active_user());

drop policy if exists student_achievements_insert on public.student_achievements;
create policy student_achievements_insert on public.student_achievements
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists student_achievements_update on public.student_achievements;
create policy student_achievements_update on public.student_achievements
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists student_achievements_delete on public.student_achievements;
create policy student_achievements_delete on public.student_achievements
  for delete to authenticated
  using (public.is_admin());
