import { describe, expect, it } from 'vitest';
import {
  budgetAmount,
  budgetExcelRows,
  formatRupiah,
  parseBudgetText,
  summarizeBudget
} from '../lib/activityBudget';

const item = (patch: Partial<{ section: string; source: string; volume: number; unitPrice: number; realized: number }> = {}) => ({
  section: 'Konsumsi',
  source: 'BOS',
  volume: 2,
  unitPrice: 15000,
  realized: 0,
  ...patch
});

describe('RAB kegiatan', () => {
  it('menghitung jumlah baris dari volume dan harga satuan', () => {
    expect(budgetAmount({ volume: 3, unitPrice: 2500 })).toBe(7500);
    expect(budgetAmount({ volume: 0, unitPrice: 2500 })).toBe(0);
    expect(budgetAmount({ volume: 2.5, unitPrice: 1000 })).toBe(2500);
  });

  it('merekap total, sisa, per sumber dana, dan per seksi', () => {
    const summary = summarizeBudget([
      item({ source: 'BOS', section: 'Konsumsi', volume: 2, unitPrice: 10000, realized: 15000 }),
      item({ source: 'Komite Sekolah', section: 'Acara', volume: 1, unitPrice: 50000, realized: 20000 }),
      item({ source: ' BOS ', section: 'Konsumsi', volume: 1, unitPrice: 5000 })
    ]);
    expect(summary.planned).toBe(75000);
    expect(summary.realized).toBe(35000);
    expect(summary.remaining).toBe(40000);
    expect(summary.itemCount).toBe(3);
    expect(summary.bySource).toEqual([
      { source: 'Komite Sekolah', planned: 50000, realized: 20000 },
      { source: 'BOS', planned: 25000, realized: 15000 }
    ]);
    expect(summary.bySection.find((s) => s.section === 'Konsumsi')).toEqual({
      section: 'Konsumsi',
      planned: 25000,
      realized: 15000,
      count: 2
    });
  });

  it('membaca angka dari teks rupiah dan memformat kembali', () => {
    expect(parseBudgetText('Rp 1.500.000')).toBe(1500000);
    expect(parseBudgetText('')).toBe(0);
    expect(formatRupiah(1500000)).toContain('1.500.000');
  });

  it('menyusun baris Excel lengkap dengan total', () => {
    const rows = budgetExcelRows(
      [{ ...item(), name: 'Air mineral', unit: 'dus', note: '' }],
      'LDKS 2026'
    );
    expect(rows[0]).toEqual(['RENCANA ANGGARAN BIAYA (RAB)']);
    expect(rows[1]).toEqual(['LDKS 2026']);
    expect(rows[3][0]).toBe('No');
    expect(rows[4][2]).toBe('Air mineral');
    const totalRow = rows[rows.length - 1];
    expect(totalRow[2]).toBe('TOTAL');
    expect(totalRow[6]).toBe(30000);
  });
});
