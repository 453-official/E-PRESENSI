-- ===== SIAS Dokumen: manajemen template & generator dokumen administrasi =====
-- Semua perubahan aditif; tidak mengubah tabel/data lama.

-- 1) Identitas tambahan sekolah untuk kop surat (dapat diubah di Pengaturan Dokumen)
alter table public.school_settings
  add column if not exists foundation_name text not null default '',
  add column if not exists principal_name text not null default '',
  add column if not exists doc_institution_code text not null default 'SMP.45.3',
  add column if not exists doc_default_paper text not null default 'A4';

alter table public.school_settings drop constraint if exists school_settings_doc_default_paper_check;
alter table public.school_settings
  add constraint school_settings_doc_default_paper_check
  check (doc_default_paper in ('A4', 'F4', 'A3'));

update public.school_settings
set foundation_name = 'Yayasan Pendidikan dan Sosial Al-Ma’arif Nurul Huda Majenang',
    principal_name = 'Drs. H. SAFIUDDIN'
where id = 'main' and foundation_name = '' and principal_name = '';

-- 2) Kategori dokumen (jenis administrasi + kode penomoran)
create table if not exists public.sias_doc_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null default '',
  institution_code text not null default '',
  number_format text not null default '{seq:03}/{code}/{inst}/{roman}/{year}',
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists sias_doc_categories_code_uniq
  on public.sias_doc_categories (lower(code)) where code <> '';

alter table public.sias_doc_categories enable row level security;

create policy sias_doc_categories_select on public.sias_doc_categories
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy sias_doc_categories_insert_super on public.sias_doc_categories
  for insert to authenticated with check (public.is_super_admin());
create policy sias_doc_categories_update_super on public.sias_doc_categories
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy sias_doc_categories_delete_super on public.sias_doc_categories
  for delete to authenticated using (public.is_super_admin());

grant select, insert, update, delete on public.sias_doc_categories to authenticated;

-- 3) Template dokumen
create table if not exists public.sias_doc_templates (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.sias_doc_categories(id) on delete restrict,
  name text not null,
  code text not null default '',
  description text not null default '',
  paper_format text not null default 'A4' check (paper_format in ('A4', 'F4', 'A3', 'CUSTOM')),
  paper_width_mm numeric not null default 210,
  paper_height_mm numeric not null default 297,
  margin_top_mm numeric not null default 20,
  margin_right_mm numeric not null default 20,
  margin_bottom_mm numeric not null default 20,
  margin_left_mm numeric not null default 20,
  font_family text not null default 'Times New Roman, Times, serif',
  font_size numeric not null default 12,
  line_spacing numeric not null default 1.5,
  alignment text not null default 'justify' check (alignment in ('left', 'justify', 'center', 'right')),
  header_enabled boolean not null default true,
  header_line boolean not null default true,
  header_line_width numeric not null default 2,
  footer_text text not null default '',
  show_page_numbers boolean not null default true,
  show_stamp_area boolean not null default false,
  signatory_position text not null default 'right' check (signatory_position in ('right', 'left')),
  date_format text not null default 'long' check (date_format in ('long', 'dmy', 'iso')),
  body_template text not null default '',
  fields_schema jsonb not null default '[]'::jsonb,
  is_system boolean not null default false,
  is_active boolean not null default true,
  current_version integer not null default 1,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists sias_doc_templates_category_idx on public.sias_doc_templates (category_id, name);

alter table public.sias_doc_templates enable row level security;

create policy sias_doc_templates_select on public.sias_doc_templates
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy sias_doc_templates_insert_super on public.sias_doc_templates
  for insert to authenticated with check (public.is_super_admin());
create policy sias_doc_templates_update_super on public.sias_doc_templates
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy sias_doc_templates_delete_super on public.sias_doc_templates
  for delete to authenticated using (public.is_super_admin());

grant select, insert, update, delete on public.sias_doc_templates to authenticated;

-- 4) Versi template (snapshot utuh setiap perubahan)
create table if not exists public.sias_doc_template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.sias_doc_templates(id) on delete cascade,
  version integer not null,
  snapshot jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (template_id, version)
);

alter table public.sias_doc_template_versions enable row level security;

create policy sias_doc_template_versions_select on public.sias_doc_template_versions
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy sias_doc_template_versions_insert_super on public.sias_doc_template_versions
  for insert to authenticated with check (public.is_super_admin());
create policy sias_doc_template_versions_delete_super on public.sias_doc_template_versions
  for delete to authenticated using (public.is_super_admin());

grant select, insert, delete on public.sias_doc_template_versions to authenticated;

-- 5) Urutan penomoran surat per kategori per tahun (atomik via RPC)
create table if not exists public.sias_doc_sequences (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.sias_doc_categories(id) on delete restrict,
  year integer not null,
  last_number integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (category_id, year)
);

alter table public.sias_doc_sequences enable row level security;

create policy sias_doc_sequences_select on public.sias_doc_sequences
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy sias_doc_sequences_insert_super on public.sias_doc_sequences
  for insert to authenticated with check (public.is_super_admin());
create policy sias_doc_sequences_update_super on public.sias_doc_sequences
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy sias_doc_sequences_delete_super on public.sias_doc_sequences
  for delete to authenticated using (public.is_super_admin());

grant select, insert, update, delete on public.sias_doc_sequences to authenticated;

create or replace function public.sias_next_letter_number(p_category_id uuid, p_year integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_number integer;
begin
  if not public.is_admin() then
    raise exception 'Forbidden';
  end if;
  insert into public.sias_doc_sequences (category_id, year, last_number, updated_at)
  values (p_category_id, p_year, 1, now())
  on conflict (category_id, year)
  do update set last_number = public.sias_doc_sequences.last_number + 1, updated_at = now()
  returning last_number into v_number;
  return v_number;
end;
$$;

revoke all on function public.sias_next_letter_number(uuid, integer) from public, anon;
grant execute on function public.sias_next_letter_number(uuid, integer) to authenticated;

-- 6) Dokumen yang dibuat (draft / diterbitkan / dibatalkan) + snapshot final
create table if not exists public.sias_documents (
  id uuid primary key default gen_random_uuid(),
  template_id uuid references public.sias_doc_templates(id) on delete set null,
  template_version integer,
  template_name text not null default '',
  category_id uuid not null references public.sias_doc_categories(id) on delete restrict,
  title text not null default '',
  letter_number text,
  number_seq integer,
  doc_date date not null default current_date,
  recipient text not null default '',
  signatory_name text not null default '',
  signatory_role text not null default 'Kepala Sekolah',
  signatory_nip text not null default '',
  status text not null default 'draft' check (status in ('draft', 'issued', 'cancelled')),
  data jsonb not null default '{}'::jsonb,
  snapshot jsonb,
  issued_at timestamptz,
  issued_by uuid references auth.users(id) on delete set null,
  cancelled_at timestamptz,
  cancelled_by uuid references auth.users(id) on delete set null,
  cancel_reason text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists sias_documents_letter_number_uniq
  on public.sias_documents (letter_number)
  where letter_number is not null and letter_number <> '';

create index if not exists sias_documents_status_date_idx on public.sias_documents (status, doc_date desc);
create index if not exists sias_documents_category_idx on public.sias_documents (category_id, doc_date desc);
create index if not exists sias_documents_title_idx on public.sias_documents (lower(title));

alter table public.sias_documents enable row level security;

create policy sias_documents_select on public.sias_documents
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy sias_documents_insert_admin on public.sias_documents
  for insert to authenticated with check (public.is_admin());
create policy sias_documents_update_admin on public.sias_documents
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy sias_documents_delete_admin on public.sias_documents
  for delete to authenticated using (public.is_admin());

grant select, insert, update, delete on public.sias_documents to authenticated;

-- 7) Lampiran dokumen (bucket privat sias-documents)
create table if not exists public.sias_doc_attachments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.sias_documents(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_size integer not null default 0,
  mime_type text not null default '',
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.sias_doc_attachments enable row level security;

create policy sias_doc_attachments_select on public.sias_doc_attachments
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy sias_doc_attachments_insert_admin on public.sias_doc_attachments
  for insert to authenticated with check (public.is_admin());
create policy sias_doc_attachments_delete_admin on public.sias_doc_attachments
  for delete to authenticated using (public.is_admin());

grant select, insert, delete on public.sias_doc_attachments to authenticated;

insert into storage.buckets (id, name, public, file_size_limit)
values ('sias-documents', 'sias-documents', false, 10485760)
on conflict (id) do nothing;

drop policy if exists sias_docs_read on storage.objects;
create policy sias_docs_read on storage.objects
  for select to authenticated
  using (bucket_id = 'sias-documents' and (public.is_admin() or public.is_active_teacher()));

drop policy if exists sias_docs_insert on storage.objects;
create policy sias_docs_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'sias-documents' and public.is_admin());

drop policy if exists sias_docs_delete on storage.objects;
create policy sias_docs_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'sias-documents' and public.is_admin());

-- 8) Log audit dokumen (penerbitan, pembatalan, perubahan, cetak/unduh)
create table if not exists public.sias_doc_audit_logs (
  id bigint generated by default as identity primary key,
  document_id uuid references public.sias_documents(id) on delete cascade,
  template_id uuid references public.sias_doc_templates(id) on delete set null,
  letter_number text not null default '',
  action text not null,
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists sias_doc_audit_doc_idx on public.sias_doc_audit_logs (document_id, created_at desc);
create index if not exists sias_doc_audit_created_idx on public.sias_doc_audit_logs (created_at desc);

alter table public.sias_doc_audit_logs enable row level security;

create policy sias_doc_audit_logs_select on public.sias_doc_audit_logs
  for select to authenticated using (public.is_admin() or public.is_active_teacher());
create policy sias_doc_audit_logs_insert on public.sias_doc_audit_logs
  for insert to authenticated with check (public.is_admin() or actor_id = auth.uid());

grant select, insert on public.sias_doc_audit_logs to authenticated;
