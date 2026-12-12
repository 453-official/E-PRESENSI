import type { AttendanceRecord, AttendanceStatus, ClassRow, Student } from './types';
import { statusLabel } from './validation';

const STATUS_ORDER: AttendanceStatus[] = ['present', 'late', 'absent', 'sick', 'excused'];

/**
 * Ringkasan naratif periode presensi (murni, dirangkai lokal dari data rekap).
 * Dipakai untuk laporan cepat ke kepala sekolah / orang tua.
 */
export function buildNarrativeReport(input: {
  from: string;
  to: string;
  records: AttendanceRecord[];
  students: Student[];
  classes: ClassRow[];
}): string {
  const { from, to, records, students, classes } = input;
  const byId = new Map(students.map((s) => [s.id, s]));
  const className = (id: string | null) => classes.find((c) => c.id === id)?.name ?? '-';
  const counts = new Map<AttendanceStatus, number>(STATUS_ORDER.map((s) => [s, 0]));
  for (const record of records) counts.set(record.status, (counts.get(record.status) ?? 0) + 1);

  const total = records.length;
  const pct = (n: number) => (total === 0 ? '0' : String(Math.round((n / total) * 1000) / 10));

  const lines: string[] = [];
  lines.push(
    `Periode ${from} sampai ${to}: tercatat ${total} presensi dari ${new Set(records.map((r) => r.student_id)).size} siswa.`
  );
  lines.push(
    `Hadir ${counts.get('present') ?? 0} (${pct(counts.get('present') ?? 0)}%), terlambat ${counts.get('late') ?? 0}, ` +
      `alpa ${counts.get('absent') ?? 0}, sakit ${counts.get('sick') ?? 0}, izin ${counts.get('excused') ?? 0}.`
  );

  const perClass = new Map<string, { present: number; total: number }>();
  for (const record of records) {
    const student = byId.get(record.student_id);
    const key = student?.class_id ?? '';
    const current = perClass.get(key) ?? { present: 0, total: 0 };
    current.total += 1;
    if (record.status === 'present' || record.status === 'late') current.present += 1;
    perClass.set(key, current);
  }
  const classRows = [...perClass.entries()]
    .filter(([, v]) => v.total > 0)
    .map(([classId, v]) => ({ name: className(classId || null), rate: Math.round((v.present / v.total) * 1000) / 10 }))
    .sort((a, b) => b.rate - a.rate);
  if (classRows.length > 0) {
    const best = classRows[0];
    const lowest = classRows[classRows.length - 1];
    lines.push(
      `Kehadiran tertinggi: kelas ${best.name} (${best.rate}%).` +
        (lowest.name !== best.name ? ` Terendah: kelas ${lowest.name} (${lowest.rate}%) — mohon perhatian bersama.` : '')
    );
  }

  const topByStatus = (status: AttendanceStatus, label: string) => {
    const perStudent = new Map<string, number>();
    for (const record of records) {
      if (record.status !== status) continue;
      perStudent.set(record.student_id, (perStudent.get(record.student_id) ?? 0) + 1);
    }
    const ranked = [...perStudent.entries()]
      .map(([studentId, n]) => ({ name: byId.get(studentId)?.full_name ?? '-', n }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 3);
    if (ranked.length > 0) {
      lines.push(
        `${label} terbanyak: ${ranked.map((r) => `${r.name} (${r.n}×)`).join(', ')}.`
      );
    }
  };
  topByStatus('absent', 'Alpa');
  topByStatus('late', 'Terlambat');

  const focus = STATUS_ORDER.filter((s) => s !== 'present')
    .map((s) => `${statusLabel(s)} ${counts.get(s) ?? 0}`)
    .join(', ');
  lines.push(`Total yang perlu ditindaklanjuti: ${focus}.`);
  return lines.join('\n');
}
