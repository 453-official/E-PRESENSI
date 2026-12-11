import { useEffect, useState } from 'react';

export type DeviceMode = 'auto' | 'mobile' | 'tablet' | 'desktop';
export type OrientationMode = 'auto' | 'portrait' | 'landscape';
export type EffectiveMode = 'mobile' | 'tablet' | 'desktop';

export interface DisplaySettings {
  device: DeviceMode;
  orientation: OrientationMode;
}

const KEY = 'presensi-display-mode-v1';
const EVENT = 'presensi-display-changed';
const DEFAULTS: DisplaySettings = { device: 'auto', orientation: 'auto' };

export function loadDisplaySettings(): DisplaySettings {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<DisplaySettings>;
    return {
      device:
        parsed.device === 'mobile' || parsed.device === 'tablet' || parsed.device === 'desktop'
          ? parsed.device
          : 'auto',
      orientation:
        parsed.orientation === 'portrait' || parsed.orientation === 'landscape' ? parsed.orientation : 'auto'
    };
  } catch {
    return DEFAULTS;
  }
}

export function saveDisplaySettings(next: DisplaySettings) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // abaikan
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useDisplaySettings() {
  const [settings, setSettings] = useState<DisplaySettings>(loadDisplaySettings);
  useEffect(() => {
    applyViewportEmulation(loadDisplaySettings().device);
    const onChange = () => setSettings(loadDisplaySettings());
    window.addEventListener(EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);
  const update = (patch: Partial<DisplaySettings>) => {
    const next = { ...settings, ...patch };
    saveDisplaySettings(next);
    applyViewportEmulation(next.device);
    setSettings(next);
  };
  return [settings, update] as const;
}

export function useViewportWidth(): number {
  const [width, setWidth] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1280));
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);
  return width;
}

/**
 * Deteksi ulang perangkat setiap kali halaman berganti (mis. masuk Kartu QR Code):
 * menerapkan kembali emulasi viewport mode manual dan memicu perhitungan ulang layout.
 */
export function useRedetectOnRoute(pathname: string, device: DeviceMode) {
  useEffect(() => {
    applyViewportEmulation(device);
    // Membuat hook lebar/efektif menghitung ulang dari kondisi perangkat saat ini.
    window.dispatchEvent(new Event('resize'));
  }, [pathname, device]);
}

/**
 * Mode otomatis dari lebar viewport DAN kemampuan perangkat: perangkat sentuh
 * (HP/tablet) tidak dianggap desktop meski layarnya lebar (mis. tablet lanskap).
 */
export function resolveMode(width: number, touch: boolean): EffectiveMode {
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  if (touch && width < 1440) return 'tablet';
  return 'desktop';
}

/** Mode efektif: pilihan manual menang; 'auto' mengikuti perangkat yang digunakan. */
export function useEffectiveMode(): EffectiveMode {
  const [settings] = useDisplaySettings();
  const width = useViewportWidth();
  const [touch, setTouch] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const onChange = () => setTouch(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  if (settings.device !== 'auto') return settings.device;
  return resolveMode(width, touch);
}

/**
 * Emulasi viewport untuk mode manual di perangkat sentuh, seperti "situs desktop":
 * lebar tata letak dipaksa sesuai mode sehingga SEMUA breakpoint halaman mengikuti,
 * bukan hanya navigasi. Di browser desktop meta viewport diabaikan.
 */
export function applyViewportEmulation(device: DeviceMode) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  const width = device === 'mobile' ? 'device-width' : device === 'tablet' ? '820' : device === 'desktop' ? '1280' : 'device-width';
  const next = `width=${width}, initial-scale=1.0, viewport-fit=cover`;
  if (meta.getAttribute('content') !== next) meta.setAttribute('content', next);
}

/** Orientasi efektif: pilihan manual menang; 'auto' mengikuti orientasi perangkat saat ini. */
export function useEffectiveOrientation(): 'portrait' | 'landscape' {
  const [settings] = useDisplaySettings();
  const [natural, setNatural] = useState<'portrait' | 'landscape'>(() =>
    typeof window !== 'undefined' && window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait'
  );
  useEffect(() => {
    const onResize = () =>
      setNatural(window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait');
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return settings.orientation === 'auto' ? natural : settings.orientation;
}
