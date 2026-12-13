-- ===== SIPROKS: jenis kegiatan + arsip dokumen program kerja =====
alter table public.siproks_programs
  add column if not exists activity_type text not null default 'akademik',
  add column if not exists committee_name text not null default '';

alter table public.siproks_programs drop constraint if exists siproks_programs_activity_type_check;
alter table public.siproks_programs
  add constraint siproks_programs_activity_type_check
  check (activity_type in (
    'akademik', 'non_akademik', 'ekstrakurikuler', 'intrakurikuler',
    'kokurikuler', 'kepanitiaan', 'lainnya'
  ));

create table if not exists public.siproks_documents (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.siproks_programs(id) on delete cascade,
  kind text not null default 'lainnya'
    check (kind in ('sk', 'berita_acara', 'surat_izin', 'surat_rekomendasi', 'proposal', 'laporan', 'daftar_hadir', 'notulen', 'lainnya')),
  title text not null,
  number text not null default '',
  issued_on date,
  file_path text not null default '',
  file_name text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.siproks_documents enable row level security;

create policy siproks_documents_select on public.siproks_documents
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy siproks_documents_insert_admin on public.siproks_documents
  for insert to authenticated with check (public.is_admin());
create policy siproks_documents_update_admin on public.siproks_documents
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy siproks_documents_delete_admin on public.siproks_documents
  for delete to authenticated using (public.is_admin());

grant select, insert, update, delete on public.siproks_documents to authenticated;

-- Bucket privat khusus dokumen SIPROKS (10 MB per berkas).
insert into storage.buckets (id, name, public, file_size_limit)
values ('siproks-documents', 'siproks-documents', false, 10485760)
on conflict (id) do nothing;

drop policy if exists siproks_docs_read on storage.objects;
create policy siproks_docs_read on storage.objects
  for select to authenticated
  using (bucket_id = 'siproks-documents' and (public.is_admin() or public.is_active_teacher()));

drop policy if exists siproks_docs_insert on storage.objects;
create policy siproks_docs_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'siproks-documents' and public.is_admin());

drop policy if exists siproks_docs_delete on storage.objects;
create policy siproks_docs_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'siproks-documents' and public.is_admin());
