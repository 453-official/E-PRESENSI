import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ACTIVITY_STATUSES,
  fieldIdFromLabel,
  normalizeAttendanceConfig,
  statusLabel,
  statusValueFromLabel
} from '../lib/attendanceConfig';

describe('konfigurasi presensi kegiatan', () => {
  it('memakai bawaan saat konfigurasi kosong atau tidak valid', () => {
    expect(normalizeAttendanceConfig(undefined).statuses).toEqual(DEFAULT_ACTIVITY_STATUSES);
    expect(normalizeAttendanceConfig({ statuses: 'x', fields: 5 }).fields).toEqual([]);
    expect(normalizeAttendanceConfig({ layout: 'aneh' }).layout).toBe('ringkas');
  });

  it('menyimpan status kustom dan membuang yang tidak valid', () => {
    const config = normalizeAttendanceConfig({
      statuses: [
        { value: 'present', label: 'Hadir' },
        { value: '', label: 'Kosong' },
        { value: 'menginap', label: '  Menginap  ' },
        null
      ]
    });
    expect(config.statuses).toEqual([
      { value: 'present', label: 'Hadir' },
      { value: 'menginap', label: 'Menginap' }
    ]);
  });

  it('membersihkan kolom tambahan dan opsi pilihan', () => {
    const config = normalizeAttendanceConfig({
      fields: [
        { id: 'catatan', label: 'Catatan', type: 'text' },
        { label: 'Nilai', type: 'number' },
        { id: 'kondisi', label: 'Kondisi', type: 'select', options: ['Sehat', '  ', 'Sakit'] },
        { label: '' }
      ]
    });
    expect(config.fields).toEqual([
      { id: 'catatan', label: 'Catatan', type: 'text' },
      { id: 'field-2', label: 'Nilai', type: 'number' },
      { id: 'kondisi', label: 'Kondisi', type: 'select', options: ['Sehat', 'Sakit'] }
    ]);
  });

  it('memberi label status dan nilai unik', () => {
    const config = normalizeAttendanceConfig({ statuses: [{ value: 'present', label: 'Hadir' }] });
    expect(statusLabel(config, 'present')).toBe('Hadir');
    expect(statusLabel(config, 'unknown')).toBe('unknown');

    expect(statusValueFromLabel('Menginap Malam', [])).toBe('menginap-malam');
    expect(statusValueFromLabel('Hadir', DEFAULT_ACTIVITY_STATUSES)).toBe('hadir');
    expect(statusValueFromLabel('Hadir', [{ value: 'hadir', label: 'Hadir' }])).toBe('hadir-2');

    expect(fieldIdFromLabel('Kondisi Khusus', [])).toBe('kondisi-khusus');
    expect(fieldIdFromLabel('Catatan', [{ id: 'catatan', label: 'Catatan', type: 'text' }])).toBe('catatan-2');
  });
});
