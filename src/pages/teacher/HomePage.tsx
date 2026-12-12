import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge, Card, EmptyState, ErrorBanner, LoadingState, PageHeader, StatCard } from '../../components/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuth } from '../../hooks/useAuth';
import { getAcademicYears, getClasses, getRecords, getStudents } from '../../lib/api';
import { formatDateTimeJakarta, formatTimeJakarta, todayInJakarta } from '../../lib/time';
import { countPendingAttendance, getSyncState } from '../../lib/offline/db';
import { statusLabel } from '../../lib/validation';

export function HomePage() {
  const { profile } = useAuth();
  const today = todayInJakarta();
  const [queueCount, setQueueCount] = useState(0);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      try {
        const [count, lastSync] = await Promise.all([countPendingAttendance(), getSyncState('last_sync')]);
        if (alive) {
          setQueueCount(count);
          setLastSyncAt(lastSync);
        }
      } catch {
        // Antrean tidak terbaca; kartu tetap tampil dengan hitungan terakhir.
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 10000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);
  const { data, loading, error } = useAsyncData(async () => {
    const [records, classes, years, students] = await Promise.all([
      getRecords({ from: today, to: today, limit: 5 }),
      getClasses(),
      getAcademicYears(),
      getStudents()
    ]);
    return { records, classes, years, students };
  }, []);

  return (
    <>
      <PageHeader title="Beranda" subtitle={`Halo, ${profile?.full_name ?? 'Guru'}. ${today} (Asia/Jakarta)`} />
      <ErrorBanner message={error} />
      {loading && <LoadingState />}
      {!loading && data && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Kelas terdaftar" value={data.classes.length} />
            <StatCard label="Presensi hari ini" value={data.records.length} />
          </div>

          <Card>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm text-slate-500">Antrean offline</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {queueCount} presensi menunggu sinkronisasi
                </p>
                <p className="text-xs text-slate-500">
                  Terakhir sinkron: {lastSyncAt ? formatDateTimeJakarta(lastSyncAt) : 'belum pernah'}
                </p>
              </div>
              <Link to="/teacher/sync" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700">
                Sinkronkan <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Card>

          <Card>
            <p className="text-sm text-slate-500">Tahun pelajaran aktif</p>
            <p className="mt-1 font-semibold text-slate-900">
              {data.years.find((year) => year.is_active)?.name ?? 'Belum ditentukan'}
            </p>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">Catatan terakhir</h2>
              <Link to="/teacher/history" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
                Riwayat <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            {data.records.length === 0 ? (
              <EmptyState title="Belum ada catatan hari ini" description="Presensi akan tampil setelah kartu siswa dipindai." />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.records.map((record) => (
                  <li key={record.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="min-w-0 truncate font-medium">
                      {data.students.find((student) => student.id === record.student_id)?.full_name ?? '-'}
                    </span>
                    <span className="shrink-0 text-slate-500">{formatTimeJakarta(record.recorded_at)}</span>
                    <Badge tone={record.status === 'late' ? 'warning' : 'success'}>{statusLabel(record.status)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
