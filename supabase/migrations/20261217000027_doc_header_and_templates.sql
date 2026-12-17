-- ===== Kop surat lengkap + template Surat Resmi & Program Kerja =====
-- Aditif: menambah satu kolom identitas kop dan dua template dokumen baru.
-- Semua baris template dapat diedit/dinonaktifkan lewat Pustaka Template.

-- 1) Baris identitas pada kop (NSS/NDS/NIS/NPSN/akreditasi) dapat diubah di
--    SIAS Dokumen -> Pengaturan -> Identitas sekolah pada kop surat.
alter table public.school_settings
  add column if not exists doc_header_identity text not null default '';

update public.school_settings
set doc_header_identity = 'NSS : 202050713123    NDS : 2005251305    NIS : 201230    NPSN : 20549008    TERAKREDITASI'
where id = 'main' and doc_header_identity = '';

-- 2) Kategori program kerja (bila belum ada).
insert into public.sias_doc_categories (name, code, description, sort_order)
select 'Program Kerja & Rencana Kerja', 'PK', 'Program kerja, rencana kegiatan, dan laporan program sekolah.', 7
where not exists (
  select 1 from public.sias_doc_categories c where c.name = 'Program Kerja & Rencana Kerja'
);

-- 3) Template Program Kerja (kop sekolah otomatis dari pengaturan dokumen).
insert into public.sias_doc_templates (category_id, name, code, description, body_template, fields_schema, is_system)
select c.id, 'Program Kerja Sekolah', 'PK',
'Program kerja sekolah/tahun pelajaran: dasar, tujuan, bidang, rencana kegiatan, waktu, anggaran, dan penanggung jawab.',
$body$PROGRAM KERJA
{{nama_program}}
Tahun Pelajaran {{tahun_pelajaran}}

A. Dasar Pelaksanaan
{{dasar}}

B. Tujuan dan Sasaran
{{tujuan}}

C. Bidang dan Ruang Lingkup
{{bidang}}

D. Rencana Kegiatan
{{daftar_kegiatan}}

E. Waktu Pelaksanaan
{{waktu_pelaksanaan}}

F. Sumber Dana dan Anggaran
Sumber dana: {{sumber_dana}}
Perkiraan anggaran: {{anggaran}}

G. Penanggung Jawab
{{penanggung_jawab}}

H. Penutup
Demikian program kerja ini disusun untuk dilaksanakan dengan penuh tanggung jawab.
{{penutup}}$body$,
'[{"key":"nama_program","label":"Nama program kerja","type":"text","required":true,"placeholder":"Program Kerja Bidang Kesiswaan"},{"key":"tahun_pelajaran","label":"Tahun pelajaran","type":"text","required":true,"placeholder":"2026/2027"},{"key":"dasar","label":"Dasar pelaksanaan","type":"textarea","placeholder":"Landasan hukum / keputusan kepala sekolah"},{"key":"tujuan","label":"Tujuan dan sasaran","type":"textarea","required":true},{"key":"bidang","label":"Bidang / ruang lingkup","type":"text","placeholder":"Kesiswaan, Kurikulum, Sarpras, ..."},{"key":"daftar_kegiatan","label":"Rencana kegiatan","type":"textarea","required":true,"placeholder":"Satu kegiatan per baris; awali - agar menjadi daftar berpoin"},{"key":"waktu_pelaksanaan","label":"Waktu pelaksanaan","type":"text","placeholder":"Januari - Juni 2027"},{"key":"sumber_dana","label":"Sumber dana","type":"text","placeholder":"BOS / Komite / Hibah"},{"key":"anggaran","label":"Perkiraan anggaran","type":"text","placeholder":"Rp 12.500.000"},{"key":"penanggung_jawab","label":"Penanggung jawab","type":"text"},{"key":"penutup","label":"Catatan penutup","type":"textarea"}]'::jsonb,
true
from public.sias_doc_categories c
where c.name = 'Program Kerja & Rencana Kerja'
  and not exists (select 1 from public.sias_doc_templates t where t.name = 'Program Kerja Sekolah');

-- 4) Template Surat Resmi umum (kop sekolah otomatis).
insert into public.sias_doc_templates (category_id, name, code, description, body_template, fields_schema, is_system)
select c.id, 'Surat Resmi Sekolah', 'SR',
'Surat resmi umum: pembuka, isi bebas, dan penutup dengan kop sekolah.',
$body$Dengan hormat,
{{isi_surat}}
Demikian surat ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu/Saudara, kami ucapkan terima kasih.$body$,
'[{"key":"nama_penerima","label":"Nama penerima","type":"text","required":true},{"key":"jabatan_penerima","label":"Jabatan penerima (opsional)","type":"text"},{"key":"perihal","label":"Perihal","type":"text","required":true},{"key":"isi_surat","label":"Isi surat","type":"textarea","required":true},{"key":"tanggal_terkait","label":"Tanggal terkait (opsional)","type":"date"}]'::jsonb,
true
from public.sias_doc_categories c
where c.name = 'Surat Keluar'
  and not exists (select 1 from public.sias_doc_templates t where t.name = 'Surat Resmi Sekolah');
