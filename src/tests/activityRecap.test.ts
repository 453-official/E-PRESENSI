import { describe, expect, it } from 'vitest';
import {
  activityRecapLongRows,
  activityRecapMatrixRows,
  activityRecapSummaryRows,
  buildActivityRecap,
  type RecapParticipantInfo
} from '../lib/activityRecap';
import { DEFAULT_ACTIVITY_STATUSES } from '../lib/attendanceConfig';
import type { ActivityAttendance } from '../lib/types';

const participants: RecapParticipantInfo[] = [
  { id: 'p1', participantNumber: 'KGT-001', name: 'Satu', origin: '7A', groupName: '1 Putra' },
  { id: 'p2', participantNumber: 'KGT-002', name: 'Dua', origin: '8B', groupName: '1 Putra' },
  { id: 'p3', participantNumber: 'KGT-003', name: 'Tiga', origin: '9A', groupName: '' }
];

const row = (participantId: string, attendance_date: string, status: string, meta: Record<string, string> = {}): ActivityAttendance =>
  ({
    id: `${participantId}-${attendance_date}`,
    activity_id: 'a1',
    participant_id: participantId,
    attendance_date,
    status,
    note: '',
    meta,
    recorded_at: `${attendance_date}T07:00:00Z`,
    recorded_by: null
  }) as ActivityAttendance;

describe('rekap presensi kegiatan', () => {
  const recap = buildActivityRecap({
    participants,
    rows: [
      row('p1', '2026-12-15', 'present', { field1: 'Lengkap' }),
      row('p1', '2026-12-16', 'present'),
      row('p2', '2026-12-15', 'sick'),
      row('p3', '2026-12-16', 'status-kustom'),
      row('asing', '2026-12-15', 'present')
    ],
    statuses: DEFAULT_ACTIVITY_STATUSES,
    fields: [{ id: 'field1', label: 'Kelengkapan', type: 'text' }]
  });

  it('menghitung sel, status, tanggal, dan kelompok dengan benar', () => {
    expect(recap.dates).toEqual(['2026-12-15', '2026-12-16']);
    expect(recap.expectedCells).toBe(6);
    expect(recap.filledCells).toBe(4);
    expect(recap.perStatus.find((item) => item.value === 'present')).toMatchObject({ count: 2, percent: 33.3 });
    expect(recap.perStatus.find((item) => item.value === 'status-kustom')).toMatchObject({ label: 'status-kustom', count: 1 });
    expect(recap.perDate).toHaveLength(2);
    expect(recap.perDate[0]).toMatchObject({ date: '2026-12-15', filled: 2, empty: 1 });
    const groupPutra = recap.perGroup.find((group) => group.name === '1 Putra');
    expect(groupPutra).toMatchObject({ participantCount: 2, filled: 3, empty: 1 });
    const groupNone = recap.perGroup.find((group) => group.name === '');
    expect(groupNone).toMatchObject({ participantCount: 1, filled: 1, empty: 1 });
  });

  it('matriks peserta per tanggal memakai label status dan sel kosong', () => {
    const rows = activityRecapMatrixRows(recap);
    expect(rows[0]).toEqual(['No. Peserta', 'Nama', 'Asal', 'Kelompok', '2026-12-15', '2026-12-16']);
    expect(rows[1]).toEqual(['KGT-001', 'Satu', '7A', 'Kelompok 1 Putra', 'Hadir', 'Hadir']);
    expect(rows[2]).toEqual(['KGT-002', 'Dua', '8B', 'Kelompok 1 Putra', 'Sakit', '']);
  });

  it('ringkasan dan detail panjang menyertakan kolom tambahan', () => {
    const summary = activityRecapSummaryRows(recap, 'LDKS', 'KGT');
    expect(summary[1]).toEqual(['Kegiatan', 'LDKS']);
    expect(summary.flat()).toContain('Ringkasan per status (seluruh tanggal)');
    const longRows = activityRecapLongRows(recap);
    expect(longRows[1]).toEqual(['KGT-001', 'Satu', '7A', 'Kelompok 1 Putra', '2026-12-15', 'Hadir', 'Lengkap', '']);
    expect(longRows).toHaveLength(5);
  });
});
