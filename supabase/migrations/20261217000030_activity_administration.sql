-- ===== Administrasi kegiatan: checklist dokumen, panitia, dasar hukum =====
-- Aditif. Tiga entitas terpisah agar data modular dan dapat dikembangkan:
-- 1) activity_admin_documents  : checklist administrasi per kegiatan + status.
-- 2) activity_committee_members: struktur panitia & uraian tugas.
-- 3) activity_legal_references : dasar hukum per kegiatan dengan status verifikasi.

create table if not exists public.activity_admin_documents (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  category text not null default '',
  title text not null,
  status text not null default 'belum',
  note text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_committee_members (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  position text not null,
  name text not null,
  duties text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_legal_references (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  kind text not null default '',
  number text not null default '',
  year text not null default '',
  title text not null,
  about text not null default '',
  institution text not null default '',
  status text not null default 'perlu-verifikasi',
  source_url text not null default '',
  verified_on date,
  note text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists activity_admin_documents_activity_idx
  on public.activity_admin_documents (activity_id, sort_order, created_at);
create index if not exists activity_committee_members_activity_idx
  on public.activity_committee_members (activity_id, sort_order, created_at);
create index if not exists activity_legal_references_activity_idx
  on public.activity_legal_references (activity_id, sort_order, created_at);

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'activity_admin_documents',
    'activity_committee_members',
    'activity_legal_references'
  ] loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('drop policy if exists %I_select on public.%I', tbl, tbl);
    execute format(
      'create policy %I_select on public.%I for select to authenticated using (public.is_admin() or public.is_active_user())',
      tbl, tbl
    );
    execute format('drop policy if exists %I_insert on public.%I', tbl, tbl);
    execute format(
      'create policy %I_insert on public.%I for insert to authenticated with check (public.is_admin())',
      tbl, tbl
    );
    execute format('drop policy if exists %I_update on public.%I', tbl, tbl);
    execute format(
      'create policy %I_update on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())',
      tbl, tbl
    );
    execute format('drop policy if exists %I_delete on public.%I', tbl, tbl);
    execute format(
      'create policy %I_delete on public.%I for delete to authenticated using (public.is_admin())',
      tbl, tbl
    );
  end loop;
end $$;

grant select, insert, update, delete on public.activity_admin_documents to authenticated;
grant select, insert, update, delete on public.activity_committee_members to authenticated;
grant select, insert, update, delete on public.activity_legal_references to authenticated;
