-- NIS menjadi opsional; NISN adalah identitas utama siswa.
-- Migrasi ini memungkinkan data siswa tanpa NIS (hanya NISN + nama).
alter table public.students alter column nis drop not null;
