-- ===== SIAS fase 2: inventaris, agenda, pengumuman =====
-- Semua aditif; tabel dipisah dari data E-PRESENSI lama.

-- 1) Inventaris sarana & prasarana
create table if not exists public.sias_assets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'lainnya',
  code text not null default '',
  quantity integer not null default 1 check (quantity >= 0),
  condition text not null default 'baik' check (condition in ('baik', 'rusak_ringan', 'rusak_berat')),
  location text not null default '',
  acquired_on date,
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.sias_assets enable row level security;

create policy sias_assets_select on public.sias_assets
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy sias_assets_insert_admin on public.sias_assets
  for insert to authenticated with check (public.is_admin());
create policy sias_assets_update_admin on public.sias_assets
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy sias_assets_delete_admin on public.sias_assets
  for delete to authenticated using (public.is_admin());

-- 2) Agenda & kalender akademik
create table if not exists public.sias_agenda (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind text not null default 'umum' check (kind in ('umum', 'akademik', 'rapat', 'libur', 'ujian', 'kegiatan')),
  starts_on date not null,
  ends_on date,
  location text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.sias_agenda enable row level security;

create policy sias_agenda_select on public.sias_agenda
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy sias_agenda_insert_admin on public.sias_agenda
  for insert to authenticated with check (public.is_admin());
create policy sias_agenda_update_admin on public.sias_agenda
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy sias_agenda_delete_admin on public.sias_agenda
  for delete to authenticated using (public.is_admin());

-- 3) Pengumuman internal
create table if not exists public.sias_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  target text not null default 'semua' check (target in ('semua', 'guru', 'siswa')),
  published_on date not null default current_date,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.sias_announcements enable row level security;

create policy sias_announcements_select on public.sias_announcements
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy sias_announcements_insert_admin on public.sias_announcements
  for insert to authenticated with check (public.is_admin());
create policy sias_announcements_update_admin on public.sias_announcements
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy sias_announcements_delete_admin on public.sias_announcements
  for delete to authenticated using (public.is_admin());
