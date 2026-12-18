import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildAttendanceInput,
  buildManualAttendanceInput,
  isDuplicateRecordError,
  resolveManualStudent,
  resolveQrPayload
} from '../lib/attendance';
import { insertAttendanceRecord } from '../lib/api';
import { enqueueAttendance, hasPendingAttendance } from '../lib/offline/db';
import { errorMessage } from '../lib/supabase';
import { formatDateTimeJakarta, todayInJakarta } from '../lib/time';
import type { AttendanceStatus, SessionType, Student } from '../lib/types';
import { sessionLabel } from '../lib/validation';
import { useAuth } from './useAuth';
import { useOnline } from './useOnline';
import { useSchoolSettings } from './useSchoolSettings';
import { currentPosition, evaluateGeofence } from '../lib/geofence';
import { hapticError, hapticSelect, hapticSuccess, hapticWarning } from '../lib/haptic';

export interface ScanResult {
  title: string;
  detail: string;
  tone: 'success' | 'warning';
}

function nextSyncId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `sync-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** Logika presensi dari hasil pindai QR, dipakai bersama panel guru dan administrator. */
export function useQrAttendance(sessionType: SessionType, onDataChange?: () => void) {
  const online = useOnline();
  const { user } = useAuth();
  const { settings: schoolSettings } = useSchoolSettings();
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);

  const processingRef = useRef(false);
  const lastScanRef = useRef<{ payload: string; at: number }>({ payload: '', at: 0 });
  const sessionRef = useRef(sessionType);
  const schoolSettingsRef = useRef(schoolSettings);
  const onDataChangeRef = useRef(onDataChange);

  useEffect(() => {
    sessionRef.current = sessionType;
  }, [sessionType]);

  useEffect(() => {
    schoolSettingsRef.current = schoolSettings;
  }, [schoolSettings]);

  useEffect(() => {
    onDataChangeRef.current = onDataChange;
  }, [onDataChange]);

  const clearResult = useCallback(() => setResult(null), []);

  /** null = boleh lanjut; selain itu berisi alasan presensi ditolak (geofence). */
  const geofenceBlock = useCallback(async (studentName: string) => {
    const geoSettings = schoolSettingsRef.current;
    if (!geoSettings?.geofence_enabled) return null;
    const verdict = evaluateGeofence(geoSettings, await currentPosition());
    if (verdict.status === 'no-position') {
      return {
        title: 'Lokasi tidak terbaca',
        detail: 'Aktifkan izin lokasi perangkat untuk presensi scan di dalam pagar sekolah.'
      };
    }
    if (verdict.status === 'no-school-point') {
      return {
        title: 'Titik sekolah belum diatur',
        detail: 'Geofence aktif tetapi koordinat sekolah kosong. Hubungi administrator.'
      };
    }
    if (verdict.status === 'outside') {
      return {
        title: `${studentName} di luar area sekolah`,
        detail: `Jarak Anda dari sekolah ±${verdict.distanceM} m (batas ${verdict.radiusM} m). Presensi tidak dicatat.`
      };
    }
    return null;
  }, []);

  const handlePayload = useCallback(
    async (payload: string) => {
      const now = Date.now();
      if (processingRef.current) return;
      if (payload === lastScanRef.current.payload && now - lastScanRef.current.at < 4000) return;
      processingRef.current = true;
      setProcessing(true);
      setResult(null);

      try {
        const currentSession = sessionRef.current;
        const scannedAt = new Date().toISOString();
        const resolution = await resolveQrPayload(payload, currentSession, todayInJakarta());

        if (resolution.duplicate) {
          hapticWarning();
          setResult({
            tone: 'warning',
            title: `${resolution.student.full_name} sudah tercatat`,
            detail: `${sessionLabel(currentSession)} · ${formatDateTimeJakarta(resolution.duplicate.recorded_at)}`
          });
          lastScanRef.current = { payload, at: now };
          return;
        }

        const block = await geofenceBlock(resolution.student.full_name);
        if (block) {
          hapticWarning();
          setResult({ tone: 'warning', title: block.title, detail: block.detail });
          lastScanRef.current = { payload, at: now };
          return;
        }

        if (!user) throw new Error('Sesi login berakhir. Silakan masuk lagi.');
        const inputOptions = { createdBy: user.id, scannedAt };

        if (online) {
          let recordedAt = scannedAt;
          try {
            const record = await insertAttendanceRecord(
              buildAttendanceInput(resolution, { ...inputOptions, source: 'scanner' })
            );
            recordedAt = record.recorded_at;
          } catch (caught) {
            // Unique index database menjadi jaring terakhir bila dua perangkat memindai bersamaan.
            if (!isDuplicateRecordError(caught)) throw caught;
            hapticWarning();
            setResult({
              tone: 'warning',
              title: `${resolution.student.full_name} sudah tercatat`,
              detail: `${sessionLabel(currentSession)} · presensi untuk sesi ini sudah ada di database`
            });
            lastScanRef.current = { payload, at: now };
            return;
          }
          hapticSuccess();
          setResult({
            tone: 'success',
            title: `${resolution.student.full_name} tersimpan`,
            detail: `${sessionLabel(currentSession)} · ${formatDateTimeJakarta(recordedAt)} · ${
              resolution.schedule ? 'sesuai jadwal' : 'tanpa jadwal aktif'
            }`
          });
          onDataChangeRef.current?.();
        } else {
          if (await hasPendingAttendance(resolution.student.id, currentSession, scannedAt)) {
            hapticWarning();
            setResult({
              tone: 'warning',
              title: `${resolution.student.full_name} sudah dalam antrean`,
              detail: `${sessionLabel(currentSession)} · menunggu sinkronisasi, tidak ditambahkan lagi`
            });
            lastScanRef.current = { payload, at: now };
            return;
          }
          const syncId = nextSyncId();
          await enqueueAttendance({
            sync_id: syncId,
            student_id: resolution.student.id,
            qr_payload: payload,
            session_type: currentSession,
            scanned_at: scannedAt,
            status: 'pending',
            attempts: 0,
            last_error: null,
            created_at: scannedAt
          });
          hapticSelect();
          setResult({
            tone: 'warning',
            title: `${resolution.student.full_name} masuk antrean`,
            detail: `Offline · dikirim saat koneksi kembali · ID ${syncId.slice(0, 8)}`
          });
          onDataChangeRef.current?.();
        }
        lastScanRef.current = { payload, at: now };
      } catch (caught) {
        hapticError();
        setResult({ tone: 'warning', title: 'Kartu belum bisa diproses', detail: errorMessage(caught) });
      } finally {
        processingRef.current = false;
        setProcessing(false);
      }
    },
    [online, user, geofenceBlock]
  );

  /**
   * Presensi manual untuk satu siswa yang dipilih dari daftar — dipakai saat
   * kartu tidak terbaca kamera. Validasi yang sama dengan hasil pindaian:
   * siswa aktif, belum tercatat hari ini, dan geofence sekolah bila aktif.
   */
  const handleManualStudent = useCallback(
    async (student: Student, status: AttendanceStatus = 'present') => {
      const now = Date.now();
      const marker = `manual:${student.id}:${status}`;
      if (processingRef.current) return;
      if (marker === lastScanRef.current.payload && now - lastScanRef.current.at < 4000) return;
      processingRef.current = true;
      setProcessing(true);
      setResult(null);
      const scannedAt = new Date().toISOString();
      const currentSession = sessionRef.current;
      try {
        if (!online) {
          if (await hasPendingAttendance(student.id, currentSession, scannedAt)) {
            hapticWarning();
            setResult({
              tone: 'warning',
              title: `${student.full_name} sudah dalam antrean`,
              detail: `${sessionLabel(currentSession)} · menunggu sinkronisasi, tidak ditambahkan lagi`
            });
            lastScanRef.current = { payload: marker, at: now };
            return;
          }
          const syncId = nextSyncId();
          await enqueueAttendance({
            sync_id: syncId,
            student_id: student.id,
            qr_payload: '',
            manual_status: status,
            entry_source: 'manual',
            session_type: currentSession,
            scanned_at: scannedAt,
            status: 'pending',
            attempts: 0,
            last_error: null,
            created_at: scannedAt
          });
          hapticSelect();
          setResult({
            tone: 'warning',
            title: `${student.full_name} masuk antrean (manual)`,
            detail: `Offline · dikirim saat koneksi kembali · ID ${syncId.slice(0, 8)}`
          });
          onDataChangeRef.current?.();
          lastScanRef.current = { payload: marker, at: now };
          return;
        }

        const resolution = await resolveManualStudent(student.id, currentSession, todayInJakarta());
        if (resolution.duplicate) {
          hapticWarning();
          setResult({
            tone: 'warning',
            title: `${resolution.student.full_name} sudah tercatat`,
            detail: `${sessionLabel(currentSession)} · ${formatDateTimeJakarta(resolution.duplicate.recorded_at)}`
          });
          lastScanRef.current = { payload: marker, at: now };
          return;
        }
        const block = await geofenceBlock(resolution.student.full_name);
        if (block) {
          hapticWarning();
          setResult({ tone: 'warning', title: block.title, detail: block.detail });
          lastScanRef.current = { payload: marker, at: now };
          return;
        }
        if (!user) throw new Error('Sesi login berakhir. Silakan masuk lagi.');
        let recordedAt = scannedAt;
        try {
          const record = await insertAttendanceRecord(
            buildManualAttendanceInput(resolution, {
              createdBy: user.id,
              scannedAt,
              source: 'manual',
              status
            })
          );
          recordedAt = record.recorded_at;
        } catch (caught) {
          if (!isDuplicateRecordError(caught)) throw caught;
          hapticWarning();
          setResult({
            tone: 'warning',
            title: `${resolution.student.full_name} sudah tercatat`,
            detail: `${sessionLabel(currentSession)} · presensi untuk sesi ini sudah ada di database`
          });
          lastScanRef.current = { payload: marker, at: now };
          return;
        }
        hapticSuccess();
        setResult({
          tone: 'success',
          title: `${resolution.student.full_name} tersimpan (manual)`,
          detail: `${sessionLabel(currentSession)} · ${formatDateTimeJakarta(recordedAt)} · ${
            resolution.schedule ? 'sesuai jadwal' : 'tanpa jadwal aktif'
          }`
        });
        onDataChangeRef.current?.();
        lastScanRef.current = { payload: marker, at: now };
      } catch (caught) {
        hapticError();
        setResult({ tone: 'warning', title: 'Presensi manual belum bisa diproses', detail: errorMessage(caught) });
      } finally {
        processingRef.current = false;
        setProcessing(false);
      }
    },
    [online, user, geofenceBlock]
  );

  return { online, handlePayload, handleManualStudent, processing, result, clearResult };
}
