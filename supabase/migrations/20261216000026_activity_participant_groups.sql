-- Kelompok peserta kegiatan mengikuti data kelompok siswa (student_groups),
-- tidak lagi diisi ulang manual per peserta:
-- 1) generate_activity_participants mengisi group_name dari keanggotaan kelompok siswa.
-- 2) add_activity_participant mengisi kelompok yang sama untuk peserta siswa baru.
-- 3) sync_activity_participant_groups menyamakan peserta yang sudah terdaftar.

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
    select
      s.id,
      row_number() over (order by c.name, s.full_name) as rn,
      coalesce((
        select sg.name
          from public.student_group_members sgm
          join public.student_groups sg on sg.id = sgm.group_id
         where sgm.student_id = s.id
         order by sg.name
         limit 1
      ), '') as group_name
    from public.students s
    left join public.classes c on c.id = s.class_id
    where s.is_active
      and not exists (
        select 1 from public.activity_participants ap
        where ap.activity_id = p_activity_id and ap.student_id = s.id
      )
  )
  insert into public.activity_participants (activity_id, student_id, participant_number, group_name)
  select p_activity_id, id, v_activity.code || '-' || lpad((v_next + rn)::text, 3, '0'), group_name
  from candidates;

  get diagnostics v_added = row_count;
  return v_added;
end;
$$;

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
  v_group text;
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
  v_group := coalesce(p_group, '');
  if p_student_id is not null and btrim(v_group) = '' then
    select sg.name into v_group
      from public.student_group_members sgm
      join public.student_groups sg on sg.id = sgm.group_id
     where sgm.student_id = p_student_id
     order by sg.name
     limit 1;
    v_group := coalesce(v_group, '');
  end if;
  select coalesce(max(substring(participant_number from '[0-9]+$')::int), 0) + 1
    into v_next
    from public.activity_participants where activity_id = p_activity_id;
  v_number := v_activity.code || '-' || lpad(v_next::text, 3, '0');
  insert into public.activity_participants
    (activity_id, student_id, external_name, external_origin, participant_number, group_name)
  values
    (p_activity_id, p_student_id, nullif(btrim(coalesce(p_external_name, '')), ''), coalesce(p_external_origin, ''),
     v_number, v_group);
  return v_number;
end;
$$;

-- Samakan group_name peserta (yang terhubung ke siswa) dengan kelompok
-- siswa dari data kelompok siswa saat ini. Mengembalikan jumlah yang berubah.
create or replace function public.sync_activity_participant_groups(p_activity_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated integer;
begin
  if not public.is_admin() then
    raise exception 'Hanya administrator yang dapat mengelola peserta kegiatan';
  end if;
  if not exists (select 1 from public.activities where id = p_activity_id) then
    raise exception 'Kegiatan tidak ditemukan';
  end if;

  with expected as (
    select
      ap.id,
      coalesce((
        select sg.name
          from public.student_group_members sgm
          join public.student_groups sg on sg.id = sgm.group_id
         where sgm.student_id = ap.student_id
         order by sg.name
         limit 1
      ), '') as expected_name
    from public.activity_participants ap
    where ap.activity_id = p_activity_id and ap.student_id is not null
  ),
  changed as (
    update public.activity_participants ap
       set group_name = e.expected_name
      from expected e
     where ap.id = e.id and ap.group_name is distinct from e.expected_name
    returning ap.id
  )
  select count(*) into v_updated from changed;

  return v_updated;
end;
$$;

revoke all on function public.generate_activity_participants(uuid) from public, anon;
revoke all on function public.add_activity_participant(uuid, uuid, text, text, text) from public, anon;
revoke all on function public.sync_activity_participant_groups(uuid) from public, anon;
grant execute on function public.generate_activity_participants(uuid) to authenticated;
grant execute on function public.add_activity_participant(uuid, uuid, text, text, text) to authenticated;
grant execute on function public.sync_activity_participant_groups(uuid) to authenticated;
