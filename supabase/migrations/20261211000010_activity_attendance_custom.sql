-- Presensi kegiatan yang dapat dikustomisasi + jenis kegiatan bebas diketik.
-- Additive: kolom baru, constraint dilonggarkan, data lama dikonversi ke label.

alter table public.activities
  add column if not exists attendance_config jsonb not null default '{}'::jsonb;

alter table public.activity_attendance
  add column if not exists meta jsonb not null default '{}'::jsonb;

-- Jenis kegiatan tidak lagi enum terbatas: bebas diketik (saran bawaan di UI).
alter table public.activities drop constraint if exists activities_kind_check;
update public.activities set kind = case kind
  when 'mpls' then 'MPLS'
  when 'ldks' then 'LDKS'
  when 'pramuka' then 'Pramuka'
  when 'ramadhan' then 'Pondok Ramadhan'
  when 'lomba' then 'Lomba'
  when 'class_meeting' then 'Class Meeting'
  when 'lainnya' then 'Lainnya'
  else kind
end;
alter table public.activities
  add constraint activities_kind_check check (char_length(btrim(kind)) between 1 and 60);

-- Status presensi kegiatan dapat dikustomisasi per kegiatan.
alter table public.activity_attendance drop constraint if exists activity_attendance_status_check;
alter table public.activity_attendance
  add constraint activity_attendance_status_check check (char_length(status) between 1 and 40);
