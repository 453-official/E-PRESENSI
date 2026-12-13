import { describe, expect, it } from 'vitest';
import {
  ACTIVITY_TYPE_LABELS,
  DOCUMENT_KIND_LABELS,
  averageProgress,
  budgetSummary,
  countDocumentsByKind,
  filterPrograms,
  formatRupiah,
  type SiproksProgram
} from '../lib/siproks';

const program = (over: Partial<SiproksProgram>): SiproksProgram =>
  ({
    id: 'p1',
    name: 'Program',
    bidang: 'kurikulum',
    activity_type: 'akademik',
    committee_name: '',
    description: '',
    pic: '',
    starts_on: null,
    ends_on: null,
    target: '',
    budget_planned: 0,
    budget_realized: 0,
    status: 'berjalan',
    progress: 0,
    note: '',
    created_at: '2026-01-01T00:00:00.000Z',
    ...over
  }) as SiproksProgram;

describe('SIPROKS helper', () => {
  it('menghitung ringkasan anggaran dan serapan', () => {
    expect(budgetSummary([])).toEqual({ planned: 0, realized: 0, percent: 0 });
    const summary = budgetSummary([
      { budget_planned: 1000000, budget_realized: 250000 },
      { budget_planned: 500000, budget_realized: 0 }
    ]);
    expect(summary.planned).toBe(1500000);
    expect(summary.realized).toBe(250000);
    expect(summary.percent).toBeCloseTo(16.7, 1);
  });

  it('rata-rata progres mengabaikan program batal', () => {
    expect(averageProgress([])).toBe(0);
    expect(
      averageProgress([
        { progress: 50, status: 'berjalan' },
        { progress: 100, status: 'selesai' },
        { progress: 0, status: 'batal' }
      ])
    ).toBe(75);
  });

  it('menyaring program per bidang dan status', () => {
    const items = [
      program({ id: 'a', bidang: 'kurikulum', status: 'berjalan' }),
      program({ id: 'b', bidang: 'kesiswaan', status: 'selesai' }),
      program({ id: 'c', bidang: 'kurikulum', status: 'selesai' })
    ];
    expect(filterPrograms(items, 'kurikulum', 'all').map((i) => i.id)).toEqual(['a', 'c']);
    expect(filterPrograms(items, 'all', 'selesai').map((i) => i.id)).toEqual(['b', 'c']);
    expect(filterPrograms(items, 'kurikulum', 'selesai').map((i) => i.id)).toEqual(['c']);
  });

  it('memformat rupiah Indonesia', () => {
    expect(formatRupiah(1500000)).toMatch(/Rp\s?1\.500\.000/);
    expect(formatRupiah(Number.NaN)).toMatch(/Rp\s?0/);
  });
});

describe('SIPROKS dokumen & jenis kegiatan', () => {
  it('label jenis kegiatan dan dokumen lengkap', () => {
    expect(Object.keys(ACTIVITY_TYPE_LABELS)).toContain('ekstrakurikuler');
    expect(Object.keys(ACTIVITY_TYPE_LABELS)).toContain('kepanitiaan');
    expect(DOCUMENT_KIND_LABELS.sk).toContain('SK');
    expect(DOCUMENT_KIND_LABELS.berita_acara).toContain('Berita Acara');
  });

  it('menyaring berdasarkan jenis kegiatan', () => {
    const items = [
      program({ id: 'a', activity_type: 'akademik' }),
      program({ id: 'b', activity_type: 'ekstrakurikuler' }),
      program({ id: 'c', activity_type: 'kepanitiaan' })
    ];
    expect(filterPrograms(items, 'all', 'all', 'ekstrakurikuler').map((i) => i.id)).toEqual(['b']);
    expect(filterPrograms(items, 'all', 'all').map((i) => i.id)).toEqual(['a', 'b', 'c']);
  });

  it('menghitung dokumen per jenis urut terbanyak', () => {
    expect(countDocumentsByKind([])).toEqual([]);
    expect(
      countDocumentsByKind([{ kind: 'sk' }, { kind: 'sk' }, { kind: 'berita_acara' } as never])
    ).toEqual([
      { kind: 'sk', count: 2 },
      { kind: 'berita_acara', count: 1 }
    ]);
  });
});
