import { supabaseConfig } from './env';
import { errorMessage, requireSupabase } from './supabase';

export interface DriveStatus {
  configured: boolean;
  connected: boolean;
  email: string;
  scopes: string;
  counts: { pending: number; synced: number; failed: number };
}

async function invokeDrive<T>(action: string, extra: Record<string, unknown> = {}): Promise<T> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.functions.invoke('google-drive', {
    body: { action, ...extra }
  });
  if (error) {
    let detail = errorMessage(error);
    const context = (error as { context?: Response }).context;
    if (context && typeof context.json === 'function') {
      try {
        const body = (await context.clone().json()) as { error?: string };
        if (body?.error) detail = body.error;
      } catch {
        // pesan generik tetap dipakai
      }
    }
    throw new Error(detail);
  }
  return (data ?? {}) as T;
}

export function getDriveStatus(): Promise<DriveStatus> {
  return invokeDrive<DriveStatus>('status');
}

/** Minta URL consent Google lalu arahkan browser ke sana (callback disimpan server). */
export async function connectGoogleDrive(): Promise<void> {
  const { url } = await invokeDrive<{ url: string }>('connect-url');
  if (!url) throw new Error('URL persetujuan Google tidak diterima dari server.');
  window.location.href = url;
}

export function disconnectGoogleDrive(): Promise<{ ok: boolean }> {
  return invokeDrive('disconnect');
}

export function ensureDriveFolders(): Promise<{ ok: boolean; root: string; folders: number }> {
  return invokeDrive('ensure-folders');
}

export function processDriveQueue(limit = 50): Promise<{ processed: number; synced: number; failed: number }> {
  return invokeDrive('process', { limit });
}

export function retryDriveFailures(): Promise<{ ok: boolean }> {
  return invokeDrive('retry-failed');
}

export interface EnqueueMirrorInput {
  sourceSystem: string;
  sourceBucket?: string | null;
  sourcePath?: string | null;
  sourceUrl?: string | null;
  sourceRecordId?: string | null;
  folderPath: string;
  fileName: string;
  mimeType?: string | null;
}

/** Antrekan satu berkas untuk dicerminkan worker Drive (gagal diam-diam tidak apa-apa). */
export async function enqueueDriveMirror(input: EnqueueMirrorInput): Promise<boolean> {
  try {
    await invokeDrive('enqueue', { ...input });
    return true;
  } catch {
    return false;
  }
}

/**
 * Unggah salinan berkas hasil ekspor langsung ke Drive (multipart ke Edge
 * Function). Kegagalan tidak mengganggu unduhan pengguna — hanya dicatat
 * lewat hasil false/log oleh pemanggil bila perlu.
 */
export async function archiveFileToDrive(file: Blob, folderPath: string, fileName: string): Promise<boolean> {
  try {
    if (!supabaseConfig.configured) return false;
    const supabase = requireSupabase();
    const {
      data: { session }
    } = await supabase.auth.getSession();
    if (!session?.access_token) return false;
    const form = new FormData();
    form.append('file', file, fileName);
    form.append('folderPath', folderPath);
    form.append('fileName', fileName);
    const res = await fetch(`${supabaseConfig.url.replace(/\/$/, '')}/functions/v1/google-drive?action=upload-export`, {
      method: 'POST',
      headers: {
        apikey: supabaseConfig.anonKey,
        Authorization: `Bearer ${session.access_token}`
      },
      body: form
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Arsipkan di latar belakang; jangan pernah mengganggu alur unduh pengguna. */
export function archiveToDriveInBackground(file: Blob, folderPath: string, fileName: string): void {
  void archiveFileToDrive(file, folderPath, fileName).catch(() => undefined);
}
