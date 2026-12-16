import type {
  ActivityAttendance,
  ActivityAttendanceField,
  ActivityStatusOption
} from './types';

/**
 * Rekap presensi kegiatan: ringkasan status (termasuk status kustom per
 * kegiatan), per tanggal, per kelompok peserta, dan matriks peserta ×
 * tanggal. Murni (tanpa DOM) agar bisa diuji dan dipakai ulang untuk
 * tampilan layar maupun ekspor Excel.
 */
export interface RecapParticipantInfo {
  id: string;
  participantNumber: string;
  name: string;
  origin: string;
  groupName: string;
}

export interface ActivityRecap {
  dates: string[];
  participantInfos: RecapParticipantInfo[];
  totalParticipants: number;
  totalRows: number;
  expectedCells: number;
  filledCells: number;
  perStatus: Array<{ value: string; label: string; count: number; percent: number }>;
  perDate: Array<{
    date: string;
    filled: number;
    empty: number;
    counts: Record<string, number>;
  }>;
  perGroup: Array<{
    key: string;
    name: string;
    participantCount: number;
    filled: number;
    empty: number;
    counts: Record<string, number>;
  }>;
  /** status per peserta per tanggal (kosong = belum dicatat) */
  statusByParticipantDate: Map<string, Map<string, string>>;
  /** meta kolom tambahan per peserta per tanggal */
  metaByParticipantDate: Map<string, Map<string, Record<string, string>>>;
  /** catatan per peserta per tanggal */
  noteByParticipantDate: Map<string, Map<string, string>>;
  fields: ActivityAttendanceField[];
  statuses: ActivityStatusOption[];
}

export function buildActivityRecap(args: {
  participants: RecapParticipantInfo[];
  rows: ActivityAttendance[];
  statuses: ActivityStatusOption[];
  fields: ActivityAttendanceField[];
}): ActivityRecap {
  const { participants, rows, statuses, fields } = args;
  const knownIds = new Set(participants.map((item) => item.id));

  const statusByParticipantDate = new Map<string, Map<string, string>>();
  const metaByParticipantDate = new Map<string, Map<string, Record<string, string>>>();
  const noteByParticipantDate = new Map<string, Map<string, string>>();
  const dateSet = new Set<string>();

  for (const row of rows) {
    if (!knownIds.has(row.participant_id)) continue;
    dateSet.add(row.attendance_date);
    if (!statusByParticipantDate.has(row.participant_id)) statusByParticipantDate.set(row.participant_id, new Map());
    statusByParticipantDate.get(row.participant_id)!.set(row.attendance_date, row.status);
    if (!metaByParticipantDate.has(row.participant_id)) metaByParticipantDate.set(row.participant_id, new Map());
    metaByParticipantDate.get(row.participant_id)!.set(row.attendance_date, row.meta ?? {});
    if (!noteByParticipantDate.has(row.participant_id)) noteByParticipantDate.set(row.participant_id, new Map());
    noteByParticipantDate.get(row.participant_id)!.set(row.attendance_date, row.note ?? '');
  }

  const dates = [...dateSet].sort();
  const filledCells = [...statusByParticipantDate.values()].reduce((sum, byDate) => sum + byDate.size, 0);
  const expectedCells = participants.length * dates.length;

  const labelOfStatus = (value: string) => statuses.find((option) => option.value === value)?.label ?? value;

  const countByStatus = (predicate: (participantId: string, date: string) => boolean) => {
    const counts = new Map<string, number>();
    for (const [participantId, byDate] of statusByParticipantDate) {
      for (const [date, status] of byDate) {
        if (!predicate(participantId, date)) continue;
        counts.set(status, (counts.get(status) ?? 0) + 1);
      }
    }
    return counts;
  };

  const totalCounts = countByStatus(() => true);
  const perStatus = statuses
    .map((option) => ({
      value: option.value,
      label: option.label,
      count: totalCounts.get(option.value) ?? 0,
      percent: expectedCells > 0 ? Math.round(((totalCounts.get(option.value) ?? 0) / expectedCells) * 1000) / 10 : 0
    }))
    .filter((item) => item.count > 0 || statuses.length <= 5);
  // Status kustom yang sudah tidak ada di konfigurasi tetap ditampilkan agar tidak hilang dari rekap.
  for (const [value, count] of totalCounts) {
    if (!perStatus.some((item) => item.value === value)) {
      perStatus.push({
        value,
        label: labelOfStatus(value),
        count,
        percent: expectedCells > 0 ? Math.round((count / expectedCells) * 1000) / 10 : 0
      });
    }
  }

  const perDate = dates.map((date) => {
    let filled = 0;
    const counts: Record<string, number> = {};
    for (const participant of participants) {
      const status = statusByParticipantDate.get(participant.id)?.get(date);
      if (status) {
        filled += 1;
        counts[status] = (counts[status] ?? 0) + 1;
      }
    }
    return { date, filled, empty: participants.length - filled, counts };
  });

  const groupMap = new Map<string, { key: string; name: string; participantCount: number }>();
  for (const participant of participants) {
    const name = participant.groupName.trim();
    const key = name || '__tanpa_kelompok__';
    const existing = groupMap.get(key) ?? { key, name, participantCount: 0 };
    existing.participantCount += 1;
    groupMap.set(key, existing);
  }
  const perGroup = [...groupMap.values()]
    .sort((a, b) => {
      if (!a.name) return 1;
      if (!b.name) return -1;
      return a.name.localeCompare(b.name, 'id');
    })
    .map((group) => {
      const memberIds = new Set(
        participants.filter((item) => (item.groupName.trim() || '__tanpa_kelompok__') === group.key).map((item) => item.id)
      );
      const counts = countByStatus((participantId) => memberIds.has(participantId));
      const filled = [...counts.values()].reduce((sum, value) => sum + value, 0);
      const countsRecord: Record<string, number> = {};
      for (const [status, count] of counts) countsRecord[status] = count;
      return {
        key: group.key,
        name: group.name,
        participantCount: group.participantCount,
        filled,
        empty: group.participantCount * dates.length - filled,
        counts: countsRecord
      };
    });

  return {
    dates,
    participantInfos: participants,
    totalParticipants: participants.length,
    totalRows: filledCells,
    expectedCells,
    filledCells,
    perStatus,
    perDate,
    perGroup,
    statusByParticipantDate,
    metaByParticipantDate,
    noteByParticipantDate,
    fields,
    statuses
  };
}

export function activityStatusLabel(recap: ActivityRecap, value: string): string {
  return recap.statuses.find((option) => option.value === value)?.label ?? value;
}

type Cell = string | number;

export function activityRecapSummaryRows(
  recap: ActivityRecap,
  activityName: string,
  activityCode: string
): Cell[][] {
  const rows: Cell[][] = [
    ['Rekap Presensi Kegiatan'],
    ['Kegiatan', activityName],
    ['Kode kegiatan', activityCode],
    ['Total peserta', recap.totalParticipants],
    ['Tanggal tercatat', recap.dates.join(', ') || '-'],
    ['Sel terisi', `${recap.filledCells} dari ${recap.expectedCells}`],
    [],
    ['Ringkasan per status (seluruh tanggal)'],
    ['Status', 'Jumlah catatan', '% dari sel kegiatan'],
    ...recap.perStatus.map((item) => [item.label, item.count, `${item.percent}%`]),
    ['Belum dicatat', recap.expectedCells - recap.filledCells, recap.expectedCells > 0 ? `${Math.round(((recap.expectedCells - recap.filledCells) / recap.expectedCells) * 1000) / 10}%` : '0%'],
    [],
    ['Ringkasan per tanggal'],
    ['Tanggal', 'Terisi', 'Belum', ...recap.perStatus.map((item) => item.label)],
    ...recap.perDate.map((row) => [
      row.date,
      row.filled,
      row.empty,
      ...recap.perStatus.map((item) => row.counts[item.value] ?? 0)
    ]),
    [],
    ['Ringkasan per kelompok'],
    ['Kelompok', 'Peserta', 'Terisi', 'Belum', ...recap.perStatus.map((item) => item.label)],
    ...recap.perGroup.map((group) => [
      group.name ? `Kelompok ${group.name}` : 'Tanpa kelompok',
      group.participantCount,
      group.filled,
      group.empty,
      ...recap.perStatus.map((item) => group.counts[item.value] ?? 0)
    ])
  ];
  return rows;
}

export function activityRecapMatrixRows(recap: ActivityRecap): Cell[][] {
  const header: Cell[] = ['No. Peserta', 'Nama', 'Asal', 'Kelompok', ...recap.dates];
  const body = recap.participantInfos.map((participant) => [
    participant.participantNumber,
    participant.name,
    participant.origin,
    participant.groupName ? `Kelompok ${participant.groupName}` : 'Tanpa kelompok',
    ...recap.dates.map((date) => {
      const value = recap.statusByParticipantDate.get(participant.id)?.get(date) ?? '';
      return value ? activityStatusLabel(recap, value) : '';
    })
  ]);
  return [header, ...body];
}

export function activityRecapLongRows(recap: ActivityRecap): Cell[][] {
  const header: Cell[] = [
    'No. Peserta',
    'Nama',
    'Asal',
    'Kelompok',
    'Tanggal',
    'Status',
    ...recap.fields.map((field) => field.label),
    'Catatan'
  ];
  const body: Cell[][] = [];
  for (const participant of recap.participantInfos) {
    for (const date of recap.dates) {
      const status = recap.statusByParticipantDate.get(participant.id)?.get(date);
      if (!status) continue;
      const meta = recap.metaByParticipantDate.get(participant.id)?.get(date) ?? {};
      body.push([
        participant.participantNumber,
        participant.name,
        participant.origin,
        participant.groupName ? `Kelompok ${participant.groupName}` : 'Tanpa kelompok',
        date,
        activityStatusLabel(recap, status),
        ...recap.fields.map((field) => meta[field.id] ?? ''),
        recap.noteByParticipantDate.get(participant.id)?.get(date) ?? ''
      ]);
    }
  }
  return [header, ...body];
}
