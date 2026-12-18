// Aturan bersama untuk pemindaian QR dan sinkronisasi antrean.
// Validasi dilakukan terhadap data sungguhan di database, bukan data dummy.
import {
  findAttendanceRecord,
  getActiveQrCodeByStudentId,
  getQrCodeByPayload,
  getScheduleForSession,
  getStudentById,
  getStudentByNisOrNisn,
  type AttendanceRecordInput
} from './api';
import { errorMessage } from './supabase';
import { todayInJakarta } from './time';
import type {
  AttendanceRecord,
  AttendanceSchedule,
  AttendanceSource,
  AttendanceStatus,
  QrCodeRow,
  SessionType,
  Student
} from './types';

export interface QrResolution {
  student: Student;
  qr: QrCodeRow;
  schedule: AttendanceSchedule | null;
  duplicate: AttendanceRecord | null;
  date: string;
  sessionType: SessionType;
}

/** Membersihkan karakter tak terlihat yang kadang ikut terbaca kamera. */
export function normalizeQrPayload(value: string): string {
  // eslint-disable-next-line no-control-regex -- sengaja menyaring karakter kontrol
  return value.trim().replace(/[\u0000-\u001f\u007f]/g, '');
}

export function scanDate(scannedAt: string): string {
  const parsed = new Date(scannedAt);
  return Number.isNaN(parsed.getTime()) ? todayInJakarta() : todayInJakarta(parsed);
}

export async function resolveQrPayload(
  payload: string,
  sessionType: SessionType,
  date: string = todayInJakarta()
): Promise<QrResolution> {
  const clean = normalizeQrPayload(payload);
  if (!clean) throw new Error('Kartu QR/barcode kosong. Arahkan kamera ke kartu siswa.');
  if (clean.length > 200) throw new Error('Isi QR/barcode terlalu panjang; kartu tidak dikenal.');

  let qr = await getQrCodeByPayload(clean);
  let student: Student | null = null;

  if (qr) {
    student = await getStudentById(qr.student_id);
  } else {
    // Barcode 1D umumnya berisi NIS/NISN. Kartu aktif siswa dipakai sebagai pengganti payload QR.
    const byIdentity = await getStudentByNisOrNisn(clean);
    if (byIdentity) {
      qr = await getActiveQrCodeByStudentId(byIdentity.id);
      student = byIdentity;
    }
  }

  if (!qr) {
    throw new Error('Kartu QR/barcode tidak dikenal atau siswa belum memiliki kartu aktif.');
  }
  if (!qr.is_active || qr.revoked_at) {
    throw new Error('Kartu QR sudah dicabut. Minta kartu baru kepada administrator.');
  }
  if (!student) throw new Error('Siswa pemilik kartu tidak ditemukan.');
  if (!student.is_active) throw new Error('Siswa ini sedang tidak aktif.');

  const schedule = student.class_id
    ? await getScheduleForSession(date, student.class_id, sessionType)
    : null;
  const duplicate = await findAttendanceRecord({
    studentId: student.id,
    scheduleId: schedule?.id ?? null,
    sessionType,
    date
  });

  return { student, qr, schedule, duplicate, date, sessionType };
}

export interface ManualResolution {
  student: Student;
  qr: QrCodeRow | null;
  schedule: AttendanceSchedule | null;
  duplicate: AttendanceRecord | null;
  date: string;
  sessionType: SessionType;
}

/**
 * Resolusi presensi manual berdasarkan siswa langsung (tanpa kartu).
 * Kartu aktif siswa tetap dilampirkan bila ada, tetapi bukan syarat —
 * absensi kelas manual berjalan tanpa kartu sama sekali.
 */
export async function resolveManualStudent(
  studentId: string,
  sessionType: SessionType,
  date: string = todayInJakarta()
): Promise<ManualResolution> {
  const student = await getStudentById(studentId);
  if (!student) throw new Error('Siswa tidak ditemukan.');
  if (!student.is_active) throw new Error('Siswa ini sedang tidak aktif.');
  const qr = await getActiveQrCodeByStudentId(student.id).catch(() => null);
  const schedule = student.class_id
    ? await getScheduleForSession(date, student.class_id, sessionType)
    : null;
  const duplicate = await findAttendanceRecord({
    studentId: student.id,
    scheduleId: schedule?.id ?? null,
    sessionType,
    date
  });
  return { student, qr, schedule, duplicate, date, sessionType };
}

export function buildManualAttendanceInput(
  resolution: ManualResolution,
  options: BuildInputOptions & { status: AttendanceStatus }
): AttendanceRecordInput {
  if (options.source === 'sync' && !options.syncId) {
    throw new Error('Antrean sync harus memiliki sync_id.');
  }
  return {
    student_id: resolution.student.id,
    schedule_id: resolution.schedule?.id ?? null,
    qr_code_id: resolution.qr?.id ?? null,
    session_type: resolution.sessionType,
    status: options.status,
    source: options.source,
    sync_id: options.syncId ?? null,
    created_by: options.createdBy,
    recorded_at: options.scannedAt,
    notes: options.notes ?? null
  };
}

/** Cari siswa untuk pemilih manual: nama, NIS, atau NISN (maks. `limit` hasil pertama). */
export function searchStudentsForManual(students: Student[], term: string, limit = 30): Student[] {
  const needle = term.trim().toLowerCase();
  const active = students.filter((student) => student.is_active);
  if (!needle) return active.slice(0, limit);
  return active
    .filter(
      (student) =>
        student.full_name.toLowerCase().includes(needle) ||
        (student.nis ?? '').toLowerCase().includes(needle) ||
        (student.nisn ?? '').toLowerCase().includes(needle)
    )
    .slice(0, limit);
}

export interface BuildInputOptions {
  createdBy: string;
  scannedAt: string;
  source: AttendanceSource;
  syncId?: string | null;
  notes?: string | null;
}

export function buildAttendanceInput(
  resolution: QrResolution,
  options: BuildInputOptions
): AttendanceRecordInput {
  if (options.source === 'sync' && !options.syncId) {
    throw new Error('Antrean sync harus memiliki sync_id.');
  }
  return {
    student_id: resolution.student.id,
    schedule_id: resolution.schedule?.id ?? null,
    qr_code_id: resolution.qr.id,
    session_type: resolution.sessionType,
    // Database yang menentukan hadir/terlambat bila ada jadwal dan batas waktu.
    status: 'present',
    source: options.source,
    sync_id: options.source === 'sync' ? options.syncId! : null,
    created_by: options.createdBy,
    recorded_at: options.scannedAt,
    notes: options.notes ?? null
  };
}

/** Duplikat dari unique index dianggap berhasil agar antrean tidak macet. */
export function isDuplicateRecordError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: unknown }).code;
  if (code === '23505') return true;
  const message = errorMessage(error).toLowerCase();
  return (
    message.includes('duplicate key') ||
    message.includes('unique constraint') ||
    message.includes('attendance_records_once_per_schedule')
  );
}
