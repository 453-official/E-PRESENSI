-- ===== SK Kepala Sekolah: template resmi lengkap (konsiderans, diktum, lampiran) =====
-- Aditif. Baris Menimbang/Mengingat/Memperhatikan, MEMUTUSKAN, dan diktum
-- KESATU/KEDUA/... diformat khusus oleh pratinjau dokumen.

insert into public.sias_doc_templates (category_id, name, code, description, body_template, fields_schema, is_system)
select c.id, 'SK Panitia Kegiatan (Format Resmi)', 'SK',
'Surat Keputusan Kepala Sekolah tentang kepanitiaan dengan konsiderans, diktum, dan lampiran susunan panitia.',
$body$KEPUTUSAN KEPALA {{nama_sekolah}}
NOMOR: {{nomor_sk}}
TENTANG
{{tentang}}

Menimbang: bahwa untuk kelancaran pelaksanaan {{nama_kegiatan}} perlu ditetapkan kepanitiaan dengan Keputusan Kepala Sekolah.
{{menimbang_tambahan}}

Mengingat: {{mengingat}}

Memperhatikan: {{memperhatikan}}

MEMUTUSKAN:
Menetapkan: KEPUTUSAN KEPALA {{nama_sekolah}} TENTANG {{tentang}} SEBAGAIMANA TERCANTUM DALAM LAMPIRAN KEPUTUSAN INI.
KESATU: Membentuk panitia {{nama_kegiatan}} sebagaimana tercantum dalam lampiran keputusan ini.
KEDUA: Panitia bertanggung jawab atas perencanaan, pelaksanaan, dan pelaporan kegiatan.
KETIGA: Segala biaya yang timbul dibebankan pada anggaran yang sesuai ketentuan yang berlaku.
KEEMPAT: Keputusan ini berlaku sejak tanggal ditetapkan dan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.
Tembusan: {{tembusan}}

LAMPIRAN
KEPUTUSAN KEPALA {{nama_sekolah}}
NOMOR: {{nomor_sk}}
SUSUNAN PANITIA {{nama_kegiatan}}

{{susunan_panitia}}$body$,
'[{"key":"nama_kegiatan","label":"Nama kegiatan","type":"text","required":true},{"key":"nomor_sk","label":"Nomor SK","type":"text","placeholder":"421.3/…/SMP.45.3/2026"},{"key":"tentang","label":"Tentang (judul keputusan)","type":"text","required":true,"placeholder":"PEMBENTUKAN PANITIA LDKS TAHUN PELAJARAN 2026/2027"},{"key":"menimbang_tambahan","label":"Menimbang tambahan","type":"textarea","placeholder":"Satu alasan per baris; awali - untuk daftar"},{"key":"mengingat","label":"Mengingat (dasar hukum)","type":"textarea","required":true,"placeholder":"Satu peraturan per baris, lengkap dengan nomor dan tahun"},{"key":"memperhatikan","label":"Memperhatikan (opsional)","type":"textarea"},{"key":"tembusan","label":"Tembusan (opsional)","type":"text"},{"key":"susunan_panitia","label":"Susunan panitia (lampiran)","type":"textarea","required":true,"placeholder":"- Pelindung: …\n- Ketua: …\n- Sekretaris: …"}]'::jsonb,
true
from public.sias_doc_categories c
where c.name = 'Surat Keputusan (SK)'
  and not exists (select 1 from public.sias_doc_templates t where t.name = 'SK Panitia Kegiatan (Format Resmi)');
