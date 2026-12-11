import { describe, expect, it } from 'vitest';
import {
  formatDateJakarta,
  formatDateTimeJakarta,
  formatDisplayDate,
  formatTimeJakarta,
  todayInJakarta
} from '../lib/time';

describe('zona waktu Asia/Jakarta', () => {
  it('menggeser tanggal sesuai WIB (UTC+7)', () => {
    expect(todayInJakarta(new Date('2026-01-01T17:30:00Z'))).toBe('2026-01-02');
    expect(todayInJakarta(new Date('2026-01-01T16:30:00Z'))).toBe('2026-01-01');
  });

  it('memformat waktu menjadi WIB', () => {
    expect(formatTimeJakarta('2026-01-01T00:30:00Z')).toBe('07.30');
  });

  it('memakai format tanggal Indonesia dd/mm/yyyy di zona Asia/Jakarta', () => {
    expect(formatDateJakarta('2026-01-01T00:30:00Z')).toBe('01/01/2026');
    // 31 Desember UTC malam = 1 Januari WIB.
    expect(formatDateJakarta('2025-12-31T17:30:00Z')).toBe('01/01/2026');
    expect(formatDateTimeJakarta('2026-01-01T00:30:00Z')).toBe('01/01/2026 · 07.30');
    expect(formatDisplayDate('2026-03-09')).toBe('09/03/2026');
    expect(formatDisplayDate('bukan-tanggal')).toBe('bukan-tanggal');
  });
});
