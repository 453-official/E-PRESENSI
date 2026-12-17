import { describe, expect, it } from 'vitest';
import { fieldHelp, guidedProgress } from '../lib/siasGuided';
import type { DocFieldDef } from '../lib/siasDocuments';

const fields: DocFieldDef[] = [
  { key: 'nama_kegiatan', label: 'Nama kegiatan', type: 'text', required: true },
  { key: 'tanggal_kegiatan', label: 'Tanggal kegiatan', type: 'date' },
  { key: 'isi_surat', label: 'Isi surat', type: 'textarea', required: true }
];

describe('panduan pengisian dokumen', () => {
  it('menghitung kelengkapan kolom wajib', () => {
    expect(guidedProgress(fields, {})).toEqual({
      filled: 0,
      total: 2,
      percent: 0,
      missing: ['Nama kegiatan', 'Isi surat']
    });
    expect(guidedProgress(fields, { nama_kegiatan: 'LDKS' })).toEqual({
      filled: 1,
      total: 2,
      percent: 50,
      missing: ['Isi surat']
    });
    expect(guidedProgress(fields, { nama_kegiatan: 'LDKS', isi_surat: 'Halo' })).toEqual({
      filled: 2,
      total: 2,
      percent: 100,
      missing: []
    });
    expect(guidedProgress([], {})).toEqual({ filled: 0, total: 0, percent: 100, missing: [] });
  });

  it('memberi bantuan sesuai kunci atau tipe kolom', () => {
    expect(fieldHelp(fields[0])).toContain('Nama resmi');
    expect(fieldHelp(fields[2])).toContain('daftar berpoin');
    expect(fieldHelp({ key: 'x', label: 'X', type: 'text' })).toBe('');
  });
});
