import { RotateCw } from 'lucide-react';
import { Card } from './ui';
import { useDisplaySettings, useEffectiveMode, useEffectiveOrientation } from '../lib/displayMode';

/** Kartu pengaturan mode layar: perangkat (HP/Tablet/Desktop) dan orientasi (vertikal/horizontal). */
export function DisplayModeSettings() {
  const [settings, update] = useDisplaySettings();
  const effectiveMode = useEffectiveMode();
  const effectiveOrientation = useEffectiveOrientation();

  return (
    <Card>
      <h2 className="font-heading font-semibold text-slate-900">Mode Tampilan Layar</h2>
      <p className="mt-1 text-sm text-slate-500">
        Tampilan aplikasi selalu mengikuti perangkat yang sedang dipakai (HP, tablet, atau desktop) dan berputar
        mengikuti sensor. Tidak perlu diatur manual.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <div className="rounded-2xl bg-brand-50 px-4 py-3 ring-1 ring-brand-200">
          <p className="text-[11px] font-semibold tracking-wider text-brand-700 uppercase">Mode perangkat</p>
          <p className="mt-0.5 text-sm font-semibold text-brand-900">
            {effectiveMode === 'mobile' ? 'HP' : effectiveMode === 'tablet' ? 'Tablet' : 'Desktop'} (otomatis)
          </p>
        </div>
        <div className="rounded-2xl bg-brand-50 px-4 py-3 ring-1 ring-brand-200">
          <p className="text-[11px] font-semibold tracking-wider text-brand-700 uppercase">Orientasi</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-brand-900">
            <RotateCw className="h-4 w-4" aria-hidden />
            {effectiveOrientation === 'portrait' ? 'Vertikal' : 'Horizontal'} (sensor)
          </p>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Jika aplikasi tidak ikut berputar, pastikan 'Putar otomatis' aktif di panel kontrol HP. Tata letak menyesuaikan
        lebar layar secara otomatis.
      </p>
      {(settings.device !== 'auto' || settings.orientation !== 'auto') && (
        <button
          type="button"
          onClick={() => update({ device: 'auto', orientation: 'auto' })}
          className="mt-3 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100"
        >
          Kembalikan ke Otomatis (ikuti perangkat)
        </button>
      )}
    </Card>
  );
}
