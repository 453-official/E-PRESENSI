-- Brankas sertifikat/piagam: arsip piagam yang terhubung ke data siswa.
create table if not exists public.certificates (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students (id) on delete cascade,
  number      text not null default '',
  achievement text not null default '',
  issued_on   date not null default current_date,
  payload     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

alter table public.certificates enable row level security;

drop policy if exists certificates_select on public.certificates;
create policy certificates_select on public.certificates
  for select to authenticated
  using (public.is_admin() or public.is_active_user());

drop policy if exists certificates_insert on public.certificates;
create policy certificates_insert on public.certificates
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists certificates_update on public.certificates;
create policy certificates_update on public.certificates
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists certificates_delete on public.certificates;
create policy certificates_delete on public.certificates
  for delete to authenticated
  using (public.is_admin());
