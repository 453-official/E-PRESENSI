import { readText, writeText } from './storage';
import { requireSupabase } from './supabase';

export type SyncedTemplateKey = 'card' | 'certificate';

/** Hash ringkas isi template untuk menghindari push berulang yang sama. */
export function hashTemplateText(text: string): string {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;
  }
  return `${text.length}-${hash.toString(36)}`;
}

/** Terapkan template remote hanya bila lebih baru dari penanda lokal. */
export function shouldApplyRemote(localMarker: string | null, remoteUpdatedAt: string): boolean {
  return !localMarker || remoteUpdatedAt > localMarker;
}

const markerKey = (key: SyncedTemplateKey) => `presensi-synced-${key}-at`;
const hashStorageKey = (key: SyncedTemplateKey) => `presensi-synced-${key}-hash`;

export function getSyncedMarker(key: SyncedTemplateKey): string | null {
  return readText(markerKey(key)) ?? null;
}

/** Catat bahwa payload ini sudah sinkron pada updatedAt tersebut (cegah push balik). */
export function noteSyncedTemplate(key: SyncedTemplateKey, payload: unknown, updatedAt: string): void {
  writeText(markerKey(key), updatedAt);
  writeText(hashStorageKey(key), hashTemplateText(JSON.stringify(payload)));
}

export async function fetchSyncedTemplate(
  key: SyncedTemplateKey
): Promise<{ payload: unknown; updatedAt: string } | null> {
  try {
    const { data, error } = await requireSupabase()
      .from('synced_templates')
      .select('payload, updated_at')
      .eq('id', key)
      .maybeSingle();
    if (error || !data) return null;
    return { payload: data.payload, updatedAt: String(data.updated_at) };
  } catch {
    return null;
  }
}

/**
 * Dorong template lokal ke server bila isinya berubah sejak sinkron terakhir.
 * Kegagalan (offline/izin) diam-diam dilewati — sinkron dicoba lagi pada perubahan berikutnya.
 */
export async function pushSyncedTemplate(key: SyncedTemplateKey, payload: unknown): Promise<boolean> {
  try {
    const text = JSON.stringify(payload);
    if (readText(hashStorageKey(key)) === hashTemplateText(text)) return false;
    const client = requireSupabase();
    const {
      data: { user }
    } = await client.auth.getUser();
    const updatedAt = new Date().toISOString();
    const { error } = await client.from('synced_templates').upsert({
      id: key,
      payload,
      updated_by: user?.id ?? null,
      updated_at: updatedAt
    });
    if (error) return false;
    noteSyncedTemplate(key, payload, updatedAt);
    return true;
  } catch {
    return false;
  }
}
