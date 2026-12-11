-- Manajemen kegiatan sekolah: kegiatan, peserta internal/eksternal, kelompok, dan presensi.
-- Additive; tidak mengubah tabel existing.

create table if not exists public.activities (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(btrim(name)) between 3 and 120),
  code             text not null default 'KGT' check (code ~ '^[A-Z0-9]{2,10}$'),
  kind             text not null default 'lainnya'
    check (kind in ('mpls', 'ldks', 'pramuka', 'ramadhan', 'lomba', 'class_meeting', 'lainnya')),
  academic_year_id uuid not null references public.academic_years (id) on delete cascade,
  start_date       date,
  end_date         date,
  location         text not null default '' check (char_length(location) <= 120),
  description      text not null default '' check (char_length(description) <= 500),
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  check (start_date is null or end_date is null or end_date >= start_date)
);

create table if not exists public.activity_participants (
  id                 uuid primary key default gen_random_uuid(),
  activity_id        uuid not null references public.activities (id) on delete cascade,
  student_id         uuid references public.students (id) on delete cascade,
  external_name      text check (external_name is null or char_length(btrim(external_name)) between 2 and 120),
  external_origin    text not null default '' check (char_length(external_origin) <= 120),
  participant_number text not null check (char_length(participant_number) between 2 and 30),
  group_name         text not null default '' check (char_length(group_name) <= 60),
  created_at         timestamptz not null default now(),
  unique (activity_id, participant_number),
  unique (activity_id, student_id),
  check (student_id is not null or external_name is not null)
);

create index if not exists activity_participants_activity_idx
  on public.activity_participants (activity_id, participant_number);

create table if not exists public.activity_attendance (
  id              uuid primary key default gen_random_uuid(),
  activity_id     uuid not null references public.activities (id) on delete cascade,
  participant_id  uuid not null references public.activity_participants (id) on delete cascade,
  attendance_date date not null default current_date,
  status          text not null default 'present'
    check (status in ('present', 'late', 'absent', 'sick', 'excused')),
  note            text not null default '' check (char_length(note) <= 300),
  recorded_at     timestamptz not null default now(),
  recorded_by     uuid references public.profiles (id) on delete set null,
  unique (participant_id, attendance_date)
);

create index if not exists activity_attendance_activity_idx
  on public.activity_attendance (activity_id, attendance_date);

-- Nomor peserta kegiatan otomatis: {kode}-{urut 3 digit}.
create or replace function public.generate_activity_participants(p_activity_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_activity public.activities;
  v_next integer;
  v_added integer;
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat mengelola peserta kegiatan';
  end if;
  select * into v_activity from public.activities where id = p_activity_id;
  if not found then
    raise exception 'Kegiatan tidak ditemukan';
  end if;
  select coalesce(max(substring(participant_number from '[0-9]+$')::int), 0)
    into v_next
    from public.activity_participants where activity_id = p_activity_id;

  with candidates as (
    select s.id, row_number() over (order by c.name, s.full_name) as rn
    from public.students s
    left join public.classes c on c.id = s.class_id
    where s.is_active
      and not exists (
        select 1 from public.activity_participants ap
        where ap.activity_id = p_activity_id and ap.student_id = s.id
      )
  )
  insert into public.activity_participants (activity_id, student_id, participant_number)
  select p_activity_id, id, v_activity.code || '-' || lpad((v_next + rn)::text, 3, '0')
  from candidates;

  get diagnostics v_added = row_count;
  return v_added;
end;
$$;

-- Tambah satu peserta (siswa atau eksternal) dan kembalikan nomor pesertanya.
create or replace function public.add_activity_participant(
  p_activity_id uuid,
  p_student_id uuid default null,
  p_external_name text default null,
  p_external_origin text default '',
  p_group text default ''
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_activity public.activities;
  v_next integer;
  v_number text;
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat mengelola peserta kegiatan';
  end if;
  select * into v_activity from public.activities where id = p_activity_id;
  if not found then
    raise exception 'Kegiatan tidak ditemukan';
  end if;
  if p_student_id is null and coalesce(btrim(p_external_name), '') = '' then
    raise exception 'Isi siswa atau nama peserta eksternal';
  end if;
  if p_student_id is not null and exists (
    select 1 from public.activity_participants where activity_id = p_activity_id and student_id = p_student_id
  ) then
    raise exception 'Siswa sudah terdaftar sebagai peserta';
  end if;
  select coalesce(max(substring(participant_number from '[0-9]+$')::int), 0) + 1
    into v_next
    from public.activity_participants where activity_id = p_activity_id;
  v_number := v_activity.code || '-' || lpad(v_next::text, 3, '0');
  insert into public.activity_participants
    (activity_id, student_id, external_name, external_origin, participant_number, group_name)
  values
    (p_activity_id, p_student_id, nullif(btrim(coalesce(p_external_name, '')), ''), coalesce(p_external_origin, ''),
     v_number, coalesce(p_group, ''));
  return v_number;
end;
$$;

revoke all on function public.generate_activity_participants(uuid) from public, anon;
revoke all on function public.add_activity_participant(uuid, uuid, text, text, text) from public, anon;
grant execute on function public.generate_activity_participants(uuid) to authenticated;
grant execute on function public.add_activity_participant(uuid, uuid, text, text, text) to authenticated;

-- RLS: baca untuk pengguna aktif, tulis hanya administrator.
alter table public.activities enable row level security;
alter table public.activity_participants enable row level security;
alter table public.activity_attendance enable row level security;

grant select, insert, update, delete on public.activities to authenticated;
grant select, insert, update, delete on public.activity_participants to authenticated;
grant select, insert, update, delete on public.activity_attendance to authenticated;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['activities', 'activity_participants', 'activity_attendance']
  loop
    execute format('drop policy if exists %I_select on public.%I', tbl, tbl);
    execute format(
      'create policy %I_select on public.%I for select to authenticated using (public.is_admin() or public.is_active_user())',
      tbl, tbl
    );
    execute format('drop policy if exists %I_insert on public.%I', tbl, tbl);
    execute format(
      'create policy %I_insert on public.%I for insert to authenticated with check (public.is_admin())',
      tbl, tbl
    );
    execute format('drop policy if exists %I_update on public.%I', tbl, tbl);
    execute format(
      'create policy %I_update on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())',
      tbl, tbl
    );
    execute format('drop policy if exists %I_delete on public.%I', tbl, tbl);
    execute format(
      'create policy %I_delete on public.%I for delete to authenticated using (public.is_admin())',
      tbl, tbl
    );
  end loop;
end
$$;
