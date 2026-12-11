import type { LucideIcon } from 'lucide-react';
import {
  Monitor,
  MonitorSmartphone,
  RectangleHorizontal,
  RectangleVertical,
  RotateCw,
  Smartphone,
  Tablet
} from 'lucide-react';
import { Card } from './ui';
import {
  useDisplaySettings,
  useEffectiveMode,
  useEffectiveOrientation,
  type DeviceMode,
  type OrientationMode
} from '../lib/displayMode';

const DEVICE_OPTIONS: Array<{ id: DeviceMode; label: string; hint: string; icon: LucideIcon }> = [
  { id: 'auto', label: 'Otomatis', hint: 'Ikuti perangkat', icon: MonitorSmartphone },
  { id: 'mobile', label: 'HP', hint: 'Drawer + navigasi bawah', icon: Smartphone },
  { id: 'tablet', label: 'Tablet', hint: 'Sidebar ringkas', icon: Tablet },
  { id: 'desktop', label: 'Desktop', icon: Monitor, hint: 'Sidebar penuh + topbar' }
];

const ORIENTATION_OPTIONS: Array<{ id: OrientationMode; label: string; hint: string; icon: LucideIcon }> = [
  { id: 'auto', label: 'Otomatis', hint: 'Ikuti perangkat', icon: RotateCw },
  { id: 'portrait', label: 'Vertikal', hint: 'Potret', icon: RectangleVertical },
  { id: 'landscape', label: 'Horizontal', hint: 'Lanskap', icon: RectangleHorizontal }
];

function OptionTile({
  active,
  label,
  hint,
  icon: Icon,
  onClick
}: {
  active: boolean;
  label: string;
  hint: string;
  icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={`${label} — ${hint}`}
      className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-[11px] font-semibold transition-all duration-200 ${
        active
          ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-lg shadow-brand-600/30'
          : 'bg-white/85 text-slate-600 ring-1 ring-slate-200 hover:-translate-y-0.5 hover:text-brand-800 hover:shadow-card hover:ring-brand-300'
      }`}
    >
      <Icon className="h-6 w-6 shrink-0" aria-hidden />
      <span className={active ? 'block leading-tight' : 'hidden'}>{label}</span>
    </button>
  );
}

/** Kartu pengaturan mode layar: perangkat (HP/Tablet/Desktop) dan orientasi (vertikal/horizontal). */
export function DisplayModeSettings() {
  const [settings, update] = useDisplaySettings();
  const effectiveMode = useEffectiveMode();
  const effectiveOrientation = useEffectiveOrientation();

  return (
    <Card>
      <h2 className="font-heading font-semibold text-slate-900">Mode Tampilan Layar</h2>
      <p className="mt-1 text-sm text-slate-500">
        Aturan tampilan aplikasi ini. Mode **Otomatis** mengikuti perangkat yang digunakan — ubah kapan saja, langsung
        berlaku tanpa memuat ulang.
      </p>
      <p className="mt-2 text-xs font-semibold text-brand-700">
        Saat ini: {effectiveMode === 'mobile' ? 'HP' : effectiveMode === 'tablet' ? 'Tablet' : 'Desktop'} ·{' '}
        {effectiveOrientation === 'portrait' ? 'Vertikal' : 'Horizontal'}
        {settings.device === 'auto' && settings.orientation === 'auto' ? ' (otomatis dari perangkat)' : ' (mode manual)'}
      </p>
      {(settings.device !== 'auto' || settings.orientation !== 'auto') && (
        <button
          type="button"
          onClick={() => update({ device: 'auto', orientation: 'auto' })}
          className="mt-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100"
        >
          Kembalikan ke Otomatis (ikuti perangkat)
        </button>
      )}

      <p className="mt-4 mb-1.5 text-xs font-semibold text-slate-700">Mode perangkat</p>
      <div className="grid grid-cols-4 gap-2" role="tablist" aria-label="Mode perangkat">
        {DEVICE_OPTIONS.map((option) => (
          <OptionTile
            key={option.id}
            active={settings.device === option.id}
            label={option.label}
            hint={option.hint}
            icon={option.icon}
            onClick={() => update({ device: option.id })}
          />
        ))}
      </div>

      <p className="mt-4 mb-1.5 text-xs font-semibold text-slate-700">Orientasi layar</p>
      <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Orientasi layar">
        {ORIENTATION_OPTIONS.map((option) => (
          <OptionTile
            key={option.id}
            active={settings.orientation === option.id}
            label={option.label}
            hint={option.hint}
            icon={option.icon}
            onClick={() => update({ orientation: option.id })}
          />
        ))}
      </div>
    </Card>
  );
}
