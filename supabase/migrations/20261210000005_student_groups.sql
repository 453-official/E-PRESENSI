-- Kelompok siswa: pengelompokan siswa untuk mempermudah pencetakan kartu per kelompok.
create table if not exists public.student_groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text not null default '',
  created_at  timestamptz not null default now()
);

create table if not exists public.student_group_members (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.student_groups (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (group_id, student_id)
);

create index if not exists student_group_members_group_idx
  on public.student_group_members (group_id);
create index if not exists student_group_members_student_idx
  on public.student_group_members (student_id);

alter table public.student_groups enable row level security;
alter table public.student_group_members enable row level security;

drop policy if exists student_groups_select on public.student_groups;
create policy student_groups_select on public.student_groups
  for select to authenticated
  using (public.is_admin() or public.is_active_user());

drop policy if exists student_groups_insert on public.student_groups;
create policy student_groups_insert on public.student_groups
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists student_groups_update on public.student_groups;
create policy student_groups_update on public.student_groups
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists student_groups_delete on public.student_groups;
create policy student_groups_delete on public.student_groups
  for delete to authenticated
  using (public.is_admin());

drop policy if exists student_group_members_select on public.student_group_members;
create policy student_group_members_select on public.student_group_members
  for select to authenticated
  using (public.is_admin() or public.is_active_user());

drop policy if exists student_group_members_insert on public.student_group_members;
create policy student_group_members_insert on public.student_group_members
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists student_group_members_update on public.student_group_members;
create policy student_group_members_update on public.student_group_members
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists student_group_members_delete on public.student_group_members;
create policy student_group_members_delete on public.student_group_members
  for delete to authenticated
  using (public.is_admin());
