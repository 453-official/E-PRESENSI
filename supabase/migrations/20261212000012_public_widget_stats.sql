-- Statistik publik agregat untuk widget website sekolah (tanpa data per siswa).
-- View berjalan sebagai owner sehingga anon hanya membaca agregat, bukan baris mentah.
create or replace view public.public_dashboard_stats as
select
  (select count(*)::int from public.students where is_active) as active_students,
  (select count(*)::int from public.attendance_records
    where (recorded_at at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date
      and status = 'present') as present_today,
  (select count(*)::int from public.attendance_records
    where (recorded_at at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date
      and status = 'late') as late_today,
  (select count(*)::int from public.attendance_records
    where (recorded_at at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date
      and status in ('absent', 'sick', 'excused')) as absent_today,
  now() as generated_at;

grant select on public.public_dashboard_stats to anon;
