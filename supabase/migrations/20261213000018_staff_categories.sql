-- Kategori akses akun guru/tendik + tugas tambahan.
-- Additif: `role` tetap dua nilai (administrator/teacher) untuk RLS lama;
-- kategori hanya mengatur menu/halaman yang ditampilkan.
alter table public.profiles
  add column if not exists staff_category text not null default 'guru',
  add column if not exists extra_duties text[] not null default '{}';

alter table public.profiles drop constraint if exists profiles_staff_category_check;
alter table public.profiles
  add constraint profiles_staff_category_check
  check (staff_category in (
    'guru', 'wali_kelas', 'waka_kurikulum', 'waka_kesiswaan', 'wakil_kepala',
    'kepala_sekolah', 'kepala_tu', 'kepala_lab', 'kepala_perpus', 'operator',
    'tendik', 'admin'
  ));

create index if not exists profiles_staff_category_idx
  on public.profiles (staff_category);

-- Kategori akun milik sesi saat ini (dipakai klien & kebijakan lanjutan).
create or replace function public.current_staff_category()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select staff_category from public.profiles where id = auth.uid() and is_active),
    'guru'
  );
$$;
