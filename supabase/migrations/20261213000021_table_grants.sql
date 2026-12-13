-- Hak akses tabel untuk tabel yang dibuat setelah skema awal.
-- RLS tetap menjadi pembatas baris; GRANT ini hanya membuka izin SQL dasar.
grant select, insert, update, delete on
  public.student_mutations,
  public.sias_letters,
  public.sias_staff,
  public.sias_assets,
  public.sias_agenda,
  public.sias_announcements,
  public.siproks_programs,
  public.siproks_reports,
  public.synced_templates
to authenticated;

grant select, insert on public.admin_activity_log to authenticated;
grant usage, select on sequence public.admin_activity_log_id_seq to authenticated;

-- View monitoring dibaca server website (service role).
grant select on
  public.v_student_attendance_summary,
  public.v_student_scores,
  public.v_student_certificates,
  public.v_student_activities,
  public.public_dashboard_stats
to service_role;
