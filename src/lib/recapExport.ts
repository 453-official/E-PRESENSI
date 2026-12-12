import type { AttendanceRecord, AttendanceStatus, ClassRow, Student } from './types';
import { sessionLabel, statusLabel } from './validation';

const STATUS_ORDER: AttendanceStatus[] = ['present', 'late', 'absent', 'sick', 'excused'];

/** Baris lembar "Rekap per Siswa" untuk ekspor Excel (header + satu baris per siswa tercatat). */
export function buildRecapSummaryRows(
  students: Student[],
  classes: ClassRow[],
  byStudent: Map<string, Record<AttendanceStatus, number>>
): string[][] {
  const className = (id: string | null) => classes.find((c) => c.id === id)?.name ?? '-';
  const rows: string[][] = [['NIS', 'Nama Siswa', 'Kelas', ...STATUS_ORDER.map((s) => statusLabel(s)), 'Total']];
  for (const [studentId, counts] of byStudent.entries()) {
    const student = students.find((s) => s.id === studentId);
    rows.push([
      student?.nis ?? '-',
      student?.full_name ?? '-',
      className(student?.class_id ?? null),
      ...STATUS_ORDER.map((s) => String(counts[s])),
      String(STATUS_ORDER.reduce((total, s) => total + counts[s], 0))
    ]);
  }
  return [rows[0], ...rows.slice(1).sort((a, b) => a[1].localeCompare(b[1]))];
}

/** Baris lembar "Detail Catatan" untuk ekspor Excel, terurut waktu catatan. */
export function buildRecapDetailRows(
  records: AttendanceRecord[],
  students: Student[],
  classes: ClassRow[]
): string[][] {
  const byId = new Map(students.map((s) => [s.id, s]));
  const className = (id: string | null) => classes.find((c) => c.id === id)?.name ?? '-';
  const sorted = [...records].sort((a, b) => a.recorded_at.localeCompare(b.recorded_at));
  return [
    ['Tanggal', 'Waktu', 'NIS', 'Nama Siswa', 'Kelas', 'Status', 'Sesi'],
    ...sorted.map((record) => {
      const student = byId.get(record.student_id);
      return [
        record.recorded_at.slice(0, 10),
        record.recorded_at.slice(11, 19),
        student?.nis ?? '-',
        student?.full_name ?? '-',
        className(student?.class_id ?? null),
        statusLabel(record.status),
        sessionLabel(record.session_type)
      ];
    })
  ];
}
