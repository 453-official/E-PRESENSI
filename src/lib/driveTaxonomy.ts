/**
 * Taksonomi folder Google Drive sekolah. Path di sini adalah kontrak
 * bersama aplikasi E-PRESENSI, website sekolah, dan Edge Function
 * google-drive (salinan daftar foldernya ada di fungsi tersebut) —
 * ubah di semua tempat sekaligus.
 */
export const DRIVE_ROOT_FOLDER = 'SMP EMPAT LIMA 3 KEDUNGPRING';

/** Bersihkan satu segmen nama folder/file agar aman di Drive (tanpa slash/judul liar). */
export function sanitizeDriveSegment(name: string): string {
  const cleaned = name
    .replace(/[/\\]+/g, '-')
    // eslint-disable-next-line no-control-regex -- sengaja menyaring karakter kontrol
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[:*?"<>|]/g, '-')
    .trim()
    .replace(/^[.-]+/, '')
    .slice(0, 120)
    .trim()
    .replace(/^[.-]+/, '');
  return cleaned || 'Umum';
}

export function sanitizeDriveFileName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? fileName;
  return sanitizeDriveSegment(base.replace(/\s+/g, ' '));
}

/** Nama file berprefix tanggal agar selalu urut kronologis di Drive. */
export function datedDriveFileName(isoDate: string, fileName: string): string {
  const date = isoDate.slice(0, 10);
  const clean = sanitizeDriveFileName(fileName);
  return /^\d{4}-\d{2}-\d{2}/.test(clean) ? clean : `${date} - ${clean}`;
}

const GALLERY_PARENTS = ['Kegiatan', 'Prestasi', 'Fasilitas', 'Ekstrakurikuler', 'Pengumuman & Agenda'];

export function galleryFolderFor(parentCategory: string, subCategory: string, year: string): string {
  const parent = GALLERY_PARENTS.includes(parentCategory) ? parentCategory : 'Kegiatan';
  const cleanYear = /^\d{4}$/.test(year) ? year : String(new Date().getFullYear());
  const sub = subCategory.trim() ? sanitizeDriveSegment(subCategory) : '';
  const base = `Galeri Website/${parent}/${cleanYear}`;
  return sub && sub !== 'Umum' && sub !== parent ? `${base}/${sub}` : base;
}

export function siasFolderFor(categoryName: string, year: number | string, issued: boolean): string {
  const cleanYear = /^\d{4}$/.test(String(year)) ? String(year) : String(new Date().getFullYear());
  const category = sanitizeDriveSegment(categoryName || 'Umum');
  return issued ? `SIAS/Dokumen Terbit/${cleanYear}/${category}` : `SIAS/Lampiran/${cleanYear}/${category}`;
}

export function siproksFolderFor(programName: string, kind: string): string {
  return `SIPROKS/Dokumen Program/${sanitizeDriveSegment(programName || 'Program')}/${sanitizeDriveSegment(kind || 'lainnya')}`;
}

export function recapFolderFor(fromDate: string): string {
  return `Presensi & Akademik/Ekspor Rekap/${fromDate.slice(0, 7) || String(new Date().getFullYear())}`;
}

export function backupFolderFor(isoDate: string): string {
  return `Backup Sistem/${isoDate.slice(0, 10)}`;
}

export function certificateFolderFor(year: number | string, activityName: string): string {
  const cleanYear = /^\d{4}$/.test(String(year)) ? String(year) : String(new Date().getFullYear());
  return `Presensi & Akademik/Piagam & Sertifikat/${cleanYear}/${sanitizeDriveSegment(activityName || 'Umum')}`;
}

/** Folder penampung berdasarkan ekstensi bila sumbernya belum berkategori. */
export function folderForExtension(fileName: string): string {
  const ext = fileName.toLowerCase().split('.').pop() ?? '';
  if (ext === 'pdf') return 'Lainnya/PDF';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'Lainnya/Excel';
  if (['doc', 'docx', 'odt', 'rtf', 'txt'].includes(ext)) return 'Lainnya/Dokumen';
  if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) return 'Lainnya/Gambar';
  if (['mp4', 'mov', 'webm', 'mkv'].includes(ext)) return 'Lainnya/Video';
  return 'Lainnya/Umum';
}
