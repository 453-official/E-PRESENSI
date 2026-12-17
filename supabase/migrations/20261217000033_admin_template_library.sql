-- ===== Perpustakaan template administrasi: proposal, laporan, program kerja =====
-- Aditif. Dua kategori baru (Proposal Kegiatan, Laporan & LPJ) dan 12 template
-- yang langsung bisa dipakai lewat Buat Dokumen / paket dokumen kegiatan.
-- Template bawaan tetap dapat diedit, diduplikasi, dinonaktifkan, atau dihapus.

insert into public.sias_doc_categories (name, code, description, sort_order)
select v.name, v.code, v.description, v.sort_order
from (values
  ('Proposal Kegiatan', 'PROP', 'Proposal kegiatan sekolah, OSIS, LDKS, sponsor, dan bantuan dana.', 8),
  ('Laporan & LPJ', 'LAP', 'Laporan pelaksanaan, LPJ, dan laporan keuangan kegiatan.', 9)
) as v(name, code, description, sort_order)
where not exists (select 1 from public.sias_doc_categories c where c.name = v.name);

insert into public.sias_doc_templates (category_id, name, code, description, body_template, fields_schema, is_system)
select c.id, v.name, v.code, v.description, v.body, v.fields::jsonb, true
from (values
  (
    'Proposal Kegiatan', 'Proposal Kegiatan Sekolah', 'PROP',
    'Proposal umum kegiatan sekolah: latar belakang, dasar hukum, tujuan, panitia, dan anggaran.',
$body$PROPOSAL KEGIATAN
{{nama_kegiatan}}

A. Latar Belakang
{{latar_belakang}}

B. Dasar Hukum
{{dasar_hukum}}

C. Tujuan Kegiatan
{{tujuan}}

D. Sasaran
{{sasaran}}

E. Waktu dan Tempat
Tanggal: {{tanggal_kegiatan}}
Tempat: {{tempat_kegiatan}}

F. Susunan Panitia
{{susunan_panitia}}

G. Rencana Anggaran Biaya
{{rab}}

H. Penutup
Demikian proposal ini disusun sebagai acuan pelaksanaan kegiatan. Atas perhatian dan dukungan Bapak/Ibu, kami sampaikan terima kasih.$body$,
    '[{"key":"nama_kegiatan","label":"Nama kegiatan","type":"text","required":true},{"key":"latar_belakang","label":"Latar belakang","type":"textarea","required":true},{"key":"dasar_hukum","label":"Dasar hukum","type":"textarea","placeholder":"Satu peraturan per baris; awali - untuk daftar"},{"key":"tujuan","label":"Tujuan kegiatan","type":"textarea","required":true},{"key":"sasaran","label":"Sasaran kegiatan","type":"text"},{"key":"tanggal_kegiatan","label":"Tanggal kegiatan","type":"date","required":true},{"key":"tempat_kegiatan","label":"Tempat kegiatan","type":"text","required":true},{"key":"susunan_panitia","label":"Susunan panitia","type":"textarea"},{"key":"rab","label":"Rencana anggaran biaya","type":"textarea","placeholder":"Kebutuhan - volume x harga satuan"}]'
  ),
  (
    'Proposal Kegiatan', 'Proposal LDKS', 'PROP',
    'Proposal Latihan Dasar Kepemimpinan Siswa dengan materi, peserta, dan anggaran.',
$body$PROPOSAL
LATIHAN DASAR KEPEMIMPINAN SISWA (LDKS)
{{tahun_pelajaran}}

A. Pendahuluan
{{latar_belakang}}

B. Dasar Hukum
{{dasar_hukum}}

C. Tujuan
- Membentuk karakter kepemimpinan peserta didik.
- Menumbuhkan kedisiplinan dan tanggung jawab.
- Melatih kerja sama dan pengambilan keputusan.
{{tujuan_tambahan}}

D. Peserta
{{peserta}}

E. Waktu dan Tempat
Tanggal: {{tanggal_kegiatan}}
Tempat: {{tempat_kegiatan}}

F. Materi
{{materi}}

G. Susunan Panitia
{{susunan_panitia}}

H. Anggaran
{{rab}}

I. Penutup
Demikian proposal LDKS ini disusun. Atas dukungan Bapak/Ibu, kami ucapkan terima kasih.$body$,
    '[{"key":"tahun_pelajaran","label":"Tahun pelajaran","type":"text","required":true,"placeholder":"2026/2027"},{"key":"latar_belakang","label":"Latar belakang","type":"textarea","required":true},{"key":"dasar_hukum","label":"Dasar hukum","type":"textarea"},{"key":"tujuan_tambahan","label":"Tujuan tambahan (opsional)","type":"textarea"},{"key":"peserta","label":"Peserta","type":"textarea","placeholder":"Kelas, jumlah, kriteria"},{"key":"tanggal_kegiatan","label":"Tanggal kegiatan","type":"date","required":true},{"key":"tempat_kegiatan","label":"Tempat kegiatan","type":"text","required":true},{"key":"materi","label":"Materi kegiatan","type":"textarea"},{"key":"susunan_panitia","label":"Susunan panitia","type":"textarea"},{"key":"rab","label":"Rencana anggaran","type":"textarea"}]'
  ),
  (
    'Proposal Kegiatan', 'Proposal Permohonan Bantuan Dana', 'PROP',
    'Proposal sponsorship atau bantuan dana: deskripsi kegiatan, anggaran, dan penawaran kerja sama.',
$body$PROPOSAL PERMOHONAN BANTUAN DANA
{{nama_kegiatan}}

Kepada Yth.
{{nama_calon_sponsor}}
di tempat

Dengan hormat,
Kami menyampaikan rencana kegiatan {{nama_kegiatan}} yang diselenggarakan pada {{tanggal_kegiatan}} di {{tempat_kegiatan}}.

A. Deskripsi Kegiatan
{{deskripsi}}

B. Rincian Anggaran
{{rab}}

C. Bentuk Kerja Sama yang Ditawarkan
{{penawaran}}

D. Kontak Panitia
{{kontak_panitia}}

Besar harapan kami atas perhatian dan dukungan Bapak/Ibu. Terima kasih.$body$,
    '[{"key":"nama_kegiatan","label":"Nama kegiatan","type":"text","required":true},{"key":"nama_calon_sponsor","label":"Calon sponsor / pemberi dana","type":"text","required":true},{"key":"tanggal_kegiatan","label":"Tanggal kegiatan","type":"date","required":true},{"key":"tempat_kegiatan","label":"Tempat kegiatan","type":"text"},{"key":"deskripsi","label":"Deskripsi kegiatan","type":"textarea","required":true},{"key":"rab","label":"Rincian anggaran","type":"textarea","required":true},{"key":"penawaran","label":"Bentuk kerja sama yang ditawarkan","type":"textarea"},{"key":"kontak_panitia","label":"Kontak panitia","type":"text"}]'
  ),
  (
    'Laporan & LPJ', 'Laporan Pertanggungjawaban (LPJ)', 'LAP',
    'LPJ kegiatan lengkap: pelaksanaan, hasil, evaluasi, kendala, dan realisasi anggaran.',
$body$LAPORAN PERTANGGUNGJAWABAN (LPJ)
{{nama_kegiatan}}

A. Pendahuluan
{{pendahuluan}}

B. Dasar Pelaksanaan
{{dasar}}

C. Tujuan
{{tujuan}}

D. Waktu dan Tempat
Tanggal: {{tanggal_kegiatan}}
Tempat: {{tempat_kegiatan}}

E. Susunan Panitia
{{susunan_panitia}}

F. Peserta
{{peserta}}

G. Pelaksanaan Kegiatan
{{pelaksanaan}}

H. Hasil Kegiatan
{{hasil}}

I. Evaluasi
{{evaluasi}}

J. Kendala dan Solusi
{{kendala}}

K. Realisasi Anggaran
{{realisasi_anggaran}}

L. Kesimpulan dan Saran
{{kesimpulan}}

M. Penutup
Demikian laporan pertanggungjawaban ini disusun.
{{penutup}}

Lampiran: dokumentasi kegiatan dan bukti pengeluaran.$body$,
    '[{"key":"nama_kegiatan","label":"Nama kegiatan","type":"text","required":true},{"key":"pendahuluan","label":"Pendahuluan","type":"textarea"},{"key":"dasar","label":"Dasar pelaksanaan","type":"textarea"},{"key":"tujuan","label":"Tujuan","type":"textarea"},{"key":"tanggal_kegiatan","label":"Tanggal kegiatan","type":"date","required":true},{"key":"tempat_kegiatan","label":"Tempat kegiatan","type":"text"},{"key":"susunan_panitia","label":"Susunan panitia","type":"textarea"},{"key":"peserta","label":"Peserta","type":"textarea"},{"key":"pelaksanaan","label":"Pelaksanaan kegiatan","type":"textarea"},{"key":"hasil","label":"Hasil kegiatan","type":"textarea"},{"key":"evaluasi","label":"Evaluasi","type":"textarea"},{"key":"kendala","label":"Kendala dan solusi","type":"textarea"},{"key":"realisasi_anggaran","label":"Realisasi anggaran","type":"textarea"},{"key":"kesimpulan","label":"Kesimpulan dan saran","type":"textarea"},{"key":"penutup","label":"Penutup tambahan (opsional)","type":"textarea"}]'
  ),
  (
    'Laporan & LPJ', 'Laporan Keuangan Kegiatan', 'LAP',
    'Rincian penerimaan, pengeluaran, saldo, dan catatan keuangan kegiatan.',
$body$LAPORAN KEUANGAN KEGIATAN
{{nama_kegiatan}}

A. Ringkasan
Total penerimaan: {{total_penerimaan}}
Total pengeluaran: {{total_pengeluaran}}
Saldo: {{saldo}}

B. Rincian Penerimaan
{{rincian_penerimaan}}

C. Rincian Pengeluaran
{{rincian_pengeluaran}}

D. Catatan
{{catatan}}

E. Penutup
Laporan ini dibuat dengan sebenar-benarnya beserta bukti terlampir.$body$,
    '[{"key":"nama_kegiatan","label":"Nama kegiatan","type":"text","required":true},{"key":"total_penerimaan","label":"Total penerimaan","type":"text","required":true},{"key":"total_pengeluaran","label":"Total pengeluaran","type":"text","required":true},{"key":"saldo","label":"Saldo akhir","type":"text"},{"key":"rincian_penerimaan","label":"Rincian penerimaan","type":"textarea","required":true},{"key":"rincian_pengeluaran","label":"Rincian pengeluaran","type":"textarea","required":true},{"key":"catatan","label":"Catatan keuangan","type":"textarea"}]'
  ),
  (
    'Program Kerja & Rencana Kerja', 'Program Kerja Tahunan Sekolah', 'PK',
    'Program kerja tahunan unit/bidang: indikator, kegiatan, jadwal, anggaran, dan monev.',
$body$PROGRAM KERJA TAHUNAN
{{nama_unit}}
Tahun Pelajaran {{tahun_pelajaran}}

A. Latar Belakang
{{latar_belakang}}

B. Tujuan dan Sasaran
{{tujuan}}

C. Indikator Keberhasilan
{{indikator}}

D. Rencana Kegiatan
{{daftar_kegiatan}}

E. Jadwal Pelaksanaan
{{jadwal}}

F. Sumber Daya
{{sumber_daya}}

G. Rencana Anggaran
{{rencana_anggaran}}

H. Monitoring dan Evaluasi
{{monev}}

I. Penutup
{{penutup}}$body$,
    '[{"key":"nama_unit","label":"Unit / bidang","type":"text","required":true,"placeholder":"Bidang Kesiswaan"},{"key":"tahun_pelajaran","label":"Tahun pelajaran","type":"text","required":true,"placeholder":"2026/2027"},{"key":"latar_belakang","label":"Latar belakang","type":"textarea"},{"key":"tujuan","label":"Tujuan dan sasaran","type":"textarea","required":true},{"key":"indikator","label":"Indikator keberhasilan","type":"textarea"},{"key":"daftar_kegiatan","label":"Rencana kegiatan","type":"textarea","required":true,"placeholder":"Satu kegiatan per baris; awali - untuk daftar"},{"key":"jadwal","label":"Jadwal pelaksanaan","type":"textarea"},{"key":"sumber_daya","label":"Sumber daya","type":"textarea"},{"key":"rencana_anggaran","label":"Rencana anggaran","type":"textarea"},{"key":"monev","label":"Monitoring dan evaluasi","type":"textarea"},{"key":"penutup","label":"Penutup","type":"textarea"}]'
  ),
  (
    'Program Kerja & Rencana Kerja', 'Program Kerja Wali Kelas', 'PK',
    'Program kerja wali kelas: data kelas, pembinaan, jadwal, dan evaluasi.',
$body$PROGRAM KERJA WALI KELAS
Kelas {{kelas}} · Tahun Pelajaran {{tahun_pelajaran}}

A. Tujuan
{{tujuan}}

B. Data Kelas
{{data_kelas}}

C. Kegiatan Pembinaan
{{daftar_kegiatan}}

D. Jadwal
{{jadwal}}

E. Evaluasi
{{evaluasi}}

F. Penutup
Demikian program kerja ini disusun untuk dilaksanakan dengan penuh tanggung jawab.$body$,
    '[{"key":"kelas","label":"Kelas","type":"text","required":true,"placeholder":"8A"},{"key":"tahun_pelajaran","label":"Tahun pelajaran","type":"text","required":true,"placeholder":"2026/2027"},{"key":"tujuan","label":"Tujuan","type":"textarea","required":true},{"key":"data_kelas","label":"Data kelas","type":"textarea","placeholder":"Jumlah siswa, kondisi, catatan"},{"key":"daftar_kegiatan","label":"Kegiatan pembinaan","type":"textarea","required":true},{"key":"jadwal","label":"Jadwal","type":"textarea"},{"key":"evaluasi","label":"Evaluasi","type":"textarea"}]'
  ),
  (
    'Berita Acara & Kegiatan', 'Notulen Rapat', 'BA',
    'Catatan rapat: agenda, peserta, pembahasan, keputusan, dan tindak lanjut.',
$body$NOTULEN RAPAT
{{nama_rapat}}

Hari/Tanggal: {{tanggal_rapat}}
Waktu: {{waktu}}
Tempat: {{tempat}}
Pimpinan rapat: {{pimpinan_rapat}}
Notulis: {{notulis}}

A. Agenda
{{agenda}}

B. Peserta
{{peserta}}

C. Pembahasan
{{pembahasan}}

D. Keputusan
{{keputusan}}

E. Rencana Tindak Lanjut
{{tindak_lanjut}}

Mengetahui,
{{pimpinan_rapat}}$body$,
    '[{"key":"nama_rapat","label":"Nama / topik rapat","type":"text","required":true},{"key":"tanggal_rapat","label":"Tanggal rapat","type":"date","required":true},{"key":"waktu","label":"Waktu","type":"text","placeholder":"13.00 - 15.00 WIB"},{"key":"tempat","label":"Tempat","type":"text"},{"key":"pimpinan_rapat","label":"Pimpinan rapat","type":"text"},{"key":"notulis","label":"Notulis","type":"text"},{"key":"agenda","label":"Agenda","type":"textarea"},{"key":"peserta","label":"Peserta","type":"textarea"},{"key":"pembahasan","label":"Pembahasan","type":"textarea","required":true},{"key":"keputusan","label":"Keputusan","type":"textarea"},{"key":"tindak_lanjut","label":"Rencana tindak lanjut","type":"textarea"}]'
  ),
  (
    'Berita Acara & Kegiatan', 'Berita Acara Pelaksanaan Kegiatan', 'BA',
    'Berita acara resmi bahwa kegiatan telah dilaksanakan beserta hasilnya.',
$body$BERITA ACARA PELAKSANAAN KEGIATAN
Nomor: {{nomor_berita_acara}}

Pada hari ini {{hari}} tanggal {{tanggal_kegiatan}}, telah dilaksanakan kegiatan {{nama_kegiatan}} di {{tempat_kegiatan}}.

A. Pelaksanaan
Waktu: {{waktu}}
Jumlah peserta: {{jumlah_peserta}} orang
Penyelenggara: {{penyelenggara}}

B. Hasil Kegiatan
{{hasil}}

C. Keadaan dan Catatan
{{keadaan}}

Demikian berita acara ini dibuat dengan sebenar-benarnya.

Yang membuat berita acara,
{{nama_pembuat}} · {{jabatan_pembuat}}$body$,
    '[{"key":"nomor_berita_acara","label":"Nomor berita acara","type":"text"},{"key":"hari","label":"Hari","type":"text","placeholder":"Kamis"},{"key":"tanggal_kegiatan","label":"Tanggal kegiatan","type":"date","required":true},{"key":"nama_kegiatan","label":"Nama kegiatan","type":"text","required":true},{"key":"tempat_kegiatan","label":"Tempat kegiatan","type":"text"},{"key":"waktu","label":"Waktu","type":"text"},{"key":"jumlah_peserta","label":"Jumlah peserta","type":"number"},{"key":"penyelenggara","label":"Penyelenggara","type":"text"},{"key":"hasil","label":"Hasil kegiatan","type":"textarea"},{"key":"keadaan","label":"Keadaan dan catatan","type":"textarea"},{"key":"nama_pembuat","label":"Nama pembuat berita acara","type":"text"},{"key":"jabatan_pembuat","label":"Jabatan pembuat","type":"text"}]'
  ),
  (
    'Berita Acara & Kegiatan', 'Daftar Hadir Peserta Kegiatan', 'BA',
    'Lembar daftar hadir peserta kegiatan (nama, kelas, tanda tangan, keterangan).',
$body$DAFTAR HADIR PESERTA
Kegiatan: {{nama_kegiatan}}
Tanggal: {{tanggal_kegiatan}}
Tempat: {{tempat_kegiatan}}

{{daftar_peserta}}

Catatan: {{catatan}}$body$,
    '[{"key":"nama_kegiatan","label":"Nama kegiatan","type":"text","required":true},{"key":"tanggal_kegiatan","label":"Tanggal kegiatan","type":"date","required":true},{"key":"tempat_kegiatan","label":"Tempat kegiatan","type":"text"},{"key":"daftar_peserta","label":"Daftar peserta","type":"textarea","required":true,"placeholder":"Satu peserta per baris: No | Nama | Kelas"},{"key":"catatan","label":"Catatan","type":"textarea"}]'
  ),
  (
    'Surat Keluar', 'Surat Pemberitahuan Orang Tua/Wali', 'SR',
    'Pemberitahuan kegiatan kepada orang tua/wali beserta lembar persetujuan.',
$body$Dengan hormat,
Bapak/Ibu orang tua/wali peserta didik {{nama_siswa}} kelas {{kelas}},

Kami memberitahukan bahwa sekolah akan melaksanakan {{nama_kegiatan}} pada:
Tanggal: {{tanggal_kegiatan}}
Tempat: {{tempat_kegiatan}}
Waktu: {{waktu_kegiatan}}

Sehubungan dengan itu, kami memohon izin dan persetujuan Bapak/Ibu. Mohon mengisi bagian persetujuan berikut:
[ ] Setuju    [ ] Tidak setuju

Atas perhatian Bapak/Ibu, kami ucapkan terima kasih.
{{nama_sekolah}}$body$,
    '[{"key":"nama_siswa","label":"Nama siswa","type":"student","required":true},{"key":"kelas","label":"Kelas","type":"text"},{"key":"nama_kegiatan","label":"Nama kegiatan","type":"text","required":true},{"key":"tanggal_kegiatan","label":"Tanggal kegiatan","type":"date","required":true},{"key":"tempat_kegiatan","label":"Tempat kegiatan","type":"text"},{"key":"waktu_kegiatan","label":"Waktu kegiatan","type":"text"}]'
  ),
  (
    'Surat Keluar', 'Surat Izin Pelaksanaan Kegiatan', 'SR',
    'Permohonan izin kepada kepala sekolah untuk melaksanakan kegiatan.',
$body$Kepada Yth.
Kepala {{nama_sekolah}}
di tempat

Dengan hormat,
Sehubungan dengan pelaksanaan {{nama_kegiatan}} pada {{tanggal_kegiatan}} di {{tempat_kegiatan}}, kami memohon izin dan persetujuan Kepala Sekolah atas pelaksanaan kegiatan tersebut.

Rincian kegiatan: {{rincian}}
Anggaran: {{anggaran}}
Penanggung jawab: {{penanggung_jawab}}

Demikian permohonan izin ini kami sampaikan. Terima kasih.$body$,
    '[{"key":"nama_kegiatan","label":"Nama kegiatan","type":"text","required":true},{"key":"tanggal_kegiatan","label":"Tanggal kegiatan","type":"date","required":true},{"key":"tempat_kegiatan","label":"Tempat kegiatan","type":"text"},{"key":"rincian","label":"Rincian kegiatan","type":"textarea","required":true},{"key":"anggaran","label":"Anggaran","type":"text"},{"key":"penanggung_jawab","label":"Penanggung jawab","type":"text"}]'
  )
) as v(category_name, name, code, description, body, fields)
join public.sias_doc_categories c on c.name = v.category_name
where not exists (select 1 from public.sias_doc_templates t where t.name = v.name);
