-- Integrasi Google Drive (arsip otomatis):
-- 1) Koneksi akun Google sekolah (refresh token terenkripsi, hanya service_role).
-- 2) drive_folders: cache id folder Drive berdasarkan path kategorinya.
-- 3) drive_mirrors: antrean/pemetaan file -> Drive (outbox). Worker Edge Function
--    google-drive memproses baris pending; sumber kebenaran tetap Supabase,
--    Drive adalah cermin arsip.

create table if not exists public.google_connections (
  id uuid primary key default gen_random_uuid(),
  google_sub text,
  email text not null,
  -- refresh token Google terenkripsi AES-GCM di Edge Function (tidak pernah plain)
  refresh_token_encrypted text not null default '',
  scopes text not null default '',
  status text not null default 'connected' check (status in ('connected', 'revoked', 'error')),
  -- si pencetus koneksi (admin yang mengklik Hubungkan)
  connected_by uuid references public.profiles (id) on delete set null,
  last_error text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Hanya boleh ada satu koneksi aktif (akun Google sekolah tunggal).
create unique index if not exists google_connections_one_active_idx
  on public.google_connections (status)
  where status = 'connected';

alter table public.google_connections enable row level security;
revoke all on public.google_connections from anon, authenticated;

create table if not exists public.drive_folders (
  path text primary key,
  drive_id text not null,
  updated_at timestamptz not null default now()
);

alter table public.drive_folders enable row level security;
revoke all on public.drive_folders from anon, authenticated;

create table if not exists public.drive_mirrors (
  id uuid primary key default gen_random_uuid(),
  -- epresensi-storage | website-gallery | epresensi-export | manual
  source_system text not null,
  source_bucket text,
  source_path text,
  source_url text,
  source_record_id text,
  folder_path text not null,
  file_name text not null,
  mime_type text,
  file_size bigint,
  drive_file_id text,
  status text not null default 'pending' check (status in ('pending', 'synced', 'failed', 'skipped')),
  attempts integer not null default 0,
  last_error text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists drive_mirrors_source_uniq
  on public.drive_mirrors (source_system, source_bucket, source_path)
  where source_path is not null;
create index if not exists drive_mirrors_status_idx
  on public.drive_mirrors (status, created_at);
create index if not exists drive_mirrors_folder_idx
  on public.drive_mirrors (folder_path);

alter table public.drive_mirrors enable row level security;
revoke all on public.drive_mirrors from anon, authenticated;

comment on table public.google_connections is 'Koneksi Google Drive sekolah. Refresh token terenkripsi; hanya service_role (Edge Function) yang boleh membaca.';
comment on table public.drive_mirrors is 'Antrean cermin file ke Google Drive (outbox). Diproses worker Edge Function google-drive.';

-- ---------------------------------------------------------------------------
-- Otomatis: setiap berkas baru di bucket sias-documents / siproks-documents
-- langsung masuk antrean cermin dengan folder tujuan menurut kategorinya.
-- ---------------------------------------------------------------------------
create or replace function public.enqueue_drive_mirror_from_storage()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_folder text;
  v_file_name text;
  v_year text;
  v_category text;
  v_program text;
  v_kind text;
  v_doc_id uuid;
begin
  if tg_op <> 'INSERT' then
    return new;
  end if;

  v_file_name := regexp_replace(new.name, '^.*/', '');
  v_folder := null;

  begin
    if new.bucket_id = 'sias-documents' then
      begin
        v_doc_id := split_part(new.name, '/', 1)::uuid;
        select c.name, to_char(d.doc_date, 'YYYY') into v_category, v_year
          from public.sias_documents d
          join public.sias_doc_categories c on c.id = d.category_id
         where d.id = v_doc_id;
        if v_category is not null then
          v_folder := 'SIAS/Lampiran/' || coalesce(v_year, to_char(current_date, 'YYYY')) || '/' ||
                      regexp_replace(v_category, '[/\\]', '-', 'g');
        end if;
      exception when others then
        v_folder := null;
      end;
    elsif new.bucket_id = 'siproks-documents' then
      begin
        v_doc_id := split_part(new.name, '/', 1)::uuid;
        select regexp_replace(p.name, '[/\\]', '-', 'g') into v_program
          from public.siproks_programs p where p.id = v_doc_id;
        select sd.kind into v_kind
          from public.siproks_documents sd where sd.file_path = new.name limit 1;
        if v_program is not null then
          v_folder := 'SIPROKS/Dokumen Program/' || v_program || '/' ||
                      regexp_replace(coalesce(v_kind, 'lainnya'), '[/\\]', '-', 'g');
        end if;
      exception when others then
        v_folder := null;
      end;
    end if;
  exception when others then
    v_folder := null;
  end;

  if v_folder is null then
    v_folder := 'Lainnya/' ||
      case
        when lower(new.name) like '%.pdf' then 'PDF'
        when lower(new.name) like '%.xls' or lower(new.name) like '%.csv' then 'Excel'
        when lower(new.name) like '%.doc%' then 'Dokumen'
        when lower(new.name) like '%.jpg' or lower(new.name) like '%.jpeg' or lower(new.name) like '%.png' or lower(new.name) like '%.webp' then 'Gambar'
        when lower(new.name) like '%.mp4' or lower(new.name) like '%.mov' or lower(new.name) like '%.webm' then 'Video'
        else 'Umum'
      end || '/' || to_char(current_date, 'YYYY');
  end if;

  insert into public.drive_mirrors
    (source_system, source_bucket, source_path, folder_path, file_name, mime_type, file_size)
  values (
    'epresensi-storage',
    new.bucket_id,
    new.name,
    v_folder,
    v_file_name,
    new.metadata ->> 'mimetype',
    (new.metadata ->> 'size')::bigint
  )
  on conflict (source_system, source_bucket, source_path) where source_path is not null
  do nothing;

  return new;
end;
$$;

drop trigger if exists drive_mirror_from_storage on storage.objects;
create trigger drive_mirror_from_storage
  after insert on storage.objects
  for each row execute function public.enqueue_drive_mirror_from_storage();
