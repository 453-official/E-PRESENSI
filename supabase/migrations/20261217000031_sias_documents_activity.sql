-- ===== Paket dokumen kegiatan: tautkan dokumen SIAS ke kegiatan =====
-- Aditif: dokumen yang dibuat dari paket administrasi kegiatan menyimpan
-- activity_id; arsip SIAS lama tetap berjalan tanpa perubahan.
alter table public.sias_documents
  add column if not exists activity_id uuid references public.activities(id) on delete set null;

create index if not exists sias_documents_activity_idx
  on public.sias_documents (activity_id, created_at desc);
