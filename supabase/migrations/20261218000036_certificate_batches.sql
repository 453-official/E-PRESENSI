-- ===== Penerbitan piagam massal =====
-- Aditif: satu baris batch per penerbitan massal, dan kolom batch_id pada
-- brankas piagam untuk riwayat/cetak ulang per batch.
create table if not exists public.certificate_batches (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  template_name text not null default '',
  count integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.certificates
  add column if not exists batch_id uuid references public.certificate_batches(id) on delete set null;

create index if not exists certificates_batch_idx on public.certificates (batch_id, created_at desc);

alter table public.certificate_batches enable row level security;

drop policy if exists certificate_batches_select on public.certificate_batches;
create policy certificate_batches_select on public.certificate_batches
  for select to authenticated using (public.is_admin() or public.is_active_user());

drop policy if exists certificate_batches_insert on public.certificate_batches;
create policy certificate_batches_insert on public.certificate_batches
  for insert to authenticated with check (public.is_admin());

drop policy if exists certificate_batches_delete on public.certificate_batches;
create policy certificate_batches_delete on public.certificate_batches
  for delete to authenticated using (public.is_admin());

grant select, insert, delete on public.certificate_batches to authenticated;
