-- Pembedaan Super Administrator (pemilik sistem) dari Administrator biasa.
alter table public.profiles
  add column if not exists is_super_admin boolean not null default false;

-- Akun pemilik sistem ditetapkan sekali berdasarkan email terdaftar.
update public.profiles
set is_super_admin = true
where lower(email) = 'lordboymobile@gmail.com';

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_super_admin and p.is_active
  );
$$;

-- Pengaman: eskalasi hak akses (status super, kategori, tugas tambahan) hanya oleh Super Administrator.
create or replace function public.prevent_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Konteks migrasi/service (tanpa sesi pengguna) dilewatkan.
  if auth.uid() is null then
    return new;
  end if;
  if new.is_super_admin is distinct from old.is_super_admin and not public.is_super_admin() then
    raise exception 'Hanya Super Administrator yang dapat mengubah status Super Administrator';
  end if;
  if (new.staff_category is distinct from old.staff_category)
     or (new.extra_duties is distinct from old.extra_duties) then
    if not public.is_super_admin() then
      raise exception 'Hanya Super Administrator yang dapat mengubah kategori akses akun';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_privilege_escalation on public.profiles;
create trigger profiles_prevent_privilege_escalation
  before update on public.profiles
  for each row execute function public.prevent_privilege_escalation();

-- Kebijakan sensitif: hanya Super Administrator.
drop policy if exists school_settings_insert on public.school_settings;
create policy school_settings_insert on public.school_settings
  for insert to authenticated with check (public.is_super_admin());

drop policy if exists school_settings_update on public.school_settings;
create policy school_settings_update on public.school_settings
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists school_settings_delete on public.school_settings;
create policy school_settings_delete on public.school_settings
  for delete to authenticated using (public.is_super_admin());

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists admin_activity_log_select_admin on public.admin_activity_log;
create policy admin_activity_log_select_super on public.admin_activity_log
  for select to authenticated using (public.is_super_admin());
