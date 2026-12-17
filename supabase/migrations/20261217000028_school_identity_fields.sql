-- ===== Identitas resmi sekolah sebagai data terstruktur =====
-- Aditif: NSS, NDS, NIS, dan akreditasi disimpan di school_settings
-- (Data Sekolah), bukan hanya sebagai teks baris kop.
-- Baris kop otomatis disusun dari data ini; doc_header_identity tetap
-- tersedia sebagai penimpa tampilan bila diisi manual.

alter table public.school_settings
  add column if not exists nss text,
  add column if not exists nds text,
  add column if not exists nis_number text,
  add column if not exists accreditation text;

update public.school_settings
set school_name = 'SMP Empat Lima 3 Kedungpring',
    nss = '202050713123',
    nds = '2005251305',
    nis_number = '201230',
    npsn = '20549008',
    accreditation = 'TERAKREDITASI',
    address = 'Desa Majenang, Kec. Kedungpring, Kab. Lamongan, Jawa Timur 62272',
    phone = '0819 7323 0501',
    email = 'smpempatlima3mj.kdp@gmail.com',
    website = 'https://smp.45-3kdp.web.id',
    doc_header_identity = ''
where id = 'main';
