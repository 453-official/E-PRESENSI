-- Pas foto siswa: kolom photo_path + izin admin menulis folder students/ pada bucket school-assets.
alter table public.students
  add column if not exists photo_path text;

drop policy if exists school_assets_admin_insert on storage.objects;
create policy school_assets_admin_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'school-assets'
    and (name = 'logo/current' or name like 'students/%')
    and public.is_admin()
  );

drop policy if exists school_assets_admin_update on storage.objects;
create policy school_assets_admin_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'school-assets'
    and (name = 'logo/current' or name like 'students/%')
    and public.is_admin()
  )
  with check (
    bucket_id = 'school-assets'
    and (name = 'logo/current' or name like 'students/%')
    and public.is_admin()
  );

drop policy if exists school_assets_admin_delete on storage.objects;
create policy school_assets_admin_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'school-assets'
    and (name = 'logo/current' or name like 'students/%')
    and public.is_admin()
  );
