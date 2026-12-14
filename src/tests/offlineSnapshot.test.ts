import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cacheOfflineProfile,
  isOfflineLikeError,
  loadSnapshot,
  loadWithSnapshot,
  readOfflineProfile,
  saveSnapshot
} from '../lib/offlineSnapshot';
import type { Profile } from '../lib/types';

describe('salinan offline perangkat', () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key)
      }
    });
    vi.stubGlobal('navigator', { onLine: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loadWithSnapshot menyimpan keberhasilan dan memakai salinan saat gagal', async () => {
    const fresh = await loadWithSnapshot('kunci-uji', async () => ({ nilai: 1 }));
    expect(fresh).toEqual({ data: { nilai: 1 }, stale: false });
    expect(loadSnapshot('kunci-uji')).toEqual({ nilai: 1 });

    const stale = await loadWithSnapshot('kunci-uji', async () => {
      throw new Error('Failed to fetch');
    });
    expect(stale).toEqual({ data: { nilai: 1 }, stale: true });
  });

  it('loadWithSnapshot melempar error bila belum ada salinan', async () => {
    await expect(
      loadWithSnapshot('belum-ada', async () => {
        throw new Error('Failed to fetch');
      })
    ).rejects.toThrow('Failed to fetch');
  });

  it('mengenali kesalahan jaringan dan cache profil per pengguna', () => {
    expect(isOfflineLikeError(new Error('Failed to fetch'))).toBe(true);
    expect(isOfflineLikeError(new Error('Akun ini sedang nonaktif.'))).toBe(false);
    vi.stubGlobal('navigator', { onLine: false });
    expect(isOfflineLikeError(new Error('lainnya'))).toBe(true);

    const profile = { id: 'guru-1', role: 'teacher' } as Profile;
    cacheOfflineProfile({ userId: 'guru-1', email: 'guru@sekolah.id', profile });
    expect(readOfflineProfile('guru-1')?.profile.id).toBe('guru-1');
    expect(readOfflineProfile('orang-lain')).toBeNull();
    saveSnapshot('lainnya', { a: 1 });
    expect(loadSnapshot('lainnya')).toEqual({ a: 1 });
  });
});
