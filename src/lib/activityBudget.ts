/** Perhitungan RAB kegiatan: jumlah per baris, rekap sumber dana/seksi, dan baris Excel. */

export interface BudgetItemLike {
  section: string;
  source: string;
  volume: number;
  unitPrice: number;
  realized: number;
}

export const BUDGET_SECTIONS = [
  'Kesekretariatan',
  'Acara',
  'Perlengkapan',
  'Konsumsi',
  'Dokumentasi & Publikasi',
  'Keamanan',
  'Kesehatan',
  'Transportasi',
  'Humas',
  'Lainnya'
] as const;

export const BUDGET_SOURCES = [
  'BOS',
  'Komite Sekolah',
  'Yayasan',
  'Sponsor',
  'Kas Sekolah',
  'Swadaya',
  'Lainnya'
] as const;

/** Jumlah satu baris: volume × harga satuan (dibulatkan ke rupiah). */
export function budgetAmount(item: Pick<BudgetItemLike, 'volume' | 'unitPrice'>): number {
  const amount = (Number(item.volume) || 0) * (Number(item.unitPrice) || 0);
  return Math.round(amount);
}

/** Menormalkan baris tersimpan (unit_price) menjadi bentuk perhitungan (unitPrice). */
export function budgetItemsFromRows(
  rows: ReadonlyArray<{ section: string; source: string; volume: number; unit_price: number; realized: number }>
): BudgetItemLike[] {
  return rows.map((row) => ({
    section: row.section,
    source: row.source,
    volume: Number(row.volume),
    unitPrice: Number(row.unit_price),
    realized: Number(row.realized)
  }));
}

export interface BudgetTotals {
  planned: number;
  realized: number;
  remaining: number;
  itemCount: number;
  bySource: Array<{ source: string; planned: number; realized: number }>;
  bySection: Array<{ section: string; planned: number; realized: number; count: number }>;
}

/** Rekap anggaran: total rencana, realisasi, sisa, per sumber dana, dan per seksi. */
export function summarizeBudget(items: readonly BudgetItemLike[]): BudgetTotals {
  const sourceMap = new Map<string, { planned: number; realized: number }>();
  const sectionMap = new Map<string, { planned: number; realized: number; count: number }>();
  let planned = 0;
  let realized = 0;
  for (const item of items) {
    const amount = budgetAmount(item);
    const real = Math.round(Number(item.realized) || 0);
    planned += amount;
    realized += real;
    const source = item.source.trim() || 'Lainnya';
    const sourceTotal = sourceMap.get(source) ?? { planned: 0, realized: 0 };
    sourceTotal.planned += amount;
    sourceTotal.realized += real;
    sourceMap.set(source, sourceTotal);
    const section = item.section.trim() || 'Lainnya';
    const sectionTotal = sectionMap.get(section) ?? { planned: 0, realized: 0, count: 0 };
    sectionTotal.planned += amount;
    sectionTotal.realized += real;
    sectionTotal.count += 1;
    sectionMap.set(section, sectionTotal);
  }
  return {
    planned,
    realized,
    remaining: planned - realized,
    itemCount: items.length,
    bySource: [...sourceMap.entries()]
      .map(([source, value]) => ({ source, ...value }))
      .sort((a, b) => b.planned - a.planned || a.source.localeCompare(b.source, 'id')),
    bySection: [...sectionMap.entries()]
      .map(([section, value]) => ({ section, ...value }))
      .sort((a, b) => a.section.localeCompare(b.section, 'id'))
  };
}

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

/** Membaca angka dari teks bebas: "Rp 1.500.000" -> 1500000. */
export function parseBudgetText(text: string): number {
  const digits = String(text).replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

/** Baris Excel RAB: judul, kepala tabel, item, dan total rencana/realisasi. */
export function budgetExcelRows(
  items: ReadonlyArray<BudgetItemLike & { name?: string; unit?: string; note?: string }>,
  activityName = ''
): Array<Array<string | number>> {
  const rows: Array<Array<string | number>> = [
    ['RENCANA ANGGARAN BIAYA (RAB)'],
    ...(activityName ? [[activityName]] : []),
    [],
    ['No', 'Seksi', 'Uraian', 'Volume', 'Satuan', 'Harga Satuan', 'Jumlah', 'Realisasi', 'Sumber Dana', 'Keterangan']
  ];
  items.forEach((item, index) => {
    rows.push([
      index + 1,
      item.section,
      item.name ?? '',
      Number(item.volume) || 0,
      item.unit ?? '',
      Number(item.unitPrice) || 0,
      budgetAmount(item),
      Number(item.realized) || 0,
      item.source,
      item.note ?? ''
    ]);
  });
  const totals = summarizeBudget(items);
  rows.push([], ['', '', 'TOTAL', '', '', '', totals.planned, totals.realized, '', '']);
  return rows;
}
