/**
 * Akses localStorage terpusat: semua kunci penyimpanan lokal aplikasi lewat sini,
 * dengan penanganan error seragam (mode privat / kuota penuh tidak boleh memecah UI).
 */

export function readText(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeText(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function readJson<T>(key: string, fallback: T): T {
  const raw = readText(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): boolean {
  try {
    return writeText(key, JSON.stringify(value));
  } catch {
    return false;
  }
}

/** Kunci penyimpanan lokal yang dipakai aplikasi (satu tempat untuk melihat semuanya). */
export const STORAGE_KEYS = {
  sidebarCollapsed: 'presensi-sidebar-collapsed',
  sidebarCollapsedGuru: 'presensi-sidebar-collapsed-guru',
  deviceId: 'presensi-device-id',
  displayMode: 'presensi-display-mode-v1',
  cardTemplate: 'presensi-card-template-v1',
  certificateTemplate: 'presensi-certificate-template-v1',
  certPresetFavorites: 'presensi-cert-preset-favorites-v1',
  certPresetRecent: 'presensi-cert-preset-recent-v1',
  certSavedTemplates: 'presensi-cert-saved-templates-v1',
  studioCurrent: 'presensi-studio-current-v1',
  studioMyPresets: 'presensi-card-model-saya-v1',
  cardProjects: 'presensi-card-projects-v1',
  studioCustomTemplates: 'presensi-studio-templates-v1',
  studioFavorites: 'presensi-studio-favorites-v1',
  studioHidden: 'presensi-studio-hidden-v1',
  studioDefault: 'presensi-studio-default-v1',
  studioHistory: 'presensi-studio-history-v1'
} as const;
