import { describe, expect, it } from 'vitest';
import {
  backupFolderFor,
  datedDriveFileName,
  folderForExtension,
  galleryFolderFor,
  recapFolderFor,
  sanitizeDriveFileName,
  sanitizeDriveSegment,
  siasFolderFor,
  siproksFolderFor
} from '../lib/driveTaxonomy';

describe('taksonomi folder Google Drive', () => {
  it('membersihkan segmen folder dari karakter berbahaya', () => {
    expect(sanitizeDriveSegment('Kegiatan/2026\\baru')).toBe('Kegiatan-2026-baru');
    expect(sanitizeDriveSegment('   ')).toBe('Umum');
    expect(sanitizeDriveSegment('../jahat')).toBe('jahat');
    expect(sanitizeDriveFileName('a/b\\c:d?.pdf')).toBe('c-d-.pdf');
  });

  it('folder galeri mengikuti kategori induk, tahun, dan subkategori', () => {
    expect(galleryFolderFor('Kegiatan', 'LDKS', '2026')).toBe('Galeri Website/Kegiatan/2026/LDKS');
    expect(galleryFolderFor('Prestasi', 'Prestasi', '2025')).toBe('Galeri Website/Prestasi/2025');
    expect(galleryFolderFor('TidakDikenal', '', '2026')).toBe('Galeri Website/Kegiatan/2026');
    expect(galleryFolderFor('Fasilitas', '', 'tahun-aneh')).toMatch(/^Galeri Website\/Fasilitas\/\d{4}$/);
  });

  it('folder SIAS memisahkan lampiran dan dokumen terbit per tahun/kategori', () => {
    expect(siasFolderFor('Surat Keputusan', 2026, false)).toBe('SIAS/Lampiran/2026/Surat Keputusan');
    expect(siasFolderFor('Undangan', '2025', true)).toBe('SIAS/Dokumen Terbit/2025/Undangan');
  });

  it('folder SIPROKS per program dan jenis dokumen', () => {
    expect(siproksFolderFor('MPLS 2026', 'berita_acara')).toBe('SIPROKS/Dokumen Program/MPLS 2026/berita_acara');
    expect(siproksFolderFor('', '')).toBe('SIPROKS/Dokumen Program/Program/lainnya');
  });

  it('folder rekap, backup, dan penampung per ekstensi', () => {
    expect(recapFolderFor('2026-12-14')).toBe('Presensi & Akademik/Ekspor Rekap/2026-12');
    expect(backupFolderFor('2026-12-14T10:00:00Z')).toBe('Backup Sistem/2026-12-14');
    expect(folderForExtension('rekap.xlsx')).toBe('Lainnya/Excel');
    expect(folderForExtension('foto.PNG')).toBe('Lainnya/Gambar');
    expect(folderForExtension('arsip.zip')).toBe('Lainnya/Umum');
  });

  it('nama file berprefix tanggal dan idempoten', () => {
    expect(datedDriveFileName('2026-12-14', 'rekap.xlsx')).toBe('2026-12-14 - rekap.xlsx');
    expect(datedDriveFileName('2026-12-14', '2026-12-01 - rekap.xlsx')).toBe('2026-12-01 - rekap.xlsx');
  });
});
