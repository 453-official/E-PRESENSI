import { describe, expect, it } from 'vitest';
import {
  adminDocProgress,
  committeePositionDuties,
  defaultDocumentChecklist,
  legalReferenceLabel,
  legalReferenceNeedsCheck
} from '../lib/activityAdmin';

describe('administrasi kegiatan', () => {
  it('checklist bawaan lengkap, unik, dan menyesuaikan jenis kegiatan', () => {
    const umum = defaultDocumentChecklist('Rapat biasa');
    const ldks = defaultDocumentChecklist('LDKS');
    expect(umum.length).toBeGreaterThanOrEqual(15);
    expect(ldks.length).toBeGreaterThan(umum.length);
    const titles = ldks.map((item) => item.title.toLowerCase());
    expect(new Set(titles).size).toBe(titles.length);
    expect(ldks.some((item) => item.title === 'Materi LDKS')).toBe(true);
    expect(defaultDocumentChecklist('OSIS').some((item) => item.title === 'SK pengurus OSIS')).toBe(true);
  });

  it('progres menghitung status tuntas', () => {
    expect(adminDocProgress([])).toEqual({ done: 0, total: 0, percent: 0 });
    expect(
      adminDocProgress([{ status: 'belum' }, { status: 'disetujui' }, { status: 'selesai' }, { status: 'draft' }])
    ).toEqual({ done: 2, total: 4, percent: 50 });
  });

  it('posisi panitia punya uraian tugas', () => {
    expect(committeePositionDuties('ketua')).toContain('rapat panitia');
    expect(committeePositionDuties('bendahara')).toContain('RAB');
    expect(committeePositionDuties('tidak-ada')).toBe('');
  });

  it('label dan pemeriksaan dasar hukum', () => {
    expect(
      legalReferenceLabel({ kind: 'Peraturan Menteri', number: '12', year: '2024', title: 'Tentang Uji' })
    ).toBe('Peraturan Menteri No. 12 Tahun 2024 Tentang Uji');
    expect(legalReferenceNeedsCheck({ status: 'berlaku', verified_on: '2026-12-17' })).toBe(false);
    expect(legalReferenceNeedsCheck({ status: 'berlaku', verified_on: null })).toBe(true);
    expect(legalReferenceNeedsCheck({ status: 'dicabut', verified_on: '2026-12-17' })).toBe(true);
  });
});
