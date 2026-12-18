-- ===== Alur persetujuan dokumen per peran =====
-- Aditif. RPC SECURITY DEFINER agar guru berkategori (mis. Kepala Sekolah)
-- dapat memeriksa/menyetujui dokumen tanpa membuka hak tulis tabel.
create or replace function public.sias_apply_workflow(
  p_document_id uuid,
  p_action text,
  p_note text default ''
)
returns public.sias_documents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_doc public.sias_documents;
  v_profile public.profiles;
  v_next text;
  v_category text;
  v_allowed boolean := false;
  v_actor text;
begin
  if auth.uid() is null then
    raise exception 'Sesi tidak valid. Masuk lagi.';
  end if;
  select * into v_doc from public.sias_documents where id = p_document_id;
  if not found then
    raise exception 'Dokumen tidak ditemukan';
  end if;
  select * into v_profile from public.profiles where id = auth.uid();
  v_category := coalesce(v_profile.staff_category, '');
  v_actor := coalesce(v_profile.full_name, v_profile.email, 'Pengguna');
  if v_profile.role = 'administrator' then
    v_allowed := true;
  end if;

  if p_action = 'submit' then
    if v_doc.workflow_status not in ('draft', 'revision') then
      raise exception 'Dokumen tidak dapat diajukan pada status ini';
    end if;
    v_next := 'submitted';
    if not v_allowed then
      v_allowed := v_category in ('admin', 'kepala_tu', 'operator', 'waka_kurikulum', 'waka_kesiswaan', 'wakil_kepala', 'kepala_sekolah', 'wali_kelas');
    end if;
  elsif p_action = 'approve' then
    if v_doc.workflow_status <> 'submitted' then
      raise exception 'Hanya dokumen yang menunggu pemeriksaan dapat disetujui';
    end if;
    v_next := 'approved';
    if not v_allowed then
      v_allowed := v_category in ('kepala_sekolah', 'wakil_kepala');
    end if;
  elsif p_action = 'revision' then
    if v_doc.workflow_status <> 'submitted' then
      raise exception 'Hanya dokumen yang menunggu pemeriksaan dapat diminta revisi';
    end if;
    if btrim(coalesce(p_note, '')) = '' then
      raise exception 'Catatan revisi wajib diisi';
    end if;
    v_next := 'revision';
    if not v_allowed then
      v_allowed := v_category in ('kepala_sekolah', 'wakil_kepala', 'kepala_tu');
    end if;
  elsif p_action = 'reopen' then
    if v_doc.workflow_status <> 'approved' then
      raise exception 'Hanya dokumen yang disetujui dapat dibuka kembali';
    end if;
    v_next := 'submitted';
    if not v_allowed then
      v_allowed := v_category = 'kepala_sekolah';
    end if;
  else
    raise exception 'Aksi tidak dikenal';
  end if;

  if not v_allowed then
    raise exception 'Akun ini tidak berwenang melakukan aksi tersebut';
  end if;

  update public.sias_documents
     set workflow_status = v_next,
         workflow_note = coalesce(p_note, ''),
         workflow_actor = v_actor,
         workflow_updated_at = now(),
         updated_at = now()
   where id = p_document_id
   returning * into v_doc;
  return v_doc;
end;
$$;

revoke all on function public.sias_apply_workflow(uuid, text, text) from public, anon;
grant execute on function public.sias_apply_workflow(uuid, text, text) to authenticated;
