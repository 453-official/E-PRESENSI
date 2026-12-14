import { readJson, STORAGE_KEYS, writeJson } from './storage';
import type { Profile } from './types';

/**
 * Salinan data terakhir di perangkat untuk mode offline.
 * Aplikasi tetap bisa dibuka dan presensi tetap bisa dicatat tanpa
 * internet: data dibaca dari salinan ini, dan catatan baru masuk antrean
 * IndexedDB untuk dikirim saat koneksi kembali.
 */
const SNAPSHOT_PREFIX = 'presensi-snapshot-';

export function saveSnapshot<T>(key: string, data: T): void {
  try {
    writeJson(`${SNAPSHOT_PREFIX}${key}`, data);
  } catch {
    // Kuota penuh tidak boleh memecah halaman.
  }
}

export function loadSnapshot<T>(key: string): T | null {
  try {
    return readJson<T | null>(`${SNAPSHOT_PREFIX}${key}`, null);
  } catch {
    return null;
  }
}

/** Muat dari jaringan; bila gagal, pakai salinan terakhir (stale=true). */
export async function loadWithSnapshot<T>(
  key: string,
  fetcher: () => Promise<T>
): Promise<{ data: T; stale: boolean }> {
  try {
    const data = await fetcher();
    saveSnapshot(key, data);
    return { data, stale: false };
  } catch (caught) {
    const cached = loadSnapshot<T>(key);
    if (cached !== null) return { data: cached, stale: true };
    throw caught;
  }
}

export function isOfflineLikeError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /failed to fetch|network|load failed|fetch/i.test(message);
}

export interface OfflineProfileSnapshot {
  userId: string;
  email: string;
  profile: Profile;
}

const PROFILE_SNAPSHOT_KEY = 'offline-profile';

export function cacheOfflineProfile(snapshot: OfflineProfileSnapshot): void {
  saveSnapshot(PROFILE_SNAPSHOT_KEY, snapshot);
}

export function readOfflineProfile(userId?: string): OfflineProfileSnapshot | null {
  const snapshot = loadSnapshot<OfflineProfileSnapshot>(PROFILE_SNAPSHOT_KEY);
  if (!snapshot || !snapshot.profile) return null;
  if (userId && snapshot.userId !== userId) return null;
  return snapshot;
}

export function clearOfflineProfile(): void {
  try {
    void STORAGE_KEYS;
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(`${SNAPSHOT_PREFIX}${PROFILE_SNAPSHOT_KEY}`);
    }
  } catch {
    // abaikan
  }
}
