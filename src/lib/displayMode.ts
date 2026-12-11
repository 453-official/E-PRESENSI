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
    setSettings(next);
  };
  return [settings, update] as const;
}

export function useViewportWidth(): number {
  const [width, setWidth] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1280));
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return width;
}

/** Mode efektif: pilihan manual menang; 'auto' mengikuti lebar viewport perangkat. */
export function useEffectiveMode(): EffectiveMode {
  const [settings] = useDisplaySettings();
  const width = useViewportWidth();
  if (settings.device !== 'auto') return settings.device;
  return width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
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
