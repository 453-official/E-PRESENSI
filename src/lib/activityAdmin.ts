/** Bawaan administrasi kegiatan: checklist dokumen, status, panitia, dasar hukum. */
import type { AdminDocStatus, LegalReferenceStatus } from './types';

export const ADMIN_DOC_STATUSES: Array<{ id: AdminDocStatus; label: string; tone: 'neutral' | 'info' | 'warning' | 'danger' | 'success' }> = [
  { id: 'belum', label: 'Belum dibuat', tone: 'neutral' },
  { id: 'diisi', label: 'Sedang diisi', tone: 'info' },
  { id: 'draft', label: 'Draft', tone: 'neutral' },
  { id: 'periksa', label: 'Menunggu pemeriksaan', tone: 'warning' },
  { id: 'revisi', label: 'Perlu revisi', tone: 'danger' },
  { id: 'disetujui', label: 'Disetujui', tone: 'success' },
  { id: 'ditandatangani', label: 'Ditandatangani', tone: 'success' },
  { id: 'selesai', label: 'Selesai', tone: 'success' },
  { id: 'arsip', label: 'Diarsipkan', tone: 'neutral' }
];

export function adminDocStatusLabel(status: string): string {
  return ADMIN_DOC_STATUSES.find((item) => item.id === status)?.label ?? status;
}

/** Status yang dianggap tuntas untuk progres administrasi. */
const DONE_STATUSES = new Set<AdminDocStatus>(['disetujui', 'ditandatangani', 'selesai', 'arsip']);

export function adminDocProgress(docs: ReadonlyArray<{ status: string }>): {
  done: number;
  total: number;
  percent: number;
} {
  const total = docs.length;
  const done = docs.filter((doc) => DONE_STATUSES.has(doc.status as AdminDocStatus)).length;
  return { done, total, percent: total > 0 ? Math.round((done / total) * 100) : 0 };
}

export interface DefaultChecklistItem {
  category: string;
  title: string;
}

const BASE_CHECKLIST: DefaultChecklistItem[] = [
  { category: 'Perencanaan', title: 'Proposal kegiatan' },
  { category: 'Perencanaan', title: 'Rencana Anggaran Biaya (RAB)' },
  { category: 'Perencanaan', title: 'Jadwal & susunan acara' },
  { category: 'Kepanitiaan', title: 'SK panitia kegiatan' },
  { category: 'Kepanitiaan', title: 'Struktur panitia & uraian tugas' },
  { category: 'Surat & izin', title: 'Surat izin kegiatan' },
  { category: 'Surat & izin', title: 'Surat pemberitahuan orang tua/wali' },
  { category: 'Surat & izin', title: 'Surat undangan' },
  { category: 'Pelaksanaan', title: 'Daftar hadir panitia' },
  { category: 'Pelaksanaan', title: 'Daftar hadir peserta' },
  { category: 'Pelaksanaan', title: 'Dokumentasi kegiatan' },
  { category: 'Pelaksanaan', title: 'Berita acara kegiatan' },
  { category: 'Laporan & arsip', title: 'Laporan pelaksanaan' },
  { category: 'Laporan & arsip', title: 'Laporan pertanggungjawaban (LPJ)' },
  { category: 'Laporan & arsip', title: 'Rekap keuangan & bukti pengeluaran' }
];

const KIND_CHECKLIST: Array<{ match: RegExp; items: DefaultChecklistItem[] }> = [
  {
    match: /ldks|kepemimpinan/i,
    items: [
      { category: 'Pelaksanaan', title: 'Materi LDKS' },
      { category: 'Pelaksanaan', title: 'Daftar kelompok peserta' },
      { category: 'Laporan & arsip', title: 'Sertifikat peserta' },
      { category: 'Laporan & arsip', title: 'Evaluasi peserta' }
    ]
  },
  {
    match: /osis/i,
    items: [
      { category: 'Kepanitiaan', title: 'SK pengurus OSIS' },
      { category: 'Perencanaan', title: 'Program kerja OSIS' },
      { category: 'Laporan & arsip', title: 'Laporan kegiatan OSIS' }
    ]
  },
  {
    match: /pramuka|orpr[ai]m/i,
    items: [
      { category: 'Perencanaan', title: 'Program latihan pramuka' },
      { category: 'Pelaksanaan', title: 'Daftar regu & anggota' },
      { category: 'Pelaksanaan', title: 'Buku kegiatan pramuka' }
    ]
  },
  {
    match: /phbi|maulid|ramadhan|muharam|isra|quran|keagamaan/i,
    items: [
      { category: 'Pelaksanaan', title: 'Susunan acara keagamaan' },
      { category: 'Pelaksanaan', title: 'Materi / khotbah' },
      { category: 'Laporan & arsip', title: 'Dokumentasi khusus PHBI' }
    ]
  },
  {
    match: /phbn|kemerdekaan|hut|pendidikan|pahlawan|sumpah|kartini|guru|santri|batik|lingkungan/i,
    items: [
      { category: 'Pelaksanaan', title: 'Susunan acara upacara / seremoni' },
      { category: 'Pelaksanaan', title: 'Materi / pidato peringatan' },
      { category: 'Laporan & arsip', title: 'Dokumentasi khusus PHBN' }
    ]
  },
  {
    match: /lomba|class meeting|kompetisi/i,
    items: [
      { category: 'Pelaksanaan', title: 'Daftar peserta lomba' },
      { category: 'Laporan & arsip', title: 'Rekap juara' },
      { category: 'Laporan & arsip', title: 'Sertifikat juara' }
    ]
  },
  {
    match: /mpls|orientasi/i,
    items: [
      { category: 'Pelaksanaan', title: 'Materi MPLS' },
      { category: 'Pelaksanaan', title: 'Jadwal MPLS' },
      { category: 'Surat & izin', title: 'Surat pemberitahuan MPLS' }
    ]
  },
  {
    match: /tour|kunjungan|edukatif/i,
    items: [
      { category: 'Surat & izin', title: 'Surat izin orang tua' },
      { category: 'Pelaksanaan', title: 'Daftar peserta kunjungan' },
      { category: 'Perencanaan', title: 'Estimasi biaya perjalanan' }
    ]
  },
  {
    match: /perpisahan|wisuda/i,
    items: [
      { category: 'Kepanitiaan', title: 'Susunan panitia perpisahan' },
      { category: 'Pelaksanaan', title: 'Daftar hadir orang tua/wali' }
    ]
  }
];

/** Checklist administrasi bawaan untuk jenis kegiatan tertentu (tanpa duplikat). */
export function defaultDocumentChecklist(kind: string): DefaultChecklistItem[] {
  const extra = KIND_CHECKLIST.filter((entry) => entry.match.test(kind ?? '')).flatMap((entry) => entry.items);
  const seen = new Set<string>();
  return [...BASE_CHECKLIST, ...extra].filter((item) => {
    const key = item.title.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export interface CommitteePosition {
  id: string;
  label: string;
  duties: string;
}

export const COMMITTEE_POSITIONS: CommitteePosition[] = [
  {
    id: 'pelindung',
    label: 'Pelindung',
    duties: 'Memberikan perlindungan, arahan, dan dukungan kebijakan terhadap pelaksanaan kegiatan.'
  },
  {
    id: 'penanggung-jawab',
    label: 'Penanggung Jawab',
    duties: 'Bertanggung jawab penuh atas perencanaan, pelaksanaan, dan hasil kegiatan kepada sekolah.'
  },
  {
    id: 'pembina',
    label: 'Pembina',
    duties: 'Membimbing panitia, menjaga arah kegiatan, dan memastikan sesuai ketentuan sekolah.'
  },
  {
    id: 'pengarah',
    label: 'Pengarah',
    duties: 'Memberikan arahan strategis dan menyelesaikan kendala yang tidak dapat diselesaikan panitia.'
  },
  {
    id: 'ketua',
    label: 'Ketua',
    duties:
      'Mengoordinasikan seluruh pelaksanaan kegiatan.\nMemimpin rapat panitia.\nMemastikan program berjalan sesuai rencana.\nBertanggung jawab atas pelaksanaan kegiatan.'
  },
  {
    id: 'wakil-ketua',
    label: 'Wakil Ketua',
    duties: 'Membantu ketua, menggantikan ketua saat berhalangan, dan mengawasi kinerja seksi.'
  },
  {
    id: 'sekretaris',
    label: 'Sekretaris',
    duties:
      'Menyiapkan administrasi kegiatan.\nMenyusun surat-menyurat.\nMenyusun jadwal dan notulen.\nMengelola arsip dokumen.'
  },
  {
    id: 'wakil-sekretaris',
    label: 'Wakil Sekretaris',
    duties: 'Membantu sekretaris dalam administrasi, pendataan, dan pengarsipan dokumen.'
  },
  {
    id: 'bendahara',
    label: 'Bendahara',
    duties:
      'Menyusun RAB.\nMengelola penerimaan dan pengeluaran.\nMencatat transaksi.\nMenyusun laporan keuangan.'
  },
  {
    id: 'wakil-bendahara',
    label: 'Wakil Bendahara',
    duties: 'Membantu bendahara mencatat transaksi, menyimpan bukti, dan menyusun rekap keuangan.'
  },
  {
    id: 'koordinator-acara',
    label: 'Koordinator Acara',
    duties: 'Menyusun susunan acara, mengatur rundown, dan mengoordinasikan petugas acara.'
  },
  {
    id: 'perlengkapan',
    label: 'Seksi Perlengkapan',
    duties: 'Mendata kebutuhan, menyiapkan, meminjam, dan mengembalikan perlengkapan kegiatan.'
  },
  {
    id: 'konsumsi',
    label: 'Seksi Konsumsi',
    duties: 'Menyusun kebutuhan konsumsi, mengatur pembelian, dan mendistribusikannya.'
  },
  {
    id: 'dokumentasi',
    label: 'Seksi Dokumentasi',
    duties: 'Mendokumentasikan kegiatan (foto/video) dan menyiapkan arsip dokumentasi.'
  },
  {
    id: 'publikasi',
    label: 'Seksi Publikasi',
    duties: 'Menyiapkan pengumuman, desain publikasi, dan kanal informasi kegiatan.'
  },
  {
    id: 'keamanan',
    label: 'Seksi Keamanan',
    duties: 'Menjaga ketertiban, keamanan, dan pengaturan peserta selama kegiatan.'
  },
  {
    id: 'kesehatan',
    label: 'Seksi Kesehatan',
    duties: 'Menyiapkan P3K, menangani peserta yang sakit, dan bekerja sama dengan petugas kesehatan.'
  },
  {
    id: 'transportasi',
    label: 'Seksi Transportasi',
    duties: 'Mengatur transportasi, keberangkatan, kepulangan, dan keselamatan perjalanan.'
  },
  {
    id: 'humas',
    label: 'Seksi Humas',
    duties: 'Menghubungi narasumber/instansi, menyiapkan tamu, dan mengelola komunikasi kegiatan.'
  },
  {
    id: 'administrasi',
    label: 'Seksi Administrasi',
    duties: 'Menyiapkan formulir, daftar hadir, surat, dan berkas administrasi kegiatan.'
  }
];

export function committeePositionLabel(id: string): string {
  return COMMITTEE_POSITIONS.find((item) => item.id === id)?.label ?? id;
}

export function committeePositionDuties(id: string): string {
  return COMMITTEE_POSITIONS.find((item) => item.id === id)?.duties ?? '';
}

export const LEGAL_REFERENCE_KINDS = [
  'Undang-Undang',
  'Peraturan Pemerintah',
  'Peraturan Presiden',
  'Peraturan Menteri',
  'Keputusan Menteri',
  'Peraturan Daerah',
  'Dinas Pendidikan',
  'Yayasan',
  'Kebijakan Sekolah'
] as const;

export const LEGAL_REFERENCE_STATUSES: Array<{ id: LegalReferenceStatus; label: string; tone: 'success' | 'warning' | 'danger' | 'info' }> = [
  { id: 'berlaku', label: 'Berlaku', tone: 'success' },
  { id: 'diubah', label: 'Diubah', tone: 'warning' },
  { id: 'dicabut', label: 'Dicabut', tone: 'danger' },
  { id: 'perlu-verifikasi', label: 'Perlu verifikasi', tone: 'info' }
];

export function legalReferenceStatusLabel(status: string): string {
  return LEGAL_REFERENCE_STATUSES.find((item) => item.id === status)?.label ?? status;
}

/** Label singkat dasar hukum: "Permendikbudristek No. 12 Tahun 2024". */
export function legalReferenceLabel(ref: { kind: string; number: string; year: string; title: string }): string {
  const number = [ref.number, ref.year].filter(Boolean).join(' Tahun ');
  return [ref.kind, number ? `No. ${number}` : '', ref.title].filter(Boolean).join(' ');
}

/** Peringatan dasar hukum yang belum tentu masih berlaku. */
export function legalReferenceNeedsCheck(ref: { status: string; verified_on: string | null }): boolean {
  if (ref.status === 'perlu-verifikasi' || ref.status === 'dicabut' || ref.status === 'diubah') return true;
  return !ref.verified_on;
}
