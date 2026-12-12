import { useEffect, useState } from 'react';
import { readText, writeText, STORAGE_KEYS } from './storage';

export type DeviceMode = 'auto' | 'mobile' | 'tablet' | 'desktop';
export type OrientationMode = 'auto' | 'portrait' | 'landscape';
export type EffectiveMode = 'mobile' | 'tablet' | 'desktop';

export interface DisplaySettings {
  device: DeviceMode;
  orientation: OrientationMode;
}

const KEY = STORAGE_KEYS.displayMode;
const EVENT = 'presensi-display-changed';
const DEFAULTS: DisplaySettings = { device: 'auto', orientation: 'auto' };

export function loadDisplaySettings(): DisplaySettings {
  try {
    const raw = readText(KEY);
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
  writeText(KEY, JSON.stringify(next));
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

/**
 * Lebar tata letak efektif: mode "situs desktop" di HP bisa melaporkan viewport 980 px
 * padahal layar fisiknya sempit. Ukuran fisik layarlah yang menentukan mode perangkat.
 */
export function layoutWidth(viewportWidth: number, screenWidth: number, screenHeight: number): number {
  const physicalShort =
    screenWidth > 0 && screenHeight > 0 ? Math.min(screenWidth, screenHeight) : viewportWidth;
  return Math.max(1, Math.min(viewportWidth, physicalShort));
}

/** Mode efektif: selalu mengikuti perangkat yang digunakan (override manual lama diabaikan). */
export function useEffectiveMode(): EffectiveMode {
  const viewportWidth = useViewportWidth();
  const width =
    typeof window !== 'undefined'
      ? layoutWidth(viewportWidth, window.screen?.width ?? 0, window.screen?.height ?? 0)
      : viewportWidth;
  const [touch, setTouch] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const onChange = () => setTouch(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return resolveMode(width, touch);
}

/**
 * Emulasi viewport untuk mode manual di perangkat sentuh, seperti "situs desktop":
 * lebar tata letak dipaksa sesuai mode sehingga SEMUA breakpoint halaman mengikuti,
 * bukan hanya navigasi. Di browser desktop meta viewport diabaikan.
 */
export function applyViewportEmulation(_device: DeviceMode) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  // Selalu pakai lebar perangkat asli: memaksa lebar desktop di HP membuat
  // seluruh aplikasi mengecil (tampak kosong). Mode manual hanya mengatur layout.
  const natural = 'width=device-width, initial-scale=1.0, viewport-fit=cover';
  if (meta.getAttribute('content') !== natural) meta.setAttribute('content', natural);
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
