-- Pengaitan siswa E-PRESENSI dengan akun portal website (satu akun siswa hanya di website).
alter table public.students
  add column if not exists portal_email text;

create unique index if not exists students_portal_email_unique
  on public.students (lower(portal_email))
  where portal_email is not null and portal_email <> '';

-- Ringkasan kehadiran per siswa untuk monitoring portal.
create or replace view public.v_student_attendance_summary as
select
  student_id,
  count(*) filter (where status = 'present') as present_count,
  count(*) filter (where status = 'late') as late_count,
  count(*) filter (where status = 'absent') as absent_count,
  count(*) filter (where status = 'sick') as sick_count,
  count(*) filter (where status = 'excused') as excused_count,
  count(*) as total_count,
  max(recorded_at) as last_recorded_at
from public.attendance_records
group by student_id;

-- Nilai per siswa dengan nama mata pelajaran dan kelas.
create or replace view public.v_student_scores as
select
  sc.student_id,
  sc.assessment_id,
  sc.id as score_id,
  a.title,
  a.kind,
  a.max_score,
  a.assessed_on,
  sub.name as subject_name,
  cls.name as class_name,
  sc.score,
  sc.note
from public.assessment_scores sc
join public.assessments a on a.id = sc.assessment_id
left join public.subjects sub on sub.id = a.subject_id
left join public.classes cls on cls.id = a.class_id;

-- Sertifikat/prestasi per siswa.
create or replace view public.v_student_certificates as
select
  c.student_id,
  c.id as certificate_id,
  c.number,
  c.achievement,
  c.issued_on,
  c.created_at
from public.certificates c;

-- Keikutsertaan kegiatan per siswa.
create or replace view public.v_student_activities as
select
  ap.student_id,
  aa.id as attendance_id,
  aa.activity_id,
  act.name as activity_name,
  act.kind as activity_kind,
  aa.attendance_date,
  aa.status,
  aa.recorded_at
from public.activity_attendance aa
join public.activity_participants ap on ap.id = aa.participant_id
join public.activities act on act.id = aa.activity_id;
