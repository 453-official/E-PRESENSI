import { useState } from 'react';
import { AttendanceSessionPage } from './AttendanceSessionPage';

/** Presensi kelas: satu halaman dengan pilihan sesi masuk/pulang. */
export function PresensiKelasPage() {
  const [session, setSession] = useState<'check_in' | 'check_out'>('check_in');
  return (
    <>
      <div
        className="mb-4 inline-flex rounded-full border border-white/70 bg-white/80 p-1 shadow-card backdrop-blur-xl"
        role="tablist"
        aria-label="Sesi presensi kelas"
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
            aria-selected={session === value}
            onClick={() => setSession(value)}
            className={`min-h-10 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
              session === value
                ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-600/30'
                : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <AttendanceSessionPage key={session} sessionType={session} />
    </>
  );
}
