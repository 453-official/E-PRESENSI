/** Tipe dan helper murni SIPROKS (Sistem Informasi Program Kerja Sekolah). */

export type ProgramBidang = 'kurikulum' | 'kesiswaan' | 'sarpras' | 'humas' | 'tata_usaha' | 'keagamaan' | 'lainnya';

export const PROGRAM_BIDANG_LABELS: Record<ProgramBidang, string> = {
  kurikulum: 'Kurikulum',
  kesiswaan: 'Kesiswaan',
  sarpras: 'Sarana & Prasarana',
  humas: 'Hubungan Masyarakat',
  tata_usaha: 'Tata Usaha',
  keagamaan: 'Keagamaan',
  lainnya: 'Lainnya'
};

export type ProgramStatus = 'rencana' | 'berjalan' | 'tertunda' | 'selesai' | 'batal';

export const PROGRAM_STATUS_LABELS: Record<ProgramStatus, string> = {
  rencana: 'Rencana',
  berjalan: 'Berjalan',
  tertunda: 'Tertunda',
  selesai: 'Selesai',
  batal: 'Batal'
};

export interface SiproksProgram {
  id: string;
  name: string;
  bidang: ProgramBidang;
  description: string;
  pic: string;
  starts_on: string | null;
  ends_on: string | null;
  target: string;
  budget_planned: number;
  budget_realized: number;
  status: ProgramStatus;
  progress: number;
  note: string;
  created_at: string;
}

export interface SiproksReport {
  id: string;
  program_id: string;
  report_date: string;
  progress: number | null;
  realized_amount: number;
  note: string;
  created_at: string;
}

/** Total anggaran rencana/realisasi dan persentase serapan (aman untuk total nol). */
export function budgetSummary(programs: Array<Pick<SiproksProgram, 'budget_planned' | 'budget_realized'>>): {
  planned: number;
  realized: number;
  percent: number;
} {
  const planned = programs.reduce((total, item) => total + (Number(item.budget_planned) || 0), 0);
  const realized = programs.reduce((total, item) => total + (Number(item.budget_realized) || 0), 0);
  return { planned, realized, percent: planned > 0 ? Math.round((realized / planned) * 1000) / 10 : 0 };
}

/** Rata-rata progres program yang tidak dibatalkan. */
export function averageProgress(programs: Array<Pick<SiproksProgram, 'progress' | 'status'>>): number {
  const active = programs.filter((item) => item.status !== 'batal');
  if (active.length === 0) return 0;
  return Math.round(active.reduce((total, item) => total + (Number(item.progress) || 0), 0) / active.length);
}

/** Format rupiah ringkas Indonesia (tanpa desimal). */
export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
    Number.isFinite(value) ? value : 0
  );
}

/** Saring program berdasarkan bidang dan status ('all' = semua). */
export function filterPrograms(
  programs: SiproksProgram[],
  bidang: string,
  status: string
): SiproksProgram[] {
  return programs.filter(
    (item) => (bidang === 'all' || item.bidang === bidang) && (status === 'all' || item.status === status)
  );
}
