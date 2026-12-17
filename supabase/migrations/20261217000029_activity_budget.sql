-- ===== RAB kegiatan: item anggaran rencana & realisasi =====
-- Aditif: satu tabel item anggaran per kegiatan, dipakai halaman
-- Kegiatan -> Anggaran (RAB, realisasi, rekap sumber dana, cetak).
create table if not exists public.activity_budget_items (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  section text not null default '',
  name text not null,
  volume numeric not null default 1,
  unit text not null default '',
  unit_price numeric not null default 0,
  realized numeric not null default 0,
  source text not null default '',
  note text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists activity_budget_items_activity_idx
  on public.activity_budget_items (activity_id, sort_order, created_at);

alter table public.activity_budget_items enable row level security;

drop policy if exists activity_budget_items_select on public.activity_budget_items;
create policy activity_budget_items_select on public.activity_budget_items
  for select to authenticated using (public.is_admin() or public.is_active_user());

drop policy if exists activity_budget_items_insert on public.activity_budget_items;
create policy activity_budget_items_insert on public.activity_budget_items
  for insert to authenticated with check (public.is_admin());

drop policy if exists activity_budget_items_update on public.activity_budget_items;
create policy activity_budget_items_update on public.activity_budget_items
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists activity_budget_items_delete on public.activity_budget_items;
create policy activity_budget_items_delete on public.activity_budget_items
  for delete to authenticated using (public.is_admin());

grant select, insert, update, delete on public.activity_budget_items to authenticated;
