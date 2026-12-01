import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  countPendingAttendance,
  enqueueAttendance,
  getSyncState,
  hasPendingAttendance,
  listPendingAttendance,
  markPendingAttendanceFailed,
  removePendingAttendance,
  setSyncState,
  type PendingAttendance
} from '../lib/offline/db';

const entry = (syncId: string): PendingAttendance => ({
  sync_id: syncId,
  student_id: `student-${syncId}`,
  qr_payload: `payload-${syncId}`,
  session_type: 'check_in',
  scanned_at: '2026-01-01T00:00:00Z',
  status: 'pending',
  attempts: 0,
  last_error: null,
  created_at: `2026-01-01T00:00:0${syncId}Z`
});

describe('antrean presensi IndexedDB', () => {
  it('menyimpan, membaca, menandai gagal, dan menghapus antrean', async () => {
    const firstId = await enqueueAttendance(entry('1'));
    await enqueueAttendance(entry('2'));

    expect(await countPendingAttendance()).toBe(2);
    const items = await listPendingAttendance();
    expect(items.map((item) => item.sync_id)).toEqual(['1', '2']);

    await markPendingAttendanceFailed(firstId, 'jaringan terputus');
    const updated = (await listPendingAttendance()).find((item) => item.id === firstId);
    expect(updated?.status).toBe('failed');
    expect(updated?.attempts).toBe(1);
    expect(updated?.last_error).toBe('jaringan terputus');

    await removePendingAttendance(firstId);
    expect(await countPendingAttendance()).toBe(1);
  });

  it('mendeteksi duplikat antrean untuk siswa, sesi, dan hari WIB yang sama', async () => {
    const scannedAt = '2026-02-01T02:00:00Z';
    await enqueueAttendance({
      ...entry('dup'),
      student_id: 'student-dup',
      session_type: 'check_in',
      scanned_at: scannedAt,
      created_at: scannedAt
    });

    expect(await hasPendingAttendance('student-dup', 'check_in', scannedAt)).toBe(true);
    expect(await hasPendingAttendance('student-dup', 'check_out', scannedAt)).toBe(false);
    expect(await hasPendingAttendance('student-lain', 'check_in', scannedAt)).toBe(false);
    expect(await hasPendingAttendance('student-dup', 'check_in', '2026-02-02T02:00:00Z')).toBe(false);
  });

  it('menyimpan status sinkronisasi', async () => {
    await setSyncState('last_sync', '2026-01-01T00:00:00Z');
    expect(await getSyncState('last_sync')).toBe('2026-01-01T00:00:00Z');
    expect(await getSyncState('tidak_ada')).toBeNull();
  });
});
