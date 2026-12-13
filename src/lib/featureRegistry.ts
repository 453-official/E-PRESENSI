/**
 * Feature registry ekosistem visual editor (Master Prompt V2, kriteria AC).
 * Status jujur: fitur tidak diklaim selesai sebelum berfungsi dan teruji.
 */
export type StudioFeatureStatus =
  | 'planned'
  | 'in-development'
  | 'implemented'
  | 'tested'
  | 'passed'
  | 'failed'
  | 'deferred'
  | 'unsupported';

export interface StudioFeature {
  id: string;
  phase: number;
  title: string;
  status: StudioFeatureStatus;
  note?: string;
}

export const STUDIO_FEATURES: StudioFeature[] = [
  // Fase 1 — Core editor engine
  { id: 'canvas-unified', phase: 1, title: 'Satu kanvas editor kartu (Depan/Belakang)', status: 'passed' },
  { id: 'object-move-resize-rotate', phase: 1, title: 'Geser, ubah ukuran, putar objek', status: 'passed' },
  { id: 'card-rotation', phase: 1, title: 'Rotasi seluruh kartu 90/180/270 derajat', status: 'passed' },
  { id: 'flip-horizontal-vertical', phase: 1, title: 'Balik horizontal/vertikal per objek', status: 'tested', note: 'Foto, teks bebas, bentuk, gambar' },
  { id: 'logo-transform', phase: 1, title: 'Logo sekolah dapat digeser, diubah ukuran & diputar', status: 'tested' },
  { id: 'layer-group-view', phase: 1, title: 'Tampilan grup objek pada panel layer (editor)', status: 'tested', note: 'Grup objek desain bisa dilipat; aktif/mati. Bukan kelompok siswa/kegiatan' },
  { id: 'photo-shapes-varied', phase: 1, title: 'Variasi bentuk pas foto (arch, segi enam, berlian)', status: 'tested' },
  { id: 'emoji-stickers', phase: 3, title: 'Emoji & stiker dari tab Tambah', status: 'tested', note: '24 emoji -> teks bebas yang bisa diatur' },
  { id: 'activity-time-view', phase: 1, title: 'Waktu mulai & akhir kegiatan pada kartu', status: 'tested', note: '{startDateTime}/{endDateTime}' },
  { id: 'reset-transformation', phase: 1, title: 'Atur ulang rotasi & balik objek', status: 'tested' },
  { id: 'clipboard-objects', phase: 1, title: 'Salin/potong/tempel/duplikat objek (Ctrl+C/X/V/D)', status: 'tested', note: 'Teks bebas, bentuk, gambar, goresan' },
  { id: 'select-all', phase: 1, title: 'Pilih semua objek (Ctrl+A)', status: 'tested' },
  { id: 'marquee-selection', phase: 1, title: 'Seleksi area (marquee)', status: 'tested', note: 'Alat Pilih area; Shift+seret menambah seleksi' },
  { id: 'align-distribute', phase: 1, title: 'Ratakan & sebarkan objek', status: 'passed' },
  { id: 'layer-panel', phase: 1, title: 'Panel layer: tampil/sembunyi, kunci, urutan', status: 'passed', note: 'Urutan naik/turun saat ini per jenis objek' },
  { id: 'layer-search-filter', phase: 1, title: 'Pencarian & filter layer', status: 'tested' },
  { id: 'cross-type-zorder', phase: 1, title: 'Urutan layer lintas jenis objek (z-order terpadu)', status: 'tested', note: 'Objek bebas (teks/gambar/bentuk/goresan); elemen tetap berurutan bawaan' },
  { id: 'group-ungroup', phase: 1, title: 'Grup & lepas grup objek', status: 'tested', note: 'Ctrl+G / Ctrl+Shift+G; klik anggota memilih seluruh grup' },
  { id: 'student-group-picker-view', phase: 6, title: 'Tampilan kelompok siswa pada pemilih kartu', status: 'tested', note: 'Dropdown kelompok siswa + seksi kelompok yang bisa dilipat; anggota ganda tampil di tiap kelompoknya' },
  { id: 'student-group-layer-view', phase: 6, title: 'View kelompok siswa di dalam panel Layer editor', status: 'tested', note: 'Seksi Kelompok Siswa di panel Layer: pakai kelompok untuk cetak, anggota bisa dibuka' },
  { id: 'group-text-variables', phase: 6, title: 'Teks kelompok pada kartu lewat variabel {group}', status: 'tested', note: '{group}/{groupName}, {groupDescription}, {groupCount} terisi otomatis per kelompok; nama/keterangan kelompok bisa diubah sekali untuk semua anggota' },
  { id: 'blend-modes-objects', phase: 2, title: 'Mode campuran (blend) objek ala Photopea/Figma', status: 'tested', note: 'Multiply s/d Luminosity untuk foto, teks bebas, bentuk, gambar, jalur' },
  { id: 'page-thumbnails', phase: 8, title: 'Thumbnail halaman Depan/Belakang di header editor', status: 'passed', note: 'Klik thumbnail untuk pindah halaman; dialog cetak mengikuti sisi yang dipilih editor' },
  { id: 'bar-chart-element', phase: 3, title: 'Elemen diagram batang ala Visme/Piktochart', status: 'passed', note: 'Batang + sumbu + label terpilih sebagai satu kelompok dari tab Tambah' },
  { id: 'activity-group-view', phase: 6, title: 'Tampilan kelompok kegiatan (peserta & presensi)', status: 'tested', note: 'Seksi per kelompok yang bisa dilipat, filter kelompok, ganti nama kelompok sekaligus' },
  { id: 'history-undo-redo', phase: 1, title: 'Undo/redo 50 langkah', status: 'passed' },
  { id: 'history-timeline', phase: 1, title: 'Timeline riwayat & checkpoint bernama', status: 'tested', note: 'Checkpoint di localStorage + lompatan ke langkah undo' },
  { id: 'autosave-recovery', phase: 1, title: 'Autosave & pemulihan sesi editor', status: 'implemented', note: 'Template tersimpan lokal di perangkat' },
  { id: 'front-back-mode', phase: 1, title: 'Mode Depan/Belakang di editor', status: 'passed' },
  { id: 'theme-import-device', phase: 1, title: 'Tema latar dari perangkat (depan & belakang)', status: 'passed' },

  // Fase 2 — Image & background studio
  { id: 'image-import', phase: 2, title: 'Impor gambar: berkas, drag-drop, paste', status: 'passed', note: 'Transparansi PNG/GIF dipertahankan (tanpa latar putih)' },
  { id: 'image-adjustments-photo', phase: 2, title: 'Penyesuaian pas foto (terang/kontras/saturasi/blur/abu/opasitas/crop)', status: 'implemented' },
  { id: 'image-filters', phase: 2, title: 'Filter & penyesuaian gambar objek', status: 'tested', note: 'Preset + slider CSS; posterize/threshold via SVG pada kartu' },
  { id: 'background-lab-manual', phase: 2, title: 'Background Lab manual (kunci warna/pipet/kuas)', status: 'tested', note: 'Mask alfa benar (CSS mask); pratinjau checkerboard; AI tetap deferred' },
  { id: 'background-lab-ai', phase: 2, title: 'Background Lab AI (segmentasi otomatis)', status: 'deferred', note: 'Butuh layanan pemrosesan; wajib fallback lokal' },
  { id: 'image-retouching', phase: 2, title: 'Retouching (mata merah, kulit, tajam, noise)', status: 'tested', note: 'Mata merah/kulit/tajam/noise + kuas terang/gelap/blur/tajam/klona/sembuhkan' },
  { id: 'masking', phase: 2, title: 'Masking non-destruktif', status: 'tested', note: 'Mask grayscale per objek gambar; gambar asli utuh' },

  // Fase 3 — Vector & typography
  { id: 'vector-shapes-basic', phase: 3, title: 'Bentuk vektor (persegi s/d balon teks)', status: 'tested', note: '13 jenis; poligon/bintang dengan jumlah sisi diatur' },
  { id: 'pen-bezier', phase: 3, title: 'Pen/Bezier & node editing', status: 'tested', note: 'Pena bebas + gagang Bezier per simpul + simpul seret/numerik' },
  { id: 'path-operations', phase: 3, title: 'Operasi path (gabung, balik, sederhanakan, tutup)', status: 'tested', note: 'Gabung, boolean union/irisan/potongan, balik, sederhanakan, tutup/buka' },
  { id: 'typography-basic', phase: 3, title: 'Tipografi dasar (font, ukuran, warna, rotasi, offset)', status: 'passed', note: 'Pemilih font ala Canva: nama tampil dalam fontnya, pencarian, kelompok; bilah B/I/U/AA, perataan ikon, geser ukuran' },
  { id: 'text-effects', phase: 3, title: 'Efek teks (bayangan, outline, latar, coret, vertikal)', status: 'tested', note: 'Teks bebas; teks bawaan & gradasi/warp belum' },
  { id: 'font-import', phase: 3, title: 'Impor font khusus', status: 'implemented', note: 'WOFF/WOFF2/TTF/OTF maks 1,5 MB dari panel kartu' },

  // Fase 4 — Visual design system
  { id: 'effects-lab', phase: 4, title: 'Effects & Filters Lab', status: 'tested', note: 'Bayangan & pendaran + preset efek per objek; tumpukan efek belum' },
  { id: 'color-gradient-studio', phase: 4, title: 'Color & Gradient Studio', status: 'tested', note: 'Preset gradasi 2-6 warna, editor daftar warna, sudut, harmoni, palet, kontras + simulasi buta warna' },
  { id: 'background-patterns', phase: 4, title: 'Pola latar kartu (titik, garis, kotak, kisi, gelombang, belah ketupat)', status: 'tested', note: 'Warna & ketebalan pola dapat diatur; 12 preset potret gradasi+pola' },
  { id: 'asset-library', phase: 4, title: 'Pustaka aset & template buatan pengguna', status: 'implemented', note: 'Tab Aset: template, model, siswa, kelompok' },
  { id: 'smart-objects', phase: 4, title: 'Smart object & komponen terhubung', status: 'tested', note: 'Aset gambar tertaut terbarui serentak; komponen teks/bentuk belum' },
  { id: 'multi-artboard', phase: 4, title: 'Multi-artboard', status: 'planned', note: 'Sistem model/preset host menjadi pengganti sementara' },

  // Fase 5 — AI design lab
  { id: 'ai-image-tools', phase: 5, title: 'AI image tools (enhance, upscale, denoise)', status: 'deferred', note: 'Opsional; tidak boleh menyentuh data dinamis/QR' },
  { id: 'ai-design-assistant', phase: 5, title: 'AI design assistant', status: 'deferred' },
  { id: 'local-design-assistant', phase: 5, title: 'Asisten desain lokal (cek batas, tabrakan, keterbacaan)', status: 'tested', note: 'Heuristik di perangkat; AI generatif tetap deferred' },

  // Fase 6 — Document & data studio
  { id: 'qr-barcode', phase: 6, title: 'QR (logo overlay) & barcode multi-format', status: 'passed', note: 'Code128/39, EAN13/8, UPC, CODE93, Codabar' },
  { id: 'geofence-scan', phase: 6, title: 'Geofence presensi scan', status: 'tested', note: 'Titik + radius sekolah; hanya jalur scan QR' },
  { id: 'excel-export-recap', phase: 6, title: 'Ekspor Excel rekap presensi', status: 'tested', note: 'Rekap per siswa + detail catatan' },
  { id: 'schedule-conflicts', phase: 6, title: 'Deteksi bentrok jadwal ujian & penugasan mengajar', status: 'tested' },
  { id: 'production-wizard', phase: 6, title: 'Wizard produksi massal kartu', status: 'tested', note: 'Template → siswa → pratinjau cetak' },
  { id: 'template-share-link', phase: 4, title: 'Berbagi template lewat tautan', status: 'tested', note: 'Kode diff base64url dari bawaan; template besar diarahkan ke JSON' },
  { id: 'public-widget', phase: 6, title: 'Widget statistik publik website sekolah', status: 'deferred', note: 'Dinonaktifkan: statistik kehadiran tidak untuk publik' },
  { id: 'admin-activity-log', phase: 8, title: 'Log aktivitas admin', status: 'tested', note: 'Identitas, logo, impor, guru, sertifikat, cadangan' },
  { id: 'bulk-teacher-import', phase: 6, title: 'Impor massal akun guru', status: 'tested', note: 'CSV/TSV/Excel via edge function per baris' },
  { id: 'backup-restore', phase: 8, title: 'Cadangan & pemulihan data', status: 'tested', note: 'JSON seluruh koleksi + template; berkas Storage tidak ikut' },
  { id: 'narrative-report', phase: 6, title: 'Ringkasan naratif rekap', status: 'tested', note: 'Teks laporan lokal dari data rekap' },
  { id: 'template-sync', phase: 8, title: 'Sinkronisasi template antar perangkat', status: 'tested', note: 'Kartu & piagam via synced_templates (92→97 RLS)' },
  { id: 'gallery-scan', phase: 6, title: 'Scan QR dari gambar galeri', status: 'tested', note: 'ZXing decodeFromImageElement di Scanner' },
  { id: 'cert-batch-print', phase: 6, title: 'Cetak piagam massal sekelas', status: 'tested', note: 'Nomor urut berurutan per batch' },
  { id: 'dashboard-agenda', phase: 6, title: 'Agenda ujian terdekat di Dashboard', status: 'tested' },
  { id: 'teacher-queue-widget', phase: 6, title: 'Widget antrean offline di Beranda guru', status: 'tested', note: 'Jumlah menunggu + sinkron terakhir' },
  { id: 'pwa-shortcuts', phase: 8, title: 'Shortcut PWA layar utama', status: 'tested', note: 'Presensi Masuk, Scanner, Rekap dari ikon aplikasi' },
  { id: 'student-portal-monitoring', phase: 6, title: 'Monitoring siswa lewat portal website', status: 'tested', note: 'portal_email + view kehadiran/nilai/sertifikat/kegiatan; siswa tanpa akun E-PRESENSI' },
  { id: 'sias-hub', phase: 6, title: 'SIAS: hub administrasi sekolah', status: 'tested', note: 'Ringkasan, Buku Induk, Kepegawaian, Surat' },
  { id: 'sias-buku-induk', phase: 6, title: 'SIAS: Buku Induk & mutasi siswa', status: 'tested', note: 'Status aktif ikut mutasi' },
  { id: 'sias-kepegawaian', phase: 6, title: 'SIAS: Kepegawaian / PTK', status: 'tested' },
  { id: 'sias-surat', phase: 6, title: 'SIAS: Surat-menyurat & arsip', status: 'tested', note: 'Nomor otomatis per arah' },
  { id: 'sias-inventaris', phase: 6, title: 'SIAS: Inventaris sarpras', status: 'tested', note: 'Aset, jumlah, kondisi, lokasi' },
  { id: 'sias-agenda', phase: 6, title: 'SIAS: Agenda & kalender akademik', status: 'tested' },
  { id: 'sias-pengumuman', phase: 6, title: 'SIAS: Pengumuman internal', status: 'tested' },
  { id: 'staff-categories-access', phase: 8, title: 'Kategori akun guru/tendik & menu per akses', status: 'tested', note: 'profiles.staff_category + extra_duties; Studio selalu tampil untuk staf berakses admin' },
  { id: 'portal-auto-session', phase: 8, title: 'Masuk otomatis dari portal (SSO tanpa login ulang)', status: 'implemented', note: 'Fungsi portal-session + klien; aktif setelah fungsi ter-deploy' },
  { id: 'super-admin-role', phase: 8, title: 'Super Administrator vs Administrator biasa', status: 'tested', note: 'Super: semua modul + Pengaturan; Admin biasa: operasional tanpa Pengaturan; penjagaan RLS + trigger' },
  { id: 'siproks-programs', phase: 6, title: 'SIPROKS: program kerja & laporan realisasi', status: 'tested', note: 'Anggaran rencana/realisasi + serapan; RLS admin/teacher' },
  { id: 'siproks-documents', phase: 6, title: 'SIPROKS: dokumen program (SK, berita acara, izin, rekomendasi)', status: 'tested', note: 'Jenis kegiatan akademik s.d. kepanitiaan; berkas privat di bucket siproks-documents' },
  { id: 'haptic-feedback', phase: 8, title: 'Umpan balik getar (haptic) scan', status: 'tested', note: 'Pola sukses/duplikat/geofence/galat/antrean' },
  { id: 'offline-queue-badge', phase: 6, title: 'Badge antrean offline di navigasi guru', status: 'tested', note: 'Sinkronisasi menampilkan jumlah menunggu' },
  { id: 'dynamic-fields', phase: 6, title: 'Field dinamis pada kartu & sertifikat', status: 'passed' },
  { id: 'data-merge-csv', phase: 6, title: 'Data merge CSV/TSV siswa', status: 'passed' },
  { id: 'excel-import', phase: 6, title: 'Impor Excel', status: 'tested', note: 'SheetJS lembar pertama (.xlsx/.xls)' },
  { id: 'certificate-automation', phase: 6, title: 'Otomatisasi sertifikat/piagam massal', status: 'passed' },

  // Fase 7 — Print production
  { id: 'print-imposition-basic', phase: 7, title: 'Imposition dasar (kartu per halaman, bolak-balik)', status: 'passed', note: 'Kertas A3–Legal/B4/B5; sisi depan/belakang/bolak-balik mandiri; margin per sisi, skala cetak 50-200%; reset sedia kala' },
  { id: 'pdf-export', phase: 7, title: 'Ekspor PDF siap cetak', status: 'tested', note: 'jsPDF dimuat malas; halaman cetak dirender JPEG 3x' },
  { id: 'print-validation', phase: 7, title: 'Validasi pra-cetak (resolusi, overflow, terbaca QR)', status: 'tested', note: 'Di pengaturan cetak: overflow, QR kecil/kontras, font, resolusi' },
  { id: 'full-page-image-print', phase: 7, title: 'Cetak gambar halaman penuh (margin/jarak 0, banyak ukuran & jenis kertas)', status: 'tested', note: 'Dialog cetak: ukuran, jenis, margin, jarak + Maksimalkan halaman' },
  { id: 'text-fit-area', phase: 1, title: 'Huruf menyesuaikan panjang teks & area teks bebas', status: 'tested', note: 'Lebar/tinggi area per teks; kelebihan terpotong di batas kartu; kotak seleksi editor ketat mengikuti huruf (tidak melebar melewati kartu) dan resize sudut proporsional ala Canva' },

  // Fase 8 — Advanced workspace
  { id: 'workspace-menu-bar', phase: 8, title: 'Menu bar File/Edit/View/dst. & panel dockable', status: 'tested', note: 'Tombol Menu + panel vertikal (tanpa bilah geser) + Help/pencarian/mode fokus + panel auto-hide mobile; dockable panels belum; menu berlaku di kedua editor' },
  { id: 'plugins', phase: 8, title: 'Arsitektur plugin', status: 'deferred' },
  { id: 'keyboard-shortcuts', phase: 8, title: 'Shortcut editor (undo, hapus, geser, clipboard, pilih semua)', status: 'implemented', note: 'Daftar lengkap T belum semua' },
  { id: 'mobile-touch', phase: 8, title: 'Sentuh mobile (pinch, pan dua jari, panel bawah)', status: 'passed' }
];

export function studioFeatureById(id: string): StudioFeature | undefined {
  return STUDIO_FEATURES.find((feature) => feature.id === id);
}
