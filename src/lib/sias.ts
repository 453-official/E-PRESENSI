/** Tipe dan helper murni untuk SIAS (Sistem Informasi Administrasi Sekolah). */

export type LetterDirection = 'masuk' | 'keluar';

export interface SiasLetter {
  id: string;
  direction: LetterDirection;
  number: string;
  subject: string;
  sender: string;
  recipient: string;
  letter_date: string;
  summary: string;
  created_at: string;
}

export type MutationKind = 'masuk' | 'pindah_masuk' | 'pindah_keluar' | 'lulus' | 'keluar';

export const MUTATION_LABELS: Record<MutationKind, string> = {
  masuk: 'Masuk',
  pindah_masuk: 'Pindah masuk',
  pindah_keluar: 'Pindah keluar',
  lulus: 'Lulus',
  keluar: 'Keluar'
};

export interface StudentMutation {
  id: string;
  student_id: string;
  kind: MutationKind;
  effective_date: string;
  note: string;
  created_at: string;
}

export type EmploymentStatus = 'aktif' | 'cuti' | 'mutasi' | 'berhenti' | 'pensiun';

export const EMPLOYMENT_LABELS: Record<EmploymentStatus, string> = {
  aktif: 'Aktif',
  cuti: 'Cuti',
  mutasi: 'Mutasi',
  berhenti: 'Berhenti',
  pensiun: 'Pensiun'
};

export interface SiasStaff {
  id: string;
  profile_id: string | null;
  full_name: string;
  nip: string;
  jabatan: string;
  employment_status: EmploymentStatus;
  joined_on: string | null;
  note: string;
  created_at: string;
}

/** Status aktif siswa setelah mutasi dicatat (masuk => aktif, keluar/lulus => nonaktif). */
export function mutationStudentActive(kind: MutationKind): boolean {
  return kind === 'masuk' || kind === 'pindah_masuk';
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

/**
 * Nomor surat berikutnya: {urut}/SM|SK/{bulan Romawi}/{tahun}.
 * Urutan diambil dari nomor terbesar berawalan angka pada daftar nomor arah yang sama.
 */
export function nextLetterNumber(existingNumbers: string[], direction: LetterDirection, dateIso: string): string {
  const code = direction === 'masuk' ? 'SM' : 'SK';
  let max = 0;
  for (const number of existingNumbers) {
    const match = number.match(/^(\d+)\//);
    if (!match) continue;
    const parts = number.split('/');
    if (parts.length >= 2 && parts[1] !== code) continue;
    max = Math.max(max, Number(match[1]));
  }
  const date = new Date(`${dateIso.slice(0, 10)}T00:00:00`);
  const valid = Number.isFinite(date.getTime());
  const month = valid ? date.getMonth() : new Date().getMonth();
  const year = valid ? date.getFullYear() : new Date().getFullYear();
  return `${String(max + 1).padStart(3, '0')}/${code}/${ROMAN[month]}/${year}`;
}

/** Persentase kehadiran dari hitungan status, aman untuk total nol. */
export function attendancePercent(counts: { hadir: number; sakit: number; izin: number; alpa: number }): number {
  const total = counts.hadir + counts.sakit + counts.izin + counts.alpa;
  return total === 0 ? 0 : Math.round((counts.hadir / total) * 100);
}

// ===== Fase 2: inventaris, agenda, pengumuman =====

export type AssetCondition = 'baik' | 'rusak_ringan' | 'rusak_berat';

export const ASSET_CONDITION_LABELS: Record<AssetCondition, string> = {
  baik: 'Baik',
  rusak_ringan: 'Rusak ringan',
  rusak_berat: 'Rusak berat'
};

export interface SiasAsset {
  id: string;
  name: string;
  category: string;
  code: string;
  quantity: number;
  condition: AssetCondition;
  location: string;
  acquired_on: string | null;
  note: string;
  created_at: string;
}

export type AgendaKind = 'umum' | 'akademik' | 'rapat' | 'libur' | 'ujian' | 'kegiatan';

export const AGENDA_KIND_LABELS: Record<AgendaKind, string> = {
  umum: 'Umum',
  akademik: 'Akademik',
  rapat: 'Rapat',
  libur: 'Libur',
  ujian: 'Ujian',
  kegiatan: 'Kegiatan'
};

export interface SiasAgenda {
  id: string;
  title: string;
  kind: AgendaKind;
  starts_on: string;
  ends_on: string | null;
  location: string;
  note: string;
  created_at: string;
}

export type AnnouncementTarget = 'semua' | 'guru' | 'siswa';

export const TARGET_LABELS: Record<AnnouncementTarget, string> = {
  semua: 'Semua',
  guru: 'Guru',
  siswa: 'Siswa'
};

export interface SiasAnnouncement {
  id: string;
  title: string;
  body: string;
  target: AnnouncementTarget;
  published_on: string;
  is_active: boolean;
  created_at: string;
}

/** Agenda yang belum lewat (tanggal >= hari ini), urut terdekat, maksimal `limit`. */
export function upcomingAgenda<T extends { starts_on: string }>(items: T[], today: string, limit = 5): T[] {
  return [...items]
    .filter((item) => item.starts_on >= today)
    .sort((a, b) => a.starts_on.localeCompare(b.starts_on))
    .slice(0, limit);
}
