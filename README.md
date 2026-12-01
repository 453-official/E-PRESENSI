# Presensi Digital — SMP EMPAT LIMA 3 KEDUNGPRING

Aplikasi presensi digital SMP EMPAT LIMA 3 KEDUNGPRING: React + TypeScript + Tailwind CSS + Supabase + PWA, mobile-first, zona waktu `Asia/Jakarta`.

Tahap 1 (fondasi, RLS, login) sudah teruji. Tahap 2 menambahkan scanner QR dan sinkronisasi antrean presensi dengan validasi backend. Tahap 3 menambahkan pengelolaan identitas sekolah, logo, dan profil administrator.

## 1. Menjalankan proyek

```bash
npm install
cp .env.example .env
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY dari dashboard Supabase
npm run dev
```

Perintah penting:

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan Vite |
| `npm run build` | Typecheck + build produksi + service worker PWA |
| `npm run typecheck` | Pemeriksaan TypeScript |
| `npm test` | Tes unit (zona waktu, validasi, antrean, aturan presensi, sinkronisasi) |
| `npm run test:sql` | Uji migrasi, constraint, RLS, dan RPC di PostgreSQL dalam-memory |
| `npm run check:rls` | Pemeriksaan statis: 10 tabel memiliki RLS |
| `npm run hash:admin -- "kata-sandi"` | Membuat hash bcrypt administrator di terminal |
| `npm run setup:supabase:db` | Menjalankan migrasi + bootstrap administrator ke project sungguhan (butuh kredensial lewat kartu rahasia) |
| `npm run setup:key` | Menulis anon/publishable key ke `.env` setelah divalidasi |
| `npm run deploy:create-teacher` | Deploy Edge Function pembuat akun guru (butuh `SUPABASE_PAT` dengan izin `edge_functions:write`) |
| `npm run apply:school-settings` | Menjalankan migrasi Tahap 3 ke project sungguhan (butuh connection string atau kata sandi database lewat kartu rahasia) |
| `npm run icons` | Membuat ikon PWA PNG (tidak bergantung library) |

Project yang sudah disiapkan: `https://murcpzbqsoptjnbkuzky.supabase.co` (perhatikan `.supabase.co`, bukan `.supabase.com`).

Alamat web publik: https://lordboymobile-design.github.io/ — repository `lordboymobile-design.github.io` melayani hasil build dari cabang `gh-pages`. Untuk memperbarui: jalankan `npm run build` (base `/`), lalu `npm run deploy:pages` dengan `GITHUB_TOKEN` (classic PAT, scope `repo`) lewat kartu rahasia.

### 1.1 Mengakses dari HP dan desktop

`vite.config.ts` mengikat server ke `0.0.0.0`, jadi tiga jalur berikut tersedia:

| Perangkat | Alamat | Catatan |
| --- | --- | --- |
| Desktop di komputer ini | `http://localhost:5173/` | Kamera diizinkan (localhost dianggap aman). |
| HP satu Wi-Fi | `http://192.168.1.28:5173/` | Ganti IP sesuai alamat LAN komputer. Jika tidak bisa, izinkan port 5173 di Windows Firewall. **Kamera tidak aktif** karena HTTP bukan localhost. |
| HP lewat HTTPS sementara | alamat `*.trycloudflare.com` dari cloudflared | Kamera aktif karena HTTPS. URL berubah setiap kali tunnel dijalankan. |
| HP/desktop mana saja (produksi) | `https://lordboymobile-design.github.io/` | HTTPS permanen. Perlu `GITHUB_TOKEN` saat deploy. |

Menjalankan tunnel HTTPS sementara (cloudflared sudah terpasang):

```powershell
& 'C:\Program Files (x86)\cloudflared\cloudflared.exe' tunnel --url http://127.0.0.1:5173 --no-autoupdate
```

Salin alamat `https://....trycloudflare.com` yang muncul di log, lalu buka di HP. `vite.config.ts` sudah mengizinkan host `*.trycloudflare.com`.

Deploy permanen ke GitHub Pages:

```powershell
$env:GITHUB_TOKEN = '...'   # classic PAT, scope repo (jangan disimpan di repo)
npm run build
npm run deploy:pages
```

Aplikasi bisa dipasang seperti aplikasi native: di Chrome/Edge desktop pilih **Install app** dari menu browser; di Chrome Android/Safari iOS pilih **Add to Home Screen**. Ikon PWA dan service worker sudah disertakan, sehingga tetap bisa dibuka offline setelah pertama kali dimuat.

## 2. Supabase

Lihat panduan lengkap di [`supabase/README.md`](supabase/README.md).

Ringkasannya:

1. Jalankan `supabase/migrations/20261129000001_foundation.sql`.
2. Jalankan `supabase/migrations/20261129000002_policies_rpc.sql`.
3. Jalankan `supabase/migrations/20261129000003_school_settings.sql` (tabel identitas sekolah + bucket logo).
4. Administrator sungguhan sudah dibuat melalui Auth Admin API; template SQL hanya artefak historis.
5. Matikan *public sign up* di Supabase → Authentication → Providers → Email (sudah dimatikan).
6. Isi `.env` dengan Project URL dan anon/public key. **Jangan** memakai `service_role` key di frontend.
7. Deploy `supabase/functions/create-teacher` agar administrator dapat membuat akun guru yang dikenal Auth. Kunci `service_role` hanya dipakai Edge Function di server.

## 3. Struktur folder

```
.
├── public/                     # ikon PWA, favicon
├── scripts/
│   ├── generate-admin-hash.mjs # hash bcrypt administrator
│   ├── generate-icons.py       # generator ikon PNG
│   ├── check-rls.mjs           # pemeriksaan statis RLS
│   ├── test-sql.mjs            # uji SQL di PGlite
│   ├── setup-supabase-db.mjs   # migrasi + bootstrap ke project sungguhan
│   ├── deploy-create-teacher.mjs # deploy Edge Function akun guru
│   └── write-anon-key.mjs      # validasi + penulisan anon/publishable key
├── supabase/
│   ├── migrations/
│   │   ├── 20261129000001_foundation.sql
│   │   ├── 20261129000002_policies_rpc.sql
│   │   └── 20261129000003_school_settings.sql
│   ├── functions/create-teacher/index.ts
│   ├── bootstrap-admin.sql.template
│   └── README.md
└── src/
    ├── main.tsx, App.tsx, index.css
    ├── components/             # layout admin/guru, route guard, UI dasar
    ├── hooks/                  # sesi/auth, identitas sekolah, status online, auto-sync
    ├── lib/
    │   ├── api.ts              # query/mutasi Supabase + invoke Edge Function
    │   ├── attendance.ts       # validasi kartu, jadwal, duplikat, input presensi
    │   ├── device.ts / env.ts / supabase.ts / school.ts
    │   ├── time.ts             # helper Asia/Jakarta
    │   ├── validation.ts
    │   ├── types.ts
    │   ├── offline/db.ts       # IndexedDB antrean presensi
    │   └── offline/sync.ts     # pengirim antrean ke Supabase
    ├── pages/
    │   ├── admin/              # 11 halaman administrator
    │   └── teacher/            # 5 halaman guru
    └── tests/                  # tes unit Vitest
```

## 4. Tabel dan relasi

| Tabel | Relasi utama |
| --- | --- |
| `academic_years` | Induk bagi `classes` dan `attendance_schedules` |
| `profiles` | `id` → `auth.users.id`; dijadikan wali kelas, pembuat presensi, actor audit |
| `classes` | `academic_year_id` → `academic_years`; `homeroom_teacher_id` → `profiles` |
| `students` | `class_id` → `classes` |
| `student_qr_codes` | `student_id` → `students` (satu kartu aktif per siswa) |
| `attendance_schedules` | `academic_year_id` → `academic_years`; `class_id` → `classes` |
| `attendance_records` | `student_id` → `students`; `schedule_id` → jadwal; `qr_code_id` → kartu QR; `device_id` → `devices`; `created_by` → `profiles` |
| `devices` | `registered_to` → `profiles` |
| `attendance_audit_logs` | `actor_id` → `profiles`; mencatat perubahan pada presensi dan kartu QR |
| `school_settings` | Baris tunggal `main`; `updated_by` → `profiles`; identitas sekolah dan jalur logo |

Constraint penting: NIS/NISN unik, payload QR unik, satu tahun pelajaran aktif, satu QR aktif per siswa, satu catatan per siswa per jadwal per sesi, status terlambat dihitung database dalam zona WIB, dan identitas sekolah hanya satu baris.

## 5. Kebijakan RLS

- Semua 10 tabel: RLS aktif. `anon` hanya diberi `select` pada `school_settings` agar halaman login dapat menampilkan identitas sekolah.
- `administrator`: penuh pada data master, presensi, perangkat, log audit, identitas sekolah, dan objek logo.
- `teacher`: baca siswa aktif, kelas, tahun pelajaran, jadwal, QR, perangkat aktif, catatan presensi, dan identitas sekolah; **insert** catatan hanya dengan `created_by = auth.uid()`; tidak dapat mengubah data master atau membaca log audit.
- `profiles`: pengguna membaca profil aktif/profilnya sendiri dan mengubah nama/teleponnya sendiri; perubahan role/status diri sendiri diblokir trigger. Email profil mengikuti email Auth yang sudah dikonfirmasi.
- `attendance_audit_logs`: hanya administrator yang dapat membaca; ditulis trigger `SECURITY DEFINER`.
- Storage: bucket `school-assets` publik untuk dibaca, tetapi hanya administrator yang dapat mengganti/menghapus `logo/current`.

## 6. Autentikasi

- Supabase Auth email/password; pendaftaran publik dimatikan.
- Dua peran: `administrator`, `teacher`.
- Administrator pertama: hash bcrypt dibuat di terminal, SQL dijalankan di SQL Editor Supabase. Kata sandi tidak pernah masuk kode frontend.
- Guru dibuat oleh administrator lewat Edge Function `create-teacher` (Auth Admin API di server); status diubah lewat RPC `set_teacher_active` (juga memblokir login di Auth).
- RPC lama `create_teacher_account` hanya disimpan sebagai artefak migrasi dan **tidak dipakai frontend**, karena penyisipan langsung ke `auth.users` tidak dikenal layanan Auth pada project ini.
- Tidak ada `service_role` key di browser; kata sandi guru hanya dikirim sekali lewat HTTPS saat pembuatan akun dan tidak disimpan/log di repo.
- Halaman **Profil Administrator** mengubah nama/telepon, email (mengikuti konfirmasi Supabase Auth), dan kata sandi dengan verifikasi kata sandi saat ini. Kata sandi baru tidak pernah ditulis ke repo.

## 7. PWA dan offline

- Manifest + service worker Workbox (app shell di-precache).
- IndexedDB `presensi-digital-smp-45-3`, store `pending_attendance` dan `sync_state`.
- Deteksi online/offline dengan event `online`/`offline`.
- Scanner kamera memakai `@zxing/browser` (QR + barcode 1D); kartu divalidasi terhadap QR aktif, siswa aktif, jadwal kelas, dan duplikat presensi.
- Kamera otomatis aktif saat halaman **Guru → Scanner QR** atau **Presensi Masuk/Pulang** (admin) dibuka, lalu memindai QR **dan barcode 1D** terus-menerus tanpa menekan tombol untuk tiap kartu. Barcode yang berisi NIS/NISN juga dikenal lewat kartu aktif siswa. Pilihan kamera belakang/depan (webcam di laptop), tombol senter bila didukung, indikator kamera aktif, dan pesan izin/HTTPS yang jelas tersedia. Komponen bersama ada di `src/components/QrScanner.tsx`; logika presensinya di `src/hooks/useQrAttendance.ts`.
- Duplikat dicegah berlapis: jeda pemindaian yang sama, pengecekan data di database, pemeriksaan antrean IndexedDB untuk siswa/sesi/hari yang sama, dan unique index database saat dua perangkat memindai bersamaan. Antrean offline dikirim otomatis saat koneksi kembali (juga di panel administrator).
- Kartu **Jadwal sesi ini / Catatan terekam / Terlambat** adalah hitungan data sungguhan di database, bukan nilai yang dibuat otomatis. Agar terisi: isi **Tahun Pelajaran** (aktif) dan **Data Kelas**, masukkan siswa ke kelas, lalu buat jadwal lewat formulir di halaman Presensi Masuk/Pulang. **Catatan terekam** bertambah setelah kartu dipindai dan langsung disegarkan; **Terlambat** hanya muncul jika jadwal memiliki `late_threshold_at` dan database menghitung status `late` (WIB). Tanpa jadwal, presensi tetap tercatat sebagai `present`.
- Saat online, presensi langsung ditulis ke `attendance_records`. Saat offline, entri masuk IndexedDB.
- Antrean dikirim otomatis saat koneksi kembali dan juga bisa dikirim manual dari halaman Sinkronisasi. Entri sukses/duplikat dihapus; entri gagal tetap disimpan dengan alasan dan jumlah percobaan (maksimal 5).

## 8. Template & cetak kartu

Halaman **Kartu QR Code** menyediakan template kartu yang bisa dikustom sepenuhnya:

- **Ukuran & orientasi**: preset kartu ID (85,6 × 54 mm), kartu kecil (70 × 45 mm), kartu besar (100 × 65 mm), atau ukuran sendiri dalam mm; orientasi potret/lanskap.
- **Teks**: judul, nama sekolah, teks bawah, dan label QR bisa diubah; variabel `{school}`, `{name}`, `{nis}`, `{nisn}`, `{class}`, `{date}` diganti otomatis. Tiap elemen (logo, nama, NIS, NISN, kelas, payload QR) bisa ditampilkan atau disembunyikan.
- **Warna & background**: warna polos, gradasi dua warna, atau **gambar yang dipilih dari perangkat** (JPG/PNG/WebP/GIF, otomatis dikompresi ke data URL agar tersimpan di perangkat). Gambar bisa diatur caranya mengisi kartu (*crop* / sesuai / regangkan) dan tingkat ketajamannya; warna dasar tetap dipakai bila gambar transparan.
- **Font & tipografi**: 18 pilihan font sistem yang dikelompokkan jadi Sans-serif, Serif, Monospace, Display, dan Khusus (mis. Segoe UI, Verdana, Tahoma, Calibri, Century Gothic, Georgia, Garamond, Palatino, Consolas, Trebuchet, Comic Sans, Impact). Ada juga opsi **Font sendiri…** untuk menulis stack font yang terpasang di perangkat; hasilnya dibersihkan agar aman. Bagian **Font per elemen teks** memungkinkan nama sekolah, judul, nama siswa, NIS, NISN, kelas, label kode, payload, teks bawah, dan tiga teks tambahan masing-masing memakai **font dan warna huruf** berbeda (color picker + kode hex). Warna lama otomatis diwariskan ke tiap elemen. Ukuran judul, nama, detail, dan kode bisa diatur; tingkat koreksi QR (`L`/`M`/`Q`/`H`). Semua font memakai font lokal perangkat agar pratinjau, cetak, dan mode offline tetap konsisten tanpa unduhan.
- **Teks adaptif & tanggal**: ukuran huruf diperkecil otomatis dan teks dibungkus mengikuti ukuran kartu, orientasi, ruang kode, serta jumlah elemen yang ditampilkan. Tidak ada pemotongan dengan elipsis, sehingga semua huruf tetap tampil. Tersedia **tanggal mulai** dan **tanggal berakhir** dengan enam format (`YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`, `DD MMM YYYY`, `MMMM YYYY`, lengkap) serta variabel `{startDate}`, `{start}`, `{endDate}`, `{end}` yang bisa dipakai di teks mana pun. Tiga **teks tambahan** bisa diaktifkan dan diberi font sendiri.
- **Kode QR/barcode**: bisa **diaktifkan atau dinonaktifkan**. Posisinya bisa **Otomatis** (kartu lanskap → kanan, kartu potret → bawah) atau dipilih manual: kiri/kanan/atas/bawah. Ukuran **Otomatis** dihitung dari area tengah kartu setelah header/judul/footer dihitung, jadi kode tidak mendominasi kartu potret. Mode **Manual** benar-benar memakai ukuran yang dimasukkan (16 px sampai batas maksimal yang ditampilkan di UI); batasnya dihitung ulang saat kartu, posisi, atau teks berubah. Pratinjau dan cetak memakai satu perhitungan yang sama. Barcode memakai Code 128 berisi NIS/NISN dan tetap dikenal scanner. Saat kode dimatikan, ruangnya dikembalikan sepenuhnya untuk teks.
- **Format cetak**: kertas A4/F4/Letter, orientasi halaman, jumlah kartu per halaman (1/2/4/6/8/9/12), margin, jarak antar kartu, dan garis potong. Kartu otomatis diperkecil bila jumlah per halaman tidak muat.
- **Lainnya**: pilih kartu aktif mana yang ikut dicetak, pratinjau langsung, dan pengaturan tersimpan di `localStorage` perangkat (tombol **Kembalikan bawaan** mengembalikan nilai default).

Cetak lewat tombol **Cetak N kartu** lalu pilih kertas sesuai template di dialog browser. Lembar cetak dibuat sebagai portal tersendiri, sehingga hanya kartu yang tampil saat `window.print()`. Nama sekolah dan logo diambil dari halaman **Pengaturan**.

Struktur kode: `src/lib/cardTemplate.ts` (model, normalisasi, helper ukuran/halaman/kode), `src/lib/cardImage.ts` (kompresi gambar dari perangkat), `src/hooks/useCardTemplate.ts` (persistensi), `src/components/StudentCard.tsx` (satu kartu), `src/components/CardBarcode.tsx` (Code 128), dan `src/components/CardPrintSheet.tsx` (lembar cetak).

## 9. Impor data siswa

Halaman **Data Siswa** mendukung impor berkas dari perangkat:

- **Format**: `.csv` atau `.tsv` (dari Excel/Google Sheets: Simpan sebagai CSV). Pemisah koma, titik koma, tab, atau pipa dideteksi otomatis; kutip ganda dan BOM didukung.
- **Kolom**: wajib `NIS` dan `Nama`. Opsional `NISN`, `Kelas`, `Jenis Kelamin` (`L/P`), `Tanggal Lahir` (`YYYY-MM-DD` atau `DD/MM/YYYY`), dan `Status` (`Aktif/Nonaktif`). Judul kolom Indonesia/Inggris dikenali.
- **Pratinjau**: baris divalidasi sebelum disimpan. Duplikat NIS/NISN di berkas, format tidak valid, dan NIS/NISN yang sudah ada di database ditandai. Kelas yang tidak ditemukan dikosongkan dengan peringatan.
- **Pembaruan**: centang “Perbarui siswa yang sudah ada…” untuk memperbarui data bila NIS/NISN cocok. Tanpa centang, baris cocok dilewati.
- **Batas**: maksimal 2 MB / 2000 baris per berkas. Simpan dilakukan bertahap; galat satu baris tidak menggagalkan seluruh impor.

## 10. Status dan batas tahap ini

- Ketiga migrasi **sudah dijalankan** di project `murcpzbqsoptjnbkuzky`. Verifikasi langsung di database sungguhan: 10/10 tabel ber-RLS, 36 kebijakan publik, 4 kebijakan Storage, bucket `school-assets` publik (batas 2 MiB), dan trigger sinkronisasi email Auth aktif. Tabel `school_settings` sengaja masih kosong sampai administrator mengisi data resmi sekolah.
- `.env` sudah berisi Project URL dan publishable key yang telah divalidasi ke Auth API Supabase.
- Administrator dibuat melalui Auth Admin API (bukan hanya `auth.users`) agar dikenal oleh layanan Auth; akun lama yang tidak dikenal Auth sudah dinonaktifkan.
- *Allow new users to sign up* sudah dimatikan di dashboard Supabase.
- Login end-to-end ke API Supabase sungguhan sudah diuji: HTTP 200, token diterima, dan RLS mengembalikan profil `administrator`.
- Tahap 2, kode Tahap 3, template kartu, dan impor data siswa sudah lolos `npm run typecheck`, `npm test` (43 tes), `npm run build`, `npm run check:rls`, dan `npm run test:sql`.
- Function `create-teacher` sudah aktif di project sungguhan dengan kode dari `supabase/functions/create-teacher/index.ts`. Verifikasi endpoint: panggilan tanpa JWT ditolak 401 `Autentikasi diperlukan`, dan JWT tidak valid ditolak 401 `Invalid JWT`. Selanjutnya administrator bisa memakai halaman Data Guru untuk membuat akun guru sungguhan. PAT tidak pernah disimpan; deploy otomatis tidak dipakai karena token tidak memiliki izin `edge_functions:write`.
- Tahap 3 sudah tersedia di kode: halaman **Pengaturan** mengedit nama/NPSN/alamat/kontak/website dan mengganti atau menghapus logo; halaman **Profil Administrator** mengubah nama, telepon, email, dan kata sandi. Nama sekolah dan logo tampil di login serta kedua panel setelah pengaturan disimpan.
- NPSN, alamat, logo, dan data siswa/guru asli tidak diisi atau dikarang. Isi melalui halaman **Pengaturan**; akun guru sungguhan dibuat administrator dari halaman **Data Guru**.
- Kamera hanya dapat dipakai di HTTPS/localhost dan memerlukan izin browser. Pengujian scan kartu sungguhan menunggu kartu QR dan siswa sungguhan dari sekolah.
