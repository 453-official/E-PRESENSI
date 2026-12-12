import {
  getAcademicYears,
  getAssessments,
  getCertificates,
  getClasses,
  getExams,
  getQrCodes,
  getSchoolSettings,
  getStudents,
  getSubjects,
  getTeachers,
  getTeachingAssignments
} from './api';
import { loadCardTemplate, saveCardTemplate, normalizeCardTemplate, type CardTemplate } from './cardTemplate';
import { requireSupabase } from './supabase';

export interface BackupData {
  kind: 'epresensi-backup';
  version: 1;
  exportedAt: string;
  schoolSettings: unknown;
  students: unknown[];
  teachers: unknown[];
  classes: unknown[];
  academicYears: unknown[];
  subjects: unknown[];
  teachingAssignments: unknown[];
  assessments: unknown[];
  exams: unknown[];
  examSchedules: unknown[];
  examParticipants: unknown[];
  certificates: unknown[];
  qrCodes: unknown[];
  cardTemplate: unknown;
  certificateTemplate: unknown;
}

const DATA_TABLES: Array<{ key: keyof BackupData; table: string }> = [
  { key: 'students', table: 'students' },
  { key: 'teachers', table: 'profiles' },
  { key: 'classes', table: 'classes' },
  { key: 'academicYears', table: 'academic_years' },
  { key: 'subjects', table: 'subjects' },
  { key: 'teachingAssignments', table: 'teaching_assignments' },
  { key: 'assessments', table: 'assessments' },
  { key: 'exams', table: 'exams' },
  { key: 'certificates', table: 'certificates' },
  { key: 'qrCodes', table: 'student_qr_codes' }
];

/** Susun objek cadangan dari data yang sudah diambil (murni, untuk pengujian). */
export function assembleBackup(parts: Omit<BackupData, 'kind' | 'version' | 'exportedAt'>): BackupData {
  return {
    kind: 'epresensi-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    ...parts
  };
}

export async function buildBackup(): Promise<BackupData> {
  const [
    schoolSettings,
    students,
    teachers,
    classes,
    academicYears,
    subjects,
    teachingAssignments,
    assessments,
    exams,
    certificates,
    qrCodes
  ] = await Promise.all([
    getSchoolSettings(),
    getStudents(),
    getTeachers(),
    getClasses(),
    getAcademicYears(),
    getSubjects(),
    getTeachingAssignments(),
    getAssessments({}),
    getExams(),
    getCertificates(),
    getQrCodes()
  ]);

  const examSchedules: unknown[] = [];
  const examParticipants: unknown[] = [];
  for (const exam of exams) {
    const client = requireSupabase();
    const [{ data: schedules }, { data: participants }] = await Promise.all([
      client.from('exam_schedules').select('*').eq('exam_id', exam.id),
      client.from('exam_participants').select('*').eq('exam_id', exam.id)
    ]);
    examSchedules.push(...(schedules ?? []));
    examParticipants.push(...(participants ?? []));
  }

  let certificateTemplate: unknown = null;
  try {
    const { loadCertificateTemplate } = await import('./certificateTemplate');
    certificateTemplate = loadCertificateTemplate();
  } catch {
    certificateTemplate = null;
  }

  return assembleBackup({
    schoolSettings,
    students,
    teachers,
    classes,
    academicYears,
    subjects,
    teachingAssignments,
    assessments,
    exams,
    examSchedules,
    examParticipants,
    certificates,
    qrCodes,
    cardTemplate: loadCardTemplate(),
    certificateTemplate
  });
}

export function isBackupData(value: unknown): value is BackupData {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<BackupData>;
  return candidate.kind === 'epresensi-backup' && candidate.version === 1 && Array.isArray(candidate.students);
}

/** Pulihkan cadangan: upsert tiap koleksi (berdasar id), lalu terapkan template lokal. */
export async function restoreBackup(
  data: BackupData,
  onProgress?: (label: string) => void
): Promise<void> {
  const client = requireSupabase();

  if (data.schoolSettings && typeof data.schoolSettings === 'object') {
    onProgress?.('Pengaturan sekolah…');
    const { id: _id, updated_by: _by, updated_at: _at, ...settingsRow } = data.schoolSettings as Record<string, unknown>;
    if (Object.keys(settingsRow).length > 0) {
      const { error } = await client.from('school_settings').upsert({ id: 'main', ...settingsRow });
      if (error) throw new Error(`Pengaturan sekolah: ${error.message}`);
    }
  }

  for (const { key, table } of DATA_TABLES) {
    const rows = data[key];
    if (!Array.isArray(rows) || rows.length === 0) continue;
    onProgress?.(`Memulihkan ${key} (${rows.length})…`);
    const { error } = await client.from(table).upsert(rows as Array<Record<string, unknown>>, { onConflict: 'id' });
    if (error) throw new Error(`${table}: ${error.message}`);
  }

  for (const [examId, schedules] of groupByExam(data.examSchedules)) {
    void examId;
    onProgress?.('Memulihkan jadwal ujian…');
    const { error } = await client.from('exam_schedules').upsert(schedules, { onConflict: 'id' });
    if (error) throw new Error(`exam_schedules: ${error.message}`);
  }
  if (Array.isArray(data.examParticipants) && data.examParticipants.length > 0) {
    onProgress?.('Memulihkan peserta ujian…');
    const { error } = await client
      .from('exam_participants')
      .upsert(data.examParticipants as Array<Record<string, unknown>>, { onConflict: 'id' });
    if (error) throw new Error(`exam_participants: ${error.message}`);
  }

  if (data.cardTemplate && typeof data.cardTemplate === 'object') {
    saveCardTemplate(normalizeCardTemplate(data.cardTemplate as Partial<CardTemplate>));
  }
  if (data.certificateTemplate && typeof data.certificateTemplate === 'object') {
    try {
      const { saveCertificateTemplate } = await import('./certificateTemplate');
      saveCertificateTemplate(data.certificateTemplate as never);
    } catch {
      // Template sertifikat pada berkas lama mungkin tidak kompatibel; lewati.
    }
  }
  onProgress?.('Selesai.');
}

function groupByExam(rows: unknown): Array<[string, Array<Record<string, unknown>>]> {
  const grouped = new Map<string, Array<Record<string, unknown>>>();
  if (!Array.isArray(rows)) return [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const examId = String((row as { exam_id?: unknown }).exam_id ?? '');
    grouped.set(examId, [...(grouped.get(examId) ?? []), row as Record<string, unknown>]);
  }
  return [...grouped.entries()];
}
