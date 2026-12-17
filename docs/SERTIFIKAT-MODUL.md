# Modul Sertifikat & Piagam

Peta jalan pengembangan modul sertifikat sekolah. Semua perubahan bersifat
aditif di atas sistem yang sudah ada (halaman Piagam, Studio Desain, brankas
sertifikat, dan editor visual).

## Sudah tersedia sebelum pengembangan ini

- Editor piagam dengan pratinjau cetak: ukuran A4/A5/F4 potret & lanskap,
  bingkai ganda/tunggal, latar polos/gradasi, 4 pilihan font.
- Kop lembaga: logo sekolah + logo tambahan, tata letak kiri/tengah/kanan.
- Penandatangan ganda (gambar tanda tangan, QR tanda tangan elektronik, atau
  tulisan tangan) dan nomor sertifikat otomatis berpola.
- Brankas sertifikat (arsip nomor & isi), cetak massal per kelas,
  integrasi prestasi siswa, dan sinkronisasi template antarperangkat.
- Editor visual blok: geser, ubah ukuran, rotasi, skala, zoom, undo/redo,
  kunci elemen, dan pintasan papan ketik.

## Ditambahkan pada fix77

- **Pustaka 50 model piagam** yang berbeda kategori, palet warna, font,
  bingkai, orientasi, kop, dan beberapa dengan komposisi blok berbeda.
- **Kategori model**: penghargaan, prestasi akademik, nonakademik, beasiswa,
  organisasi, peserta, kegiatan, LDKS, OSIS, Pramuka, PHBN, PHBI,
  kokurikuler.
- **Navigasi pustaka visual**: pencarian model, chip kategori, filter
  favorit, daftar "terakhir dipakai" (tersimpan di perangkat), dan penanda
  favorit berbintang.
- **8 contoh kalimat piagam** siap pakai (penghargaan, akademik,
  nonakademik, beasiswa, pengurus, anggota, peserta, panitia) yang mengisi
  paragraf isi dan tetap dapat diedit.
- Placeholder piagam: `{nama}`/`{name}`, `{nis}`, `{nisn}`, `{kelas}`,
  `{achievement}`, `{nomor_sertifikat}`, `{tanggal}`, `{nama_sekolah}`,
  `{jabatan}`, `{nama_kepala_sekolah}`; placeholder tanpa data dihapus agar
  tidak tampil sebagai kurung mentah.
- Pemilihan model potret/lanskap kini ikut menyesuaikan ukuran kertas.

## Rencana berikutnya (belum dikerjakan)

1. **Penerbitan massal** dari daftar peserta, Excel/CSV, atau database siswa,
   dengan penomoran berurutan, pemeriksaan duplikat, dan riwayat penerbitan.
2. **Ekspor PDF/PNG/JPEG resolusi tinggi** dan unduhan massal dalam ZIP
   (saat ini fokus alur cetak browser yang akurat).
3. **Manajemen template** penuh: buat/gandakan/arsipkan/hapus, unggah latar,
   ornamen, dan font, serta template utama.
4. **Mode kop** tambahan: kop formal lengkap, sederhana, yayasan + sekolah,
   sekolah saja, dengan pengaturan ukuran/jarak.
5. **Editor elemen bebas** (teks & ornamen di luar blok bawaan) dengan layer,
   duplikasi, dan snap antarelemen.
6. **Hak akses per peran** dan template pribadi per pengguna.
