-- ===== SIAS: Sistem Informasi Administrasi Sekolah (fase 1) =====
-- Semua tabel baru bersifat aditif; data E-PRESENSI lama tidak diubah.

-- 1) Surat-menyurat sekolah
create table if not exists public.sias_letters (
  id uuid primary key default gen_random_uuid(),
  direction text not null check (direction in ('masuk', 'keluar')),
  number text not null default '',
  subject text not null,
  sender text not null default '',
  recipient text not null default '',
  letter_date date not null default current_date,
  summary text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.sias_letters enable row level security;

create policy sias_letters_select_admin on public.sias_letters
  for select to authenticated using (public.is_admin());
create policy sias_letters_insert_admin on public.sias_letters
  for insert to authenticated with check (public.is_admin());
create policy sias_letters_update_admin on public.sias_letters
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy sias_letters_delete_admin on public.sias_letters
  for delete to authenticated using (public.is_admin());

create index if not exists sias_letters_date_idx on public.sias_letters (letter_date desc);

-- 2) Buku induk: mutasi siswa masuk/keluar/lulus
create table if not exists public.student_mutations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  kind text not null check (kind in ('masuk', 'pindah_masuk', 'pindah_keluar', 'lulus', 'keluar')),
  effective_date date not null default current_date,
  note text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.student_mutations enable row level security;

create policy student_mutations_select on public.student_mutations
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy student_mutations_insert_admin on public.student_mutations
  for insert to authenticated with check (public.is_admin());
create policy student_mutations_delete_admin on public.student_mutations
  for delete to authenticated using (public.is_admin());

create index if not exists student_mutations_student_idx on public.student_mutations (student_id, effective_date desc);

-- 3) Kepegawaian / PTK (guru & tenaga kependidikan, termasuk tanpa akun portal)
create table if not exists public.sias_staff (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  nip text not null default '',
  jabatan text not null default 'Guru',
  employment_status text not null default 'aktif' check (employment_status in ('aktif', 'cuti', 'mutasi', 'berhenti', 'pensiun')),
  joined_on date,
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.sias_staff enable row level security;

create policy sias_staff_select on public.sias_staff
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy sias_staff_insert_admin on public.sias_staff
  for insert to authenticated with check (public.is_admin());
create policy sias_staff_update_admin on public.sias_staff
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy sias_staff_delete_admin on public.sias_staff
  for delete to authenticated using (public.is_admin());
