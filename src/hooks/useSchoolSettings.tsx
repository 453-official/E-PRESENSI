import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';
import { getSchoolSettings } from '../lib/api';
import { SCHOOL_NAME } from '../lib/env';
import { schoolLogoUrl } from '../lib/school';
import type { SchoolSettings } from '../lib/types';
import { loadSnapshot, saveSnapshot } from '../lib/offlineSnapshot';

interface SchoolSettingsContextValue {
  settings: SchoolSettings | null;
  schoolName: string;
  logoUrl: string | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

const SchoolSettingsContext = createContext<SchoolSettingsContextValue | null>(null);

export function SchoolSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const fresh = await getSchoolSettings();
      saveSnapshot('school-settings', fresh);
      setSettings(fresh);
    } catch {
      // Offline: pakai salinan terakhir bila ada; selain itu nama bawaan.
      setSettings(loadSnapshot<SchoolSettings>('school-settings'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<SchoolSettingsContextValue>(
    () => ({
      settings,
      schoolName: settings?.school_name?.trim() || SCHOOL_NAME,
      logoUrl:
        schoolLogoUrl(settings?.logo_path ?? null, settings?.updated_at ?? null) ??
        `${import.meta.env.BASE_URL}logo-sekolah.png`,
      loading,
      refresh
    }),
    [settings, loading, refresh]
  );

  return <SchoolSettingsContext.Provider value={value}>{children}</SchoolSettingsContext.Provider>;
}

export function useSchoolSettings(): SchoolSettingsContextValue {
  const context = useContext(SchoolSettingsContext);
  if (!context) throw new Error('useSchoolSettings harus dipakai di dalam SchoolSettingsProvider');
  return context;
}
