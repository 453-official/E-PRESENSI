-- ===== Perpustakaan regulasi pendidikan (global) =====
-- Aditif. Menyimpan referensi hukum terpusat yang dapat dipakai ulang
-- untuk proposal, SK, dan laporan, dengan status verifikasi manual.
create table if not exists public.legal_references (
  id uuid primary key default gen_random_uuid(),
  kind text not null default '',
  number text not null default '',
  year text not null default '',
  title text not null,
  about text not null default '',
  institution text not null default '',
  status text not null default 'perlu-verifikasi',
  source_url text not null default '',
  verified_on date,
  tags text[] not null default '{}',
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists legal_references_kind_idx on public.legal_references (kind, year desc);
create index if not exists legal_references_tags_idx on public.legal_references using gin (tags);

alter table public.legal_references enable row level security;

drop policy if exists legal_references_select on public.legal_references;
create policy legal_references_select on public.legal_references
  for select to authenticated using (public.is_admin() or public.is_active_user());

drop policy if exists legal_references_insert on public.legal_references;
create policy legal_references_insert on public.legal_references
  for insert to authenticated with check (public.is_admin());

drop policy if exists legal_references_update on public.legal_references;
create policy legal_references_update on public.legal_references
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists legal_references_delete on public.legal_references;
create policy legal_references_delete on public.legal_references
  for delete to authenticated using (public.is_admin());

grant select, insert, update, delete on public.legal_references to authenticated;
