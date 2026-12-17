import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarCheck, Trophy } from 'lucide-react';
import { ActivityRecapPanel } from '../../components/ActivityRecapPanel';
import { RecapPage } from './RecapPage';

/**
 * Rekap presensi dalam satu tempat: rekap kelas (kehadiran harian) dan
 * rekap kegiatan (per tanggal/kegiatan). Tab kegiatan bisa dibuka langsung
 * dari halaman presensi kegiatan lewat ?kegiatan=<id>.
 */
export function PresensiRekapPage() {
  const [params] = useSearchParams();
  const activityParam = params.get('kegiatan') ?? '';
  const [mode, setMode] = useState<'kelas' | 'kegiatan'>(activityParam ? 'kegiatan' : 'kelas');

  useEffect(() => {
    if (activityParam) setMode('kegiatan');
  }, [activityParam]);

  const tabs = [
    ['kelas', 'Rekap Kelas', CalendarCheck],
    ['kegiatan', 'Rekap Kegiatan', Trophy]
  ] as const;

  return (
    <>
      <div
        className="mb-4 inline-flex rounded-full border border-white/70 bg-white/80 p-1 shadow-card backdrop-blur-xl"
        role="tablist"
        aria-label="Jenis rekap presensi"
      >
        {tabs.map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => setMode(value)}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
              mode === value
                ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-600/30'
                : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden /> {label}
          </button>
        ))}
      </div>
      {mode === 'kelas' ? <RecapPage /> : <ActivityRecapPanel initialActivityId={activityParam} />}
    </>
  );
}
