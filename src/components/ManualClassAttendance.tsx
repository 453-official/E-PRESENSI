import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCheck, ClipboardCheck, Search } from 'lucide-react';
import { Badge, Button, Card, ErrorBanner, InfoBanner, SelectInput, TextInput } from './ui';
import {
  buildManualAttendanceInput,
  resolveManualStudent
} from '../lib/attendance';
import { insertAttendanceRecord, updateAttendanceRecordStatus } from '../lib/api';
import {
  enqueueAttendance,
  hasPendingAttendance,
  listPendingAttendance,
  removePendingAttendance,
  type PendingAttendance
} from '../lib/offline/db';
import { errorMessage } from '../lib/supabase';
import { formatTimeJakarta, todayInJakarta } from '../lib/time';
import { sessionLabel, statusLabel } from '../lib/validation';
import type {
  AttendanceRecord,
  AttendanceSchedule,
  AttendanceStatus,
  ClassRow,
  SessionType,
  Student
} from '../lib/types';

const TAP_STATUSES: Array<{ value: AttendanceStatus; label: string; activeClass: string }> = [
  { value: 'present', label: 'Hadir', activeClass: 'bg-emerald-600 text-white' },
  { value: 'excused', label: 'Izin', activeClass: 'bg-sky-600 text-white' },
  { value: 'sick', label: 'Sakit', activeClass: 'bg-violet-600 text-white' },
  { value: 'absent', label: 'Alpa', activeClass: 'bg-rose-600 text-white' }
];

/** Inisial nama siswa untuk avatar ringkas. */
function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Warna avatar mengikuti status tercatat siswa. */
function avatarTone(status: AttendanceStatus | 'pending' | null): string {
  switch (status) {
    case 'present':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    case 'late':
      return 'bg-amber-50 text-amber-700 ring-amber-200';
    case 'excused':
      return 'bg-sky-50 text-sky-700 ring-sky-200';
    case 'sick':
      return 'bg-violet-50 text-violet-700 ring-violet-200';
    case 'absent':
      return 'bg-rose-50 text-rose-700 ring-rose-200';
    case 'pending':
      return 'bg-slate-100 text-slate-600 ring-slate-200';
    default:
      return 'bg-slate-50 text-slate-400 ring-slate-200';
  }
}

function nextSyncId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `sync-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Absensi kelas manual tanpa kartu: guru memilih kelas, lalu mengetuk
 * status tiap siswa. "Hadir" dicatat sebagai presensi manual (status
 * terlambat/hadir ditentukan database dari jadwal), izin/sakit/alpa
 * dicatat apa adanya. Offline, ketukan masuk antrean IndexedDB dan
 * terkirim saat sinkronisasi — sama seperti hasil pindaian.
 */
export function ManualClassAttendance({
  date,
  sessionType,
  students,
  classes,
  schedules,
  records,
  userId,
  online,
  onSaved
}: {
  date: string;
  sessionType: SessionType;
  students: Student[];
  classes: ClassRow[];
  schedules: AttendanceSchedule[];
  records: AttendanceRecord[];
  userId: string | null;
  online: boolean;
  onSaved: () => void;
}) {
  const [classId, setClassId] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [rosterQuery, setRosterQuery] = useState('');
  const [onlyUnmarked, setOnlyUnmarked] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAttendance[]>([]);
  const isToday = date === todayInJakarta();

  const loadPending = useCallback(async () => {
    try {
      setPending(await listPendingAttendance());
    } catch {
      setPending([]);
    }
  }, []);

  useEffect(() => {
    void loadPending();
  }, [loadPending, date, sessionType, records.length]);

  useEffect(() => {
    setRosterQuery('');
    setOnlyUnmarked(false);
  }, [classId]);

  useEffect(() => {
    if (classId || classes.length === 0) return;
    const firstWithStudents =
      classes.find((item) => students.some((student) => student.is_active && student.class_id === item.id)) ??
      classes[0];
    if (firstWithStudents) setClassId(firstWithStudents.id);
  }, [classId, classes, students]);

  const roster = useMemo(
    () =>
      students
        .filter((student) => student.is_active && student.class_id === classId)
        .sort((a, b) => a.full_name.localeCompare(b.full_name, 'id')),
    [students, classId]
  );

  const schedule = useMemo(
    () =>
      schedules.find(
        (item) => item.class_id === classId && item.session_type === sessionType && item.is_active
      ) ?? null,
    [schedules, classId, sessionType]
  );

  const recordByStudent = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const record of records) {
      if (!map.has(record.student_id)) map.set(record.student_id, record);
    }
    return map;
  }, [records]);

  const pendingByStudent = useMemo(() => {
    const map = new Map<string, PendingAttendance>();
    for (const entry of pending) {
      if (entry.session_type !== sessionType) continue;
      if (todayInJakarta(new Date(entry.scanned_at)) !== date) continue;
      if (entry.entry_source !== 'manual' && entry.qr_payload) continue;
      if (!map.has(entry.student_id)) map.set(entry.student_id, entry);
    }
    return map;
  }, [pending, sessionType, date]);

  const effectiveStatus = (studentId: string): AttendanceStatus | 'pending' | null => {
    const record = recordByStudent.get(studentId);
    if (record) return record.status;
    if (pendingByStudent.has(studentId)) return 'pending';
    return null;
  };

  const rosterQueryText = rosterQuery.trim().toLowerCase();
  const visibleRoster = roster.filter((student) => {
    if (onlyUnmarked && (recordByStudent.has(student.id) || pendingByStudent.has(student.id))) return false;
    if (!rosterQueryText) return true;
    return [student.full_name, student.nis ?? '', student.nisn ?? '']
      .join(' ')
      .toLowerCase()
      .includes(rosterQueryText);
  });

  const counts = useMemo(() => {
    const tally = { present: 0, late: 0, excused: 0, sick: 0, absent: 0, pending: 0, empty: 0 };
    for (const student of roster) {
      const status = effectiveStatus(student.id);
      if (status === null) tally.empty += 1;
      else if (status === 'pending') tally.pending += 1;
      else tally[status] += 1;
    }
    return tally;
    // effectiveStatus membaca map hasil memo di atas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roster, recordByStudent, pendingByStudent]);

  /** Menyimpan satu status tanpa mengurus indikator sibuk; dipakai ketukan & isi massal. */
  const applyStatus = async (student: Student, status: AttendanceStatus) => {
    const existing = recordByStudent.get(student.id);
    const queued = pendingByStudent.get(student.id);
    const nowIso = new Date().toISOString();
    if (existing) {
      if (existing.status === status) return;
      if (existing.status === 'late' && status === 'present') return;
      if (!online) {
        setLocalError(
          `Catatan ${student.full_name} sudah tersimpan di server; perubahan status perlu internet.`
        );
        return;
      }
      await updateAttendanceRecordStatus(existing.id, status);
    } else if (queued) {
      const queuedStatus = queued.manual_status ?? 'present';
      if (queuedStatus === status) return;
      if (!online) {
        if (queued.id != null) await removePendingAttendance(queued.id);
        await enqueueAttendance({
          sync_id: nextSyncId(),
          student_id: student.id,
          qr_payload: '',
          manual_status: status,
          entry_source: 'manual',
          session_type: sessionType,
          scanned_at: queued.scanned_at,
          status: 'pending',
          attempts: 0,
          last_error: null,
          created_at: queued.created_at
        });
      } else {
        if (!userId) throw new Error('Sesi login berakhir. Silakan masuk lagi.');
        const resolution = await resolveManualStudent(student.id, sessionType, date);
        if (!resolution.duplicate) {
          await insertAttendanceRecord(
            buildManualAttendanceInput(resolution, {
              createdBy: userId,
              scannedAt: nowIso,
              source: 'manual',
              status
            })
          );
        }
        if (queued.id != null) await removePendingAttendance(queued.id);
      }
    } else if (online) {
      if (!userId) throw new Error('Sesi login berakhir. Silakan masuk lagi.');
      const resolution = await resolveManualStudent(student.id, sessionType, date);
      if (!resolution.duplicate) {
        await insertAttendanceRecord(
          buildManualAttendanceInput(resolution, {
            createdBy: userId,
            scannedAt: nowIso,
            source: 'manual',
            status
          })
        );
      }
    } else {
      if (await hasPendingAttendance(student.id, sessionType, nowIso)) return;
      await enqueueAttendance({
        sync_id: nextSyncId(),
        student_id: student.id,
        qr_payload: '',
        manual_status: status,
        entry_source: 'manual',
        session_type: sessionType,
        scanned_at: nowIso,
        status: 'pending',
        attempts: 0,
        last_error: null,
        created_at: nowIso
      });
    }
  };

  const tapStatus = async (student: Student, status: AttendanceStatus) => {
    if (!isToday || busyId || bulkBusy) return;
    setBusyId(student.id);
    setLocalError(null);
    try {
      await applyStatus(student, status);
      onSaved();
      await loadPending();
    } catch (caught) {
      setLocalError(errorMessage(caught));
    } finally {
      setBusyId(null);
    }
  };

  /** Isi Hadir untuk semua siswa yang belum punya catatan/antrean. */
  const markRemainingPresent = async () => {
    if (!isToday || bulkBusy || busyId) return;
    const targets = roster.filter(
      (student) => !recordByStudent.has(student.id) && !pendingByStudent.has(student.id)
    );
    if (targets.length === 0) return;
    if (!window.confirm(`Tandai Hadir untuk ${targets.length} siswa yang belum dicatat?`)) return;
    setBulkBusy(true);
    setLocalError(null);
    try {
      for (const student of targets) {
        await applyStatus(student, 'present');
      }
      onSaved();
      await loadPending();
    } catch (caught) {
      setLocalError(errorMessage(caught));
      onSaved();
      await loadPending();
    } finally {
      setBulkBusy(false);
    }
  };

  const recordedCount = roster.length - counts.empty;
  const progressPct = roster.length > 0 ? Math.round((recordedCount / roster.length) * 100) : 0;

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
            <ClipboardCheck className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-semibold text-slate-900">Absensi kelas manual</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Tanpa kartu: pilih kelas, lalu ketuk status tiap siswa. Kartu QR tetap untuk kegiatan luar sekolah.
            </p>
          </div>
        </div>
        <Badge tone={online ? 'success' : 'warning'}>{online ? 'Online' : 'Offline · antre'}</Badge>
      </div>

      {!isToday && (
        <div className="mt-3">
          <InfoBanner>Absensi manual hanya untuk hari ini. Pilih tanggal hari ini untuk mengetuk status siswa.</InfoBanner>
        </div>
      )}
      <ErrorBanner message={localError} />

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] flex-1 sm:max-w-xs">
          <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="manual-class-select">
            Kelas
          </label>
          <SelectInput id="manual-class-select" value={classId} onChange={(event) => setClassId(event.target.value)}>
            <option value="">Pilih kelas</option>
            {classes.map((item) => {
              const total = students.filter((student) => student.is_active && student.class_id === item.id).length;
              return (
                <option key={item.id} value={item.id}>
                  {item.name}
                  {total > 0 ? ` · ${total} siswa` : ''}
                </option>
              );
            })}
          </SelectInput>
        </div>
        <p className="max-w-md text-xs text-slate-500">
          {schedule
            ? `Jadwal ${sessionLabel(sessionType).toLowerCase()}: mulai ${schedule.expected_at} WIB${
                schedule.late_threshold_at ? ` · batas terlambat ${schedule.late_threshold_at} WIB` : ''
              } — status hadir/terlambat mengikuti jam ketuk.`
            : 'Belum ada jadwal kelas ini: catatan tetap tersimpan sebagai hadir lewat ketukan.'}
        </p>
      </div>

      {roster.length > 0 && (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-semibold text-slate-600">
            <span>
              {recordedCount} dari {roster.length} siswa tercatat
            </span>
            <span className="flex flex-wrap gap-x-1.5 text-[11px] font-bold">
              <span className="text-emerald-700">Hadir {counts.present}</span>
              {counts.late > 0 && <span className="text-amber-700">· Terlambat {counts.late}</span>}
              <span className="text-sky-700">· Izin {counts.excused}</span>
              <span className="text-violet-700">· Sakit {counts.sick}</span>
              <span className="text-rose-700">· Alpa {counts.absent}</span>
              {counts.pending > 0 && <span className="text-amber-700">· Antre {counts.pending}</span>}
            </span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-label="Kemajuan absensi manual"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {roster.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-48 flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <TextInput
              value={rosterQuery}
              onChange={(event) => setRosterQuery(event.target.value)}
              placeholder="Cari siswa, NIS, NISN…"
              aria-label="Cari siswa pada absensi manual"
              className="pl-9"
            />
          </div>
          <Button
            variant={onlyUnmarked ? 'primary' : 'secondary'}
            onClick={() => setOnlyUnmarked((value) => !value)}
            aria-pressed={onlyUnmarked}
          >
            Belum dicatat ({counts.empty})
          </Button>
          <Button
            variant="secondary"
            onClick={() => void markRemainingPresent()}
            disabled={!isToday || bulkBusy || counts.empty === 0}
            loading={bulkBusy}
          >
            <CheckCheck className="h-4 w-4" /> Tandai Hadir semua
          </Button>
        </div>
      )}

      {roster.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          {classId ? 'Tidak ada siswa aktif pada kelas ini.' : 'Pilih kelas terlebih dahulu.'}
        </p>
      ) : visibleRoster.length === 0 ? (
        <p className="mt-3 rounded-xl bg-slate-50 px-3 py-6 text-center text-sm text-slate-500">
          Tidak ada siswa yang cocok dengan pencarian atau filter.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {visibleRoster.map((student) => {
            const record = recordByStudent.get(student.id);
            const queued = pendingByStudent.get(student.id);
            const current: AttendanceStatus | 'pending' | null = record
              ? record.status
              : queued
                ? 'pending'
                : null;
            const metaText = record
              ? `${statusLabel(record.status)} · ${formatTimeJakarta(record.recorded_at)} · ${
                  record.source === 'manual'
                    ? 'manual'
                    : record.source === 'scanner' || record.source === 'sync'
                      ? 'kartu'
                      : record.source
                }`
              : queued
                ? `Antre offline (${statusLabel(queued.manual_status ?? 'present')})`
                : 'Belum dicatat';
            return (
              <li
                key={student.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white px-3 py-2.5 transition hover:border-slate-200 hover:shadow-sm"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-bold ring-1 ${avatarTone(current)}`}
                    aria-hidden
                  >
                    {initialsOf(student.full_name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{student.full_name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {student.nis ? `NIS ${student.nis} · ` : ''}
                      {metaText}
                    </p>
                  </div>
                </div>
                <div
                  className="flex w-full items-center gap-1.5 sm:w-auto"
                  role="group"
                  aria-label={`Status ${student.full_name}`}
                >
                  {TAP_STATUSES.map((option) => {
                    const isActive =
                      current === option.value ||
                      (current === 'pending' && (queued?.manual_status ?? 'present') === option.value);
                    return (
                      <button
                        key={option.value}
                        type="button"
                        disabled={!isToday || bulkBusy || busyId === student.id}
                        aria-pressed={isActive}
                        onClick={() => void tapStatus(student, option.value)}
                        className={`flex-1 rounded-xl px-2.5 py-2 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none ${
                          isActive
                            ? `${option.activeClass} shadow-sm ring-1 ring-black/10 ring-inset`
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {busyId === student.id ? '…' : option.label}
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

