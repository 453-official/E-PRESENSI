# Google Drive Sekolah — Panduan Penghubungan & Operasional

Arsip otomatis E-PRESENSI + galeri website ke satu folder Google Drive
sekolah (`SMP EMPAT LIMA 3 KEDUNGPRING`). Database Supabase tetap sumber
kebenaran; Drive adalah cermin arsip.

## Yang tercermin otomatis ke Drive

| Sumber | Folder Drive tujuan |
| --- | --- |
| Foto galeri website (per kategori galeri) | `Galeri Website/{kategori}/{tahun}/{subkategori}/` |
| Gambar/video berita website | `Galeri Website/Pengumuman & Agenda/{tahun}/{Berita\|Video Berita}/` |
| Lampiran dokumen SIAS | `SIAS/Lampiran/{tahun}/{kategori}/` (antrean oleh trigger DB + klien) |
| PDF/DOCX surat SIAS yang diunduh/diterbitkan | `SIAS/Dokumen Terbit/{tahun}/{kategori}/` |
| Dokumen program SIPROKS | `SIPROKS/Dokumen Program/{program}/{jenis}/` |
| Ekspor rekap Excel | `Presensi & Akademik/Ekspor Rekap/{YYYY-MM}/` |
| PDF kartu hasil cetak | `Presensi & Akademik/Ekspor Cetak/{YYYY-MM}/` |
| Cadangan data (tombol di Pengaturan → Sistem) | `Backup Sistem/{YYYY-MM-DD}/` |
| Berkas tak berkategori | `Lainnya/{PDF\|Excel\|Dokumen\|Gambar\|Video\|Umum}/` |

Foto siswa sengaja **tidak** dicerminkan otomatis (privasi). Piagam yang
dicetak lewat dialog cetak browser juga tidak terarsip (hasil cetak
browser tidak bisa ditangkap aplikasi).

## Langkah 1 — Buat kredensial OAuth Google (sekali, oleh admin sekolah)

1. Buka [Google Cloud Console](https://console.cloud.google.com/) → project
   sekolah (atau project baru). Aktifkan **Google Drive API**.
2. OAuth consent screen: pilih **Internal** bila sekolah memakai Google
   Workspace satu domain; bila akun Gmail biasa, pilih **External** dan
   tambahkan email admin sekolah sebagai test user sampai aplikasi
   diverifikasi (untuk pemakaian internal sekolah, mode testing cukup —
   consent berlaku 7 hari untuk refresh token test user; naikkan ke
   production bila perlu permanen).
3. Credentials → Create credentials → **OAuth client ID → Web application**:
   - Authorized redirect URI:
     `https://przyzadovuauxyzotrpn.supabase.co/functions/v1/google-drive?action=callback`
   - Authorized JavaScript origins:
     `https://453-official.github.io` dan `https://smp45-3kdp.web.id`
4. Salin **Client ID** dan **Client Secret**.

Scope yang diminta aplikasi hanya `drive.file` (+ userinfo email/profil):
aplikasi hanya menyentuh file/folder yang dibuatnya sendiri.

## Langkah 2 — Pasang backend di Supabase

```bash
# dari folder repo ep-src
npx supabase link --project-ref przyzadovuauxyzotrpn
npx supabase db push            # menjalankan migrasi 20261214000025_google_drive.sql
                                # (atau tempel isinya di SQL Editor bila db push tidak bisa)
openssl rand -hex 32            # simpan sebagai GOOGLE_TOKEN_ENC_KEY (jangan diubah lagi;
                                # menggantinya membuat koneksi tersimpan tak terbaca -> hubungkan ulang)
openssl rand -hex 32            # simpan sebagai DRIVE_WORKER_SECRET
npx supabase secrets set \
  GOOGLE_CLIENT_ID="<client-id>" \
  GOOGLE_CLIENT_SECRET="<client-secret>" \
  GOOGLE_TOKEN_ENC_KEY="<hasil-openssl-pertama>" \
  DRIVE_WORKER_SECRET="<hasil-openssl-kedua>" \
  GOOGLE_DRIVE_REDIRECT_URL="https://453-official.github.io/SiKANDA-45-3/admin/settings?tab=sistem"
npx supabase functions deploy google-drive
```

Verifikasi cepat: buka
`https://przyzadovuauxyzotrpn.supabase.co/functions/v1/google-drive`
harus menjawab JSON `Aksi ... tidak dikenal`/401, bukan `Fungsi belum
dikonfigurasi` / `GOOGLE_CLIENT_ID` error.

## Langkah 3 — Hubungkan dari aplikasi

1. Masuk sebagai **administrator** → **Pengaturan → Sistem**.
2. Kartu **Google Drive Sekolah** → **Hubungkan Google Drive Sekolah** →
   setujui dengan akun Google sekolah. Browser kembali ke aplikasi dengan
   status terhubung.
3. Klik **Buat / Periksa Struktur Folder** — seluruh pohon folder kategori
   dibuat di Drive.
4. Klik **Sinkronkan Sekarang** bila ada antrean; **Cadangkan Data ke
   Drive** untuk snapshot JSON keseluruhan.

Website sekolah tidak butuh env baru untuk antrean galeri — ia memakai
`EPRESENSI_SUPABASE_URL` + `EPRESENSI_SERVICE_ROLE_KEY` yang sudah ada
(untuk monitoring). Route `POST /api/admin/drive-mirror` khusus admin.

## Otomatisasi berkala (opsional, disarankan)

Worker hanya berjalan saat dipanggil. Agar antrean terkirim tanpa
menunggu tombol di aplikasi, buat **Cron Job** di Supabase Dashboard
(Integrations → Cron Jobs / atau pg_cron + pg_net) tiap 15 menit:

- URL: `https://przyzadovuauxyzotrpn.supabase.co/functions/v1/google-drive?action=process&limit=50`
- Method: POST, body `{}` atau `{"limit":50}`
- Header: `x-drive-worker-secret: <DRIVE_WORKER_SECRET>` dan
  `Authorization: Bearer <service_role key>` (salah satu cukup; tanpa
  keduanya endpoint menolak).

Tanpa cron pun tidak ada yang hilang: baris antrean tetap di
`drive_mirrors`, dan tombol **Sinkronkan Sekarang** di Pengaturan →
Sistem memprosesnya kapan saja.

## Keamanan & catatan

- Refresh token **terenkripsi AES-GCM** dan hanya bisa dibaca service_role
  (RLS menolak anon/authenticated). Jangan commit secret ke repo; ubah
  `GOOGLE_TOKEN_ENC_KEY` berarti wajib hubungkan ulang.
- Putuskan koneksi dari panel (token dicabut di Google juga) atau dari
  <https://myaccount.google.com/permissions>.
- Menghapus berkas di aplikasi **tidak** menghapus salinannya di Drive
  (arsip disengaja); hapus manual di Drive bila perlu. Sebaliknya
  menghapus file di Drive tidak memengaruhi aplikasi.
- Nama file di Drive memakai prefix tanggal + nama asli tersanitasi;
  nama siswa tidak dipakai sebagai nama file ekspor (nama file ekspor
  memakai rentang tanggal/nomor surat).
- Pemulihan data: unduh JSON dari `Backup Sistem/{tanggal}/`, lalu
  **Pengaturan → Sistem → Pulihkan** di aplikasi E-PRESENSI.

## Troubleshooting

| Gejala | Penyebab & tindakan |
| --- | --- |
| “Google Drive belum dikonfigurasi di server” | Secret `GOOGLE_CLIENT_ID/SECRET` belum disetel, atau Edge Function belum dideploy. Ulangi Langkah 2. |
| Redirect URI mismatch saat consent | Redirect URI di Google Cloud harus persis sama dengan yang di Langkah 1 (`.../functions/v1/google-drive?action=callback`). |
| Kembali ke aplikasi dengan `drive=error` | Buka Pengaturan → Sistem; pesan error dari server tampil di kartu Drive. Umumnya state kedaluwarsa (>10 menit) — klik Hubungkan lagi. |
| Antrean menumpuk status Gagal | Klik **Coba Lagi yang Gagal**, baca alasan di panel; bila “Google menolak refresh token”, hubungkan ulang. |
| Folder Drive tampil ganda | Cache `drive_folders` kosong sementara folder lama ditemukan via pencarian per nama+induk; folder duplikat hanya terjadi bila nama sama dibuat manual di root — gabungkan manual, cache akan menunjuk yang dipakai aplikasi. |
