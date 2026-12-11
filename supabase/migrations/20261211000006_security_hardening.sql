-- Pengerasan RLS (hasil audit keamanan):
-- 1. profiles_select tidak lagi membuka seluruh profil aktif ke semua pengguna;
--    hanya administrator dan profil pengguna itu sendiri.
-- 2. Data fitur khusus administrator (sertifikat, prestasi, kelompok siswa)
--    hanya dapat dibaca administrator.
-- Select siswa/kelas/QR/jadwal/presensi tetap terbuka untuk pengguna aktif karena
-- dibutuhkan saat pemindaian QR dan halaman riwayat guru.
-- Migrasi ini tidak menghapus data dan aman dijalankan berulang.

-- Tabel yang dibuat setelah migrasi fondasi belum menerima grant eksplisit.
grant select, insert, update, delete on public.certificates to authenticated;
grant select, insert, update, delete on public.student_achievements to authenticated;
grant select, insert, update, delete on public.student_groups to authenticated;
grant select, insert, update, delete on public.student_group_members to authenticated;

-- profiles -------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (public.is_admin() or id = auth.uid());

-- certificates ---------------------------------------------------------------
drop policy if exists certificates_select on public.certificates;
create policy certificates_select on public.certificates
  for select to authenticated using (public.is_admin());

-- student_achievements -------------------------------------------------------
drop policy if exists student_achievements_select on public.student_achievements;
create policy student_achievements_select on public.student_achievements
  for select to authenticated using (public.is_admin());

-- student_groups --------------------------------------------------------------
drop policy if exists student_groups_select on public.student_groups;
create policy student_groups_select on public.student_groups
  for select to authenticated using (public.is_admin());

drop policy if exists student_group_members_select on public.student_group_members;
create policy student_group_members_select on public.student_group_members
  for select to authenticated using (public.is_admin());
