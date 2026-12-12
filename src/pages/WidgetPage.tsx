import { useEffect, useState } from 'react';
import { SCHOOL_NAME } from '../lib/env';
import { requireSupabase } from '../lib/supabase';
import { formatDateTimeJakarta } from '../lib/time';

interface WidgetStats {
  active_students: number;
  present_today: number;
  late_today: number;
  absent_today: number;
  generated_at: string;
}

/**
 * Halaman statistik publik untuk ditempel (embed) di website sekolah.
 * Hanya agregat hari ini dari view public_dashboard_stats — tanpa data per siswa.
 */
export function WidgetPage() {
  const [stats, setStats] = useState<WidgetStats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const { data, error } = await requireSupabase().from('public_dashboard_stats').select('*').maybeSingle();
        if (error) throw new Error(error.message);
        if (alive) setStats(data as WidgetStats);
      } catch {
        if (alive) setFailed(true);
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  const cards = stats
    ? [
        { label: 'Siswa Aktif', value: stats.active_students },
        { label: 'Hadir Hari Ini', value: stats.present_today },
        { label: 'Terlambat', value: stats.late_today },
        { label: 'Tidak Hadir', value: stats.absent_today }
      ]
    : [];

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 px-4 py-8 text-white">
      <img
        src={`${import.meta.env.BASE_URL}logo-sekolah.png`}
        alt=""
        className="h-20 w-20 rounded-3xl bg-white object-contain p-2 shadow-xl"
      />
      <div className="text-center">
        <p className="font-heading text-xl font-bold tracking-wide sm:text-2xl">{SCHOOL_NAME}</p>
        <p className="mt-1 text-sm text-white/70">Statistik Kehadiran Hari Ini</p>
      </div>
      {failed ? (
        <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm ring-1 ring-white/20">
          Statistik belum tersedia. Silakan coba lagi sebentar lagi.
        </p>
      ) : stats ? (
        <>
          <div className="grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
            {cards.map((card) => (
              <div
                key={card.label}
                className="rounded-3xl bg-white/10 px-4 py-5 text-center ring-1 ring-white/20 backdrop-blur"
              >
                <p className="font-heading text-3xl font-bold tabular-nums sm:text-4xl">{card.value}</p>
                <p className="mt-1 text-[11px] font-semibold tracking-wider text-white/70 uppercase">{card.label}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-white/60">
            Diperbarui {formatDateTimeJakarta(stats.generated_at)} · Presensi Digital {SCHOOL_NAME}
          </p>
        </>
      ) : (
        <p className="text-sm text-white/70">Memuat statistik…</p>
      )}
    </div>
  );
}
