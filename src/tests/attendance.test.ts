import { describe, expect, it } from 'vitest';
import {
  buildAttendanceInput,
  buildManualAttendanceInput,
  isDuplicateRecordError,
  normalizeQrPayload,
  scanDate,
  searchStudentsForManual,
  type ManualResolution,
  type QrResolution
} from '../lib/attendance';
import type { QrCodeRow, Student } from '../lib/types';

const resolution = {
  student: { id: 'student-1', is_active: true } as Student,
  qr: { id: 'qr-1', is_active: true } as QrCodeRow,
  schedule: { id: 'schedule-1' },
  duplicate: null,
  date: '2026-01-01',
  sessionType: 'check_in'
} as QrResolution;

describe('aturan presensi', () => {
  it('membersihkan payload QR dari spasi dan karakter tak terlihat', () => {
    expect(normalizeQrPayload('  kartu\u0001-1 \n')).toBe('kartu-1');
    expect(normalizeQrPayload('   ')).toBe('');
  });

  it('menentukan tanggal pemindaian menurut Asia/Jakarta', () => {
    expect(scanDate('2026-01-01T17:30:00Z')).toBe('2026-01-02');
    expect(scanDate('tanggal-tidak-valid')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('membangun input dengan created_by dan sync_id yang sesuai sumber', () => {
    const scanner = buildAttendanceInput(resolution, {
      createdBy: 'guru-1',
      scannedAt: '2026-01-01T00:00:00Z',
      source: 'scanner'
    });
    expect(scanner).toMatchObject({
      student_id: 'student-1',
      schedule_id: 'schedule-1',
      qr_code_id: 'qr-1',
      source: 'scanner',
      sync_id: null,
      created_by: 'guru-1',
      status: 'present'
    });

    const sync = buildAttendanceInput(resolution, {
      createdBy: 'guru-1',
      scannedAt: '2026-01-01T00:00:00Z',
      source: 'sync',
      syncId: 'sync-1'
    });
    expect(sync.sync_id).toBe('sync-1');
    expect(() =>
      buildAttendanceInput(resolution, {
        createdBy: 'guru-1',
        scannedAt: '2026-01-01T00:00:00Z',
        source: 'sync'
      })
    ).toThrow(/sync_id/);
  });

  it('mengenali duplikat dari database tanpa mengira kesalahan lain', () => {
    expect(isDuplicateRecordError({ code: '23505' })).toBe(true);
    expect(isDuplicateRecordError(new Error('duplicate key value violates unique constraint'))).toBe(true);
    expect(isDuplicateRecordError(new Error('jaringan terputus'))).toBe(false);
  });
});

describe('presensi manual tanpa kartu', () => {
  const manualResolution = {
    student: { id: 'student-2', is_active: true } as Student,
    qr: null,
    schedule: { id: 'schedule-2' },
    duplicate: null,
    date: '2026-01-01',
    sessionType: 'check_in'
  } as unknown as ManualResolution;

  it('membangun input manual dengan qr kosong dan status pilihan petugas', () => {
    const input = buildManualAttendanceInput(manualResolution, {
      createdBy: 'guru-1',
      scannedAt: '2026-01-01T00:05:00Z',
      source: 'manual',
      status: 'sick'
    });
    expect(input).toMatchObject({
      student_id: 'student-2',
      schedule_id: 'schedule-2',
      qr_code_id: null,
      source: 'manual',
      sync_id: null,
      status: 'sick'
    });

    const synced = buildManualAttendanceInput(manualResolution, {
      createdBy: 'guru-1',
      scannedAt: '2026-01-01T00:05:00Z',
      source: 'manual',
      syncId: 'sync-manual-1',
      status: 'excused'
    });
    expect(synced.sync_id).toBe('sync-manual-1');
  });

  it('pencarian manual hanya menyertakan siswa aktif dan cocok nama/NIS/NISN', () => {
    const students = [
      { id: '1', full_name: 'Vania Defis', nis: '101', nisn: '1234567890', is_active: true },
      { id: '2', full_name: 'Budi Santoso', nis: '102', nisn: '0987654321', is_active: true },
      { id: '3', full_name: 'Vania Nonaktif', nis: '103', nisn: '1111111111', is_active: false }
    ] as Student[];
    expect(searchStudentsForManual(students, 'vania').map((s) => s.id)).toEqual(['1']);
    expect(searchStudentsForManual(students, '102').map((s) => s.id)).toEqual(['2']);
    expect(searchStudentsForManual(students, '098765').map((s) => s.id)).toEqual(['2']);
    expect(searchStudentsForManual(students, '')).toHaveLength(2);
  });
});
