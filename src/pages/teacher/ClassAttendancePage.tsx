import { useState } from 'react';
import { ErrorBanner, InfoBanner, LoadingState, PageHeader } from '../../components/ui';
import { ManualClassAttendance } from '../../components/ManualClassAttendance';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuth } from '../../hooks/useAuth';
import { useOnline } from '../../hooks/useOnline';
import { getClasses, getRecords, getSchedules, getStudents } from '../../lib/api';
import { loadWithSnapshot } from '../../lib/offlineSnapshot';
import { formatDisplayDate, todayInJakarta } from '../../lib/time';
import type { SessionType } from '../../lib/types';
import { sessionLabel } from '../../lib/validation';

/**
 * Absensi kelas manual untuk guru — tanpa kartu.
 * Kartu QR dipakai untuk kegiatan di luar sekolah/agenda khusus lewat
 * halaman Scanner; presensi harian di kelas cukup ketuk status di sini.
 * Bekerja juga offline: daftar siswa terakhir dipakai dari salinan
 * perangkat dan ketukan masuk antrean sinkronisasi.
 */
export function ClassAttendancePage() {
  const [sessionType, setSessionType] = useState<SessionType>('check_in');
  const [staleData, setStaleData] = useState(false);
  const { user } = useAuth();
  const online = useOnline();
  const date = todayInJakarta();

  const { data, loading, error, reload } = useAsyncData(async () => {
    const result = await loadWithSnapshot(`teacher-class-${sessionType}`, async () => {
      const [students, classes, schedules, records] = await Promise.all([
        getStudents(),
        getClasses(),
        getSchedules(date),
        getRecords({ sessionType, from: date, to: date, limit: 500 })
      ]);
      return { students, classes, schedules, records };
    });
    setStaleData(result.stale);
    return result.data;
  }, [date, sessionType]);

  return (
    <>
      <PageHeader
        title="Absensi Kelas Manual"
        subtitle={`${formatDisplayDate(date)} · ${sessionLabel(sessionType).toLowerCase()} tanpa kartu. Ketuk status tiap siswa; offline tetap bisa, catatan masuk antrean.`}
      />
      <div
        className="mb-4 inline-flex rounded-full border border-white/70 bg-white/80 p-1 shadow-card backdrop-blur-xl"
        role="tablist"
        aria-label="Sesi absensi kelas"
      >
        {(
          [
            ['check_in', 'Masuk'],
            ['check_out', 'Pulang']
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={sessionType === value}
            onClick={() => setSessionType(value)}
            className={`min-h-10 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
              sessionType === value
                ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-600/30'
                : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <ErrorBanner message={error} />
      {staleData && (
        <div className="mb-4">
          <InfoBanner>Mode offline: daftar siswa dan catatan terakhir dari perangkat ini ditampilkan. Ketukan tetap dicatat ke antrean.</InfoBanner>
        </div>
      )}
      {loading && <LoadingState />}
      {data && (
        <ManualClassAttendance
          date={date}
          sessionType={sessionType}
          students={data.students}
          classes={data.classes}
          schedules={data.schedules}
          records={data.records}
          userId={user?.id ?? null}
          online={online}
          onSaved={reload}
        />
      )}
    </>
  );
}
