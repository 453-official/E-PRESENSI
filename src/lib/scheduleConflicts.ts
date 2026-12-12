import type { ExamSchedule, TeachingAssignment } from './types';

export interface ScheduleNames {
  className?: (id: string) => string;
  subjectName?: (id: string) => string;
  teacherName?: (id: string | null) => string;
}

function toMinutes(time: string): number {
  const [h, m] = (time || '').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}

/**
 * Deteksi bentrok jadwal ujian dalam satu ujian: ruangan, pengawas, dan kelas
 * yang sama pada tanggal dan jam yang tumpang tindih.
 */
export function detectScheduleConflicts(schedules: ExamSchedule[], names: ScheduleNames = {}): string[] {
  const warnings: string[] = [];
  const label = (s: ExamSchedule) =>
    `${names.subjectName?.(s.subject_id) ?? 'Mapel'} · ${names.className?.(s.class_id) ?? 'Kelas'} · ${s.exam_date} ${s.start_time.slice(0, 5)}–${s.end_time.slice(0, 5)}${s.room.trim() ? ` · Ruang ${s.room.trim()}` : ''}`;

  for (let i = 0; i < schedules.length; i += 1) {
    for (let j = i + 1; j < schedules.length; j += 1) {
      const a = schedules[i];
      const b = schedules[j];
      if (a.exam_date !== b.exam_date) continue;
      if (!overlaps(a.start_time, a.end_time, b.start_time, b.end_time)) continue;
      if (a.room.trim() && a.room.trim().toLowerCase() === b.room.trim().toLowerCase()) {
        warnings.push(`Ruang ${a.room.trim()} bentrok pada ${a.exam_date}: ${label(a)} vs ${label(b)}.`);
      }
      if (a.supervisor_id && a.supervisor_id === b.supervisor_id) {
        warnings.push(
          `Pengawas ${names.teacherName?.(a.supervisor_id) ?? 'yang sama'} bentrok pada ${a.exam_date}: ${label(a)} vs ${label(b)}.`
        );
      }
      if (a.class_id === b.class_id) {
        warnings.push(`Kelas ${names.className?.(a.class_id) ?? 'yang sama'} bentrok pada ${a.exam_date}: ${label(a)} vs ${label(b)}.`);
      }
    }
  }
  return [...new Set(warnings)];
}

/** Deteksi penugasan mengajar ganda dan kelas-mapel yang dipegang banyak guru. */
export function detectTeachingAssignmentIssues(
  assignments: TeachingAssignment[],
  names: ScheduleNames = {}
): string[] {
  const warnings: string[] = [];
  const exact = new Map<string, TeachingAssignment[]>();
  const byClassSubject = new Map<string, TeachingAssignment[]>();
  for (const item of assignments) {
    const exactKey = `${item.teacher_id ?? '-'}|${item.class_id}|${item.subject_id}`;
    exact.set(exactKey, [...(exact.get(exactKey) ?? []), item]);
    const csKey = `${item.class_id}|${item.subject_id}`;
    byClassSubject.set(csKey, [...(byClassSubject.get(csKey) ?? []), item]);
  }
  for (const group of exact.values()) {
    if (group.length > 1) {
      const first = group[0];
      warnings.push(
        `Penugasan ganda: ${names.teacherName?.(first.teacher_id) ?? 'Guru'} — ${names.subjectName?.(first.subject_id) ?? 'Mapel'} — ${names.className?.(first.class_id) ?? 'Kelas'} tercatat ${group.length} kali.`
      );
    }
  }
  for (const group of byClassSubject.values()) {
    const teachers = [...new Set(group.map((item) => item.teacher_id).filter(Boolean))] as string[];
    if (teachers.length > 1) {
      const first = group[0];
      warnings.push(
        `Kelas ${names.className?.(first.class_id) ?? 'ini'} mapel ${names.subjectName?.(first.subject_id) ?? 'ini'} dipegang ${teachers.length} guru (${teachers
          .map((id) => names.teacherName?.(id) ?? id)
          .join(', ')}).`
      );
    }
  }
  return warnings;
}
