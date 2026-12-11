-- Manajemen ujian: ujian, jadwal per mata pelajaran/kelas, dan peserta dengan nomor otomatis.
-- Additive; tidak mengubah tabel existing.

create table if not exists public.exams (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(btrim(name)) between 3 and 120),
  code             text not null default 'UJ' check (code ~ '^[A-Z0-9]{2,10}$'),
  kind             text not null default 'pts'
    check (kind in ('pts', 'pas', 'sumatif', 'ujian_sekolah', 'lainnya')),
  academic_year_id uuid not null references public.academic_years (id) on delete cascade,
  start_date       date,
  end_date         date,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  check (start_date is null or end_date is null or end_date >= start_date)
);

create table if not exists public.exam_schedules (
  id            uuid primary key default gen_random_uuid(),
  exam_id       uuid not null references public.exams (id) on delete cascade,
  subject_id    uuid not null references public.subjects (id) on delete cascade,
  class_id      uuid not null references public.classes (id) on delete cascade,
  exam_date     date not null,
  start_time    time not null,
  end_time      time not null,
  room          text not null default '' check (char_length(room) <= 60),
  supervisor_id uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  check (end_time > start_time),
  unique (exam_id, subject_id, class_id)
);

create index if not exists exam_schedules_exam_idx on public.exam_schedules (exam_id, exam_date);
create index if not exists exam_schedules_class_idx on public.exam_schedules (class_id);

create table if not exists public.exam_participants (
  id                 uuid primary key default gen_random_uuid(),
  exam_id            uuid not null references public.exams (id) on delete cascade,
  student_id         uuid not null references public.students (id) on delete cascade,
  participant_number text not null check (char_length(participant_number) between 2 and 30),
  room               text not null default '' check (char_length(room) <= 60),
  seat               integer check (seat is null or seat > 0),
  created_at         timestamptz not null default now(),
  unique (exam_id, student_id),
  unique (exam_id, participant_number)
);

create index if not exists exam_participants_exam_idx on public.exam_participants (exam_id, participant_number);

-- Nomor peserta otomatis: {kode}-{urut 3 digit}, melanjutkan nomor terakhir.
create or replace function public.generate_exam_participants(p_exam_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exam public.exams;
  v_next integer;
  v_added integer;
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat mengelola peserta ujian';
  end if;
  select * into v_exam from public.exams where id = p_exam_id;
  if not found then
    raise exception 'Ujian tidak ditemukan';
  end if;
  select coalesce(max(substring(participant_number from '[0-9]+$')::int), 0)
    into v_next
    from public.exam_participants where exam_id = p_exam_id;

  with candidates as (
    select s.id, row_number() over (order by c.name, s.full_name) as rn
    from public.students s
    join public.classes c on c.id = s.class_id
    where s.is_active
      and s.class_id in (select class_id from public.exam_schedules where exam_id = p_exam_id)
      and not exists (
        select 1 from public.exam_participants ep
        where ep.exam_id = p_exam_id and ep.student_id = s.id
      )
  )
  insert into public.exam_participants (exam_id, student_id, participant_number)
  select p_exam_id, id, v_exam.code || '-' || lpad((v_next + rn)::text, 3, '0')
  from candidates;

  get diagnostics v_added = row_count;
  return v_added;
end;
$$;

-- Atur ulang nomor peserta berurutan sesuai kelas lalu nama.
create or replace function public.renumber_exam_participants(p_exam_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exam public.exams;
  v_count integer := 0;
  v_row record;
  v_seq integer := 0;
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat mengelola peserta ujian';
  end if;
  select * into v_exam from public.exams where id = p_exam_id;
  if not found then
    raise exception 'Ujian tidak ditemukan';
  end if;

  -- Dua langkah agar unique (exam_id, participant_number) tidak bentrok saat ditukar.
  update public.exam_participants
    set participant_number = 'TMP' || substr(replace(id::text, '-', ''), 1, 12)
    where exam_id = p_exam_id;

  for v_row in
    select ep.id
    from public.exam_participants ep
    join public.students s on s.id = ep.student_id
    left join public.classes c on c.id = s.class_id
    where ep.exam_id = p_exam_id
    order by c.name nulls last, s.full_name
  loop
    v_seq := v_seq + 1;
    update public.exam_participants
      set participant_number = v_exam.code || '-' || lpad(v_seq::text, 3, '0')
      where id = v_row.id;
  end loop;
  v_count := v_seq;
  return v_count;
end;
$$;

revoke all on function public.generate_exam_participants(uuid) from public, anon;
revoke all on function public.renumber_exam_participants(uuid) from public, anon;
grant execute on function public.generate_exam_participants(uuid) to authenticated;
grant execute on function public.renumber_exam_participants(uuid) to authenticated;

-- RLS: baca untuk pengguna aktif, tulis hanya administrator.
alter table public.exams enable row level security;
alter table public.exam_schedules enable row level security;
alter table public.exam_participants enable row level security;

grant select, insert, update, delete on public.exams to authenticated;
grant select, insert, update, delete on public.exam_schedules to authenticated;
grant select, insert, update, delete on public.exam_participants to authenticated;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['exams', 'exam_schedules', 'exam_participants']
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
