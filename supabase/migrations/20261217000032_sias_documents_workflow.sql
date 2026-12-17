-- ===== Alur pemeriksaan dokumen SIAS =====
-- Aditif: status alur terpisah dari status terbit (draft/issued/cancelled).
-- draft -> submitted (menunggu pemeriksaan) -> approved atau revision.
alter table public.sias_documents
  add column if not exists workflow_status text not null default 'draft',
  add column if not exists workflow_note text not null default '',
  add column if not exists workflow_actor text not null default '',
  add column if not exists workflow_updated_at timestamptz;

alter table public.sias_documents drop constraint if exists sias_documents_workflow_status_check;
alter table public.sias_documents
  add constraint sias_documents_workflow_status_check
  check (workflow_status in ('draft', 'submitted', 'revision', 'approved'));
