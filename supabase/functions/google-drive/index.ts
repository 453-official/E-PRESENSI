// Edge Function: penghubung Google Drive sekolah.
// - connect-url: admin (JWT) meminta URL consent Google (scope drive.file).
// - callback:    menukar code, mengenkripsi refresh token, menyimpannya (service_role saja).
// - status/disconnect/ensure-folders/enqueue/upload-export/process: operasional antrean cermin.
// Refresh token TIDAK PERNAH dikirim ke browser; hanya akses token sesaat yang dipakai server.
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-drive-worker-secret',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
};

const ROOT_FOLDER = 'SMP EMPAT LIMA 3 KEDUNGPRING';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const CHUNK_SIZE = 8 * 1024 * 1024;
const TAXONOMY_PATHS = [
  'Galeri Website/Kegiatan',
  'Galeri Website/Prestasi',
  'Galeri Website/Fasilitas',
  'Galeri Website/Ekstrakurikuler',
  'Galeri Website/Pengumuman & Agenda',
  'SIAS/Surat Masuk',
  'SIAS/Surat Keluar',
  'SIAS/Dokumen Terbit',
  'SIAS/Lampiran',
  'SIPROKS/Dokumen Program',
  'SIPROKS/Bukti & Lampiran',
  'SIPROKS/Laporan',
  'Presensi & Akademik/Ekspor Rekap',
  'Presensi & Akademik/Piagam & Sertifikat',
  'Presensi & Akademik/Ekspor Cetak',
  'Data Sekolah/Logo & Aset',
  'Data Sekolah/Foto Siswa',
  'Backup Sistem',
  'Lainnya/PDF',
  'Lainnya/Excel',
  'Lainnya/Dokumen',
  'Lainnya/Gambar',
  'Lainnya/Video',
  'Lainnya/Umum'
];

function respond(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

function fail(message: string, status = 400): Response {
  return respond({ error: message }, status);
}

function env(name: string): string {
  return (Deno.env.get(name) ?? '').trim();
}

function supabaseUrl(): string {
  return env('SUPABASE_URL').replace(/\/$/, '');
}

function serviceClient() {
  return createClient(supabaseUrl(), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

function redirectUri(): string {
  const host = new URL(supabaseUrl()).hostname;
  const ref = host.split('.')[0];
  return `https://${ref}.supabase.co/functions/v1/google-drive?action=callback`;
}

function appRedirectUrl(): string {
  return env('GOOGLE_DRIVE_REDIRECT_URL') || 'https://453-official.github.io/SiKANDA-45-3/admin/settings?tab=sistem';
}

// ---------- kripto (state HMAC + enkripsi refresh token AES-GCM) ----------
function bytesToB64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function b64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function b64urlEncode(text: string): string {
  return bytesToB64(new TextEncoder().encode(text)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  return new TextDecoder().decode(b64ToBytes(padded));
}

async function hmacKey(): Promise<CryptoKey> {
  const material = env('GOOGLE_TOKEN_ENC_KEY') || env('GOOGLE_CLIENT_SECRET') || env('SUPABASE_SERVICE_ROLE_KEY');
  return crypto.subtle.importKey('raw', new TextEncoder().encode(material), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify'
  ]);
}

async function signState(payload: string): Promise<string> {
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(), new TextEncoder().encode(payload));
  return `${b64urlEncode(payload)}.${bytesToB64(new Uint8Array(sig)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

async function verifyState(state: string): Promise<string | null> {
  const parts = state.split('.');
  if (parts.length !== 2) return null;
  const expected = (await signState(b64urlDecode(parts[0]))).split('.')[1];
  if (!expected || expected.length !== parts[1].length) return null;
  let same = true;
  for (let i = 0; i < expected.length; i += 1) {
    if (expected[i] !== parts[1][i]) same = false;
  }
  return same ? b64urlDecode(parts[0]) : null;
}

async function encryptionKey(): Promise<CryptoKey> {
  const raw = env('GOOGLE_TOKEN_ENC_KEY');
  let bytes: Uint8Array<ArrayBuffer>;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    bytes = new Uint8Array(32);
    for (let i = 0; i < 32; i += 1) bytes[i] = parseInt(raw.slice(i * 2, i * 2 + 2), 16);
  } else {
    bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)));
  }
  return crypto.subtle.importKey('raw', bytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function encryptToken(plain: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await encryptionKey(), new TextEncoder().encode(plain))
  );
  const packed = new Uint8Array(iv.length + cipher.length);
  packed.set(iv, 0);
  packed.set(cipher, iv.length);
  return bytesToB64(packed);
}

async function decryptToken(packedB64: string): Promise<string> {
  const packed = b64ToBytes(packedB64);
  const iv = new Uint8Array(packed.subarray(0, 12));
  const cipher = new Uint8Array(packed.subarray(12));
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await encryptionKey(), cipher);
  return new TextDecoder().decode(plain);
}

// ---------- autentikasi pemanggil ----------
type Caller = { userId: string | null; email: string; isAdmin: boolean; isService: boolean };

async function resolveCaller(req: Request): Promise<Caller | null> {
  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  if (token === env('SUPABASE_SERVICE_ROLE_KEY')) {
    return { userId: null, email: 'service-role', isAdmin: true, isService: true };
  }
  // Pola yang sama dengan create-teacher (terbukti di produksi):
  // verifikasi JWT lewat klien service-role, lalu periksa profilnya.
  const admin = serviceClient();
  const { data, error: callerError } = await admin.auth.getUser(token);
  const user = callerError ? null : data?.user;
  if (!user) return null;
  const { data: profile } = await admin
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();
  const row = (profile ?? null) as Record<string, unknown> | null;
  const isActive = !row || (row.is_active !== false && row.active !== false);
  const isAdmin =
    !!row &&
    isActive &&
    (String(row.role ?? '') === 'administrator' || row.is_super_admin === true);
  return { userId: user.id, email: user.email ?? '', isAdmin, isService: false };
}

function googleConfigured(): boolean {
  return !!env('GOOGLE_CLIENT_ID') && !!env('GOOGLE_CLIENT_SECRET');
}

// ---------- Google Drive API ----------
interface ConnectionRow {
  id: string;
  email: string;
  google_sub: string | null;
  refresh_token_encrypted: string;
  scopes: string;
  status: string;
}

async function activeConnection(admin: ReturnType<typeof serviceClient>): Promise<ConnectionRow | null> {
  const { data } = await admin
    .from('google_connections')
    .select('id, email, google_sub, refresh_token_encrypted, scopes, status')
    .eq('status', 'connected')
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as ConnectionRow | null) ?? null;
}

async function accessTokenFor(conn: ConnectionRow): Promise<string> {
  if (!conn.refresh_token_encrypted) throw new Error('Koneksi Google Drive belum lengkap (refresh token kosong). Hubungkan ulang.');
  const refreshToken = await decryptToken(conn.refresh_token_encrypted);
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: env('GOOGLE_CLIENT_ID'),
    client_secret: env('GOOGLE_CLIENT_SECRET')
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const json = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string; error?: string };
  if (!res.ok || !json.access_token) {
    throw new Error(`Google menolak refresh token (${json.error_description || json.error || res.status}). Hubungkan ulang Drive.`);
  }
  return json.access_token;
}

async function driveFetch(accessToken: string, path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`https://www.googleapis.com/drive/v3${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, ...(init.headers ?? {}) }
  });
}

function escapeQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function findFolder(accessToken: string, parentId: string | null, name: string): Promise<string | null> {
  const parentClause = parentId ? `'${parentId}' in parents and ` : `'root' in parents and `;
  const q = `${parentClause}name = '${escapeQueryValue(name)}' and mimeType = '${FOLDER_MIME}' and trashed = false`;
  const res = await driveFetch(accessToken, `/files?q=${encodeURIComponent(q)}&fields=files(id)&pageSize=10`);
  if (!res.ok) throw new Error(`Pencarian folder Drive gagal (${res.status}).`);
  const json = (await res.json()) as { files?: Array<{ id: string }> };
  return json.files?.[0]?.id ?? null;
}

async function createFolder(accessToken: string, parentId: string | null, name: string): Promise<string> {
  const metadata: Record<string, unknown> = { name, mimeType: FOLDER_MIME };
  if (parentId) metadata.parents = [parentId];
  const res = await driveFetch(accessToken, '/files?fields=id', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metadata)
  });
  const json = (await res.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
  if (!res.ok || !json.id) throw new Error(`Pembuatan folder Drive gagal: ${json.error?.message || res.status}`);
  return json.id;
}

/**
 * Berkas cermin galeri harus dapat dibuka siapa saja lewat tautan (thumbnail/
 * pratinjau di portal tanpa login Google). Best-effort: kegagalan hanya dicatat,
 * unggahan tetap dianggap berhasil agar antrean tidak macet.
 */
async function sharePublicly(accessToken: string, fileId: string): Promise<void> {
  const res = await driveFetch(accessToken, `/files/${encodeURIComponent(fileId)}/permissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'anyone', role: 'reader' })
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    console.warn(`Berbagi publik berkas Drive ${fileId} gagal (${res.status}): ${err.error?.message ?? 'tidak diketahui'}`);
  }
}

/** Pastikan rangkaian folder ada (cache di drive_folders), kembalikan id folder terdalam. */
async function ensureFolderPath(
  accessToken: string,
  admin: ReturnType<typeof serviceClient>,
  folderPath: string
): Promise<string> {
  const segments = [ROOT_FOLDER, ...folderPath.split('/').map((s) => s.trim()).filter(Boolean)];
  let parentId: string | null = null;
  let currentPath = '';
  for (const segment of segments) {
    currentPath = currentPath ? `${currentPath}/${segment}` : segment;
    const { data: cached } = await admin.from('drive_folders').select('drive_id').eq('path', currentPath).maybeSingle();
    let id = (cached as { drive_id?: string } | null)?.drive_id ?? null;
    if (!id) {
      id = await findFolder(accessToken, parentId, segment);
      if (!id) id = await createFolder(accessToken, parentId, segment);
      await admin
        .from('drive_folders')
        .upsert({ path: currentPath, drive_id: id, updated_at: new Date().toISOString() }, { onConflict: 'path' });
    }
    parentId = id;
  }
  if (!parentId) throw new Error('Folder tujuan kosong.');
  return parentId;
}

async function uploadToDrive(
  accessToken: string,
  folderPath: string,
  fileName: string,
  bytes: Blob,
  mimeType: string,
  admin: ReturnType<typeof serviceClient>,
  description = ''
): Promise<string> {
  const folderId = await ensureFolderPath(accessToken, admin, folderPath);
  const metadata: Record<string, unknown> = { name: fileName, parents: [folderId] };
  if (description) metadata.description = description;
  const sessionRes = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Upload-Content-Type': mimeType || 'application/octet-stream',
        'X-Upload-Content-Length': String(bytes.size)
      },
      body: JSON.stringify(metadata)
    }
  );
  const sessionUrl = sessionRes.headers.get('Location');
  if (!sessionRes.ok || !sessionUrl) throw new Error(`Sesi unggah Drive gagal (${sessionRes.status}).`);

  if (bytes.size <= CHUNK_SIZE) {
    const put = await fetch(sessionUrl, { method: 'PUT', headers: { 'Content-Type': mimeType || 'application/octet-stream' }, body: bytes });
    const json = (await put.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
    if (!put.ok || !json.id) throw new Error(`Unggah Drive gagal: ${json.error?.message || put.status}`);
    await sharePublicly(accessToken, json.id);
    return json.id;
  }

  let offset = 0;
  let lastJson: { id?: string } = {};
  while (offset < bytes.size) {
    const end = Math.min(offset + CHUNK_SIZE, bytes.size);
    const chunk = bytes.slice(offset, end);
    const put = await fetch(sessionUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': mimeType || 'application/octet-stream',
        'Content-Range': `bytes ${offset}-${end - 1}/${bytes.size}`
      },
      body: chunk
    });
    if (put.status === 308) {
      offset = end;
      continue;
    }
    const json = (await put.json().catch(() => ({}))) as { id?: string; error?: { message?: string } };
    if (!put.ok || !json.id) throw new Error(`Unggah Drive gagal pada bagian ${offset}: ${json.error?.message || put.status}`);
    lastJson = json;
    break;
  }
  if (!lastJson.id) throw new Error('Unggah Drive tidak selesai.');
  await sharePublicly(accessToken, lastJson.id);
  return lastJson.id;
}

function sanitizeSegment(value: string): string {
  return (
    value
      .replace(/[/\\]+/g, '-')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim()
      .replace(/^[.\-]+/, '')
      .slice(0, 120)
      .trim()
      .replace(/^[.\-]+/, '') || 'Umum'
  );
}

function sanitizeFolderPath(folderPath: string): string {
  return folderPath.split('/').map(sanitizeSegment).filter(Boolean).join('/');
}

// ---------- aksi ----------
async function handleCallback(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const code = url.searchParams.get('code') ?? '';
  const state = url.searchParams.get('state') ?? '';
  const back = (suffix: string) => {
    const base = appRedirectUrl();
    const joiner = base.includes('?') ? '&' : '?';
    return new Response(null, { status: 302, headers: { Location: `${base}${joiner}${suffix.replace(/^\?/, '')}` } });
  };
  if (!googleConfigured()) { console.error('[google-drive] callback: belum dikonfigurasi'); return back('?drive=error&message=belum-dikonfigurasi'); }
  const payload = await verifyState(state);
  if (!payload || !code) { console.error('[google-drive] callback: state tidak valid'); return back('?drive=error&message=state-tidak-valid'); }
  const [userId, expText] = payload.split('.');
  if (!userId || Number(expText) < Math.floor(Date.now() / 1000)) { console.error('[google-drive] callback: state kedaluwarsa'); return back('?drive=error&message=state-kedaluwarsa'); }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: env('GOOGLE_CLIENT_ID'),
      client_secret: env('GOOGLE_CLIENT_SECRET'),
      redirect_uri: redirectUri()
    })
  });
  const tokens = (await tokenRes.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    scope?: string;
    error?: string;
    error_description?: string;
  };
  if (!tokenRes.ok || !tokens.access_token) {
    console.error('[google-drive] callback: tukar token gagal', tokenRes.status, tokens.error ?? '', tokens.error_description ?? '');
    const googleCode = String(tokens.error ?? 'tidak-diketahui').replace(/[^a-z0-9_-]/gi, '-').slice(0, 40);
    return back(`?drive=error&message=tukar-token-gagal-${googleCode}`);
  }

  let email = '';
  let sub: string | null = null;
  try {
    const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` }
    });
    const info = (await infoRes.json().catch(() => ({}))) as { email?: string; sub?: string };
    email = (info.email ?? '').trim().toLowerCase();
    sub = info.sub ?? null;
  } catch (e) {
    console.error('[google-drive] callback: userinfo gagal', e instanceof Error ? e.message : String(e));
  }
  if (!email) { console.error('[google-drive] callback: email tidak terbaca'); return back('?drive=error&message=email-google-tidak-terbaca'); }

  const admin = serviceClient();
  let refreshToken = tokens.refresh_token ?? '';
  if (!refreshToken) {
    const { data: existing } = await admin
      .from('google_connections')
      .select('refresh_token_encrypted')
      .eq('email', email)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    refreshToken = existing ? await decryptToken((existing as { refresh_token_encrypted: string }).refresh_token_encrypted) : '';
  }
  if (!refreshToken) { console.error('[google-drive] callback: refresh token tidak diberikan'); return back('?drive=error&message=refresh-token-tidak-diberikan'); }

  const encrypted = await encryptToken(refreshToken);
  await admin.from('google_connections').update({ status: 'revoked', updated_at: new Date().toISOString() }).eq('status', 'connected');
  const { error } = await admin.from('google_connections').insert({
    google_sub: sub,
    email,
    refresh_token_encrypted: encrypted,
    scopes: tokens.scope ?? '',
    status: 'connected',
    connected_by: userId || null,
    last_error: '',
    updated_at: new Date().toISOString()
  });
  if (error) { console.error('[google-drive] callback: simpan koneksi gagal', error.message); return back('?drive=error&message=simpan-koneksi-gagal'); }
  return back('?drive=connected');
}

async function processPending(limit: number): Promise<{ processed: number; synced: number; failed: number }> {
  const admin = serviceClient();
  const conn = await activeConnection(admin);
  const report = { processed: 0, synced: 0, failed: 0 };
  if (!conn) return report;
  const accessToken = await accessTokenFor(conn);
  const { data: rows } = await admin
    .from('drive_mirrors')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(limit);
  for (const row of (rows ?? []) as Array<Record<string, unknown>>) {
    report.processed += 1;
    const mirrorId = String(row.id);
    try {
      let blob: Blob;
      if (row.source_url) {
        const res = await fetch(String(row.source_url));
        if (!res.ok) throw new Error(`Sumber tidak bisa diunduh (${res.status}).`);
        blob = await res.blob();
      } else if (row.source_bucket && row.source_path) {
        const { data, error } = await admin.storage.from(String(row.source_bucket)).download(String(row.source_path));
        if (error || !data) throw new Error(`Berkas sumber tidak ditemukan di storage (${error?.message ?? 'kosong'}).`);
        blob = data;
      } else {
        throw new Error('Sumber berkas tidak lengkap (tidak ada URL maupun path storage).');
      }
      const mime = String(row.mime_type ?? blob.type ?? 'application/octet-stream');
      const driveFileId = await uploadToDrive(
        accessToken,
        sanitizeFolderPath(String(row.folder_path)),
        sanitizeSegment(String(row.file_name)),
        blob,
        mime,
        admin,
        `Cermin otomatis E-PRESENSI. Sumber: ${String(row.source_system)} ${String(row.source_bucket ?? '')}/${String(row.source_path ?? row.source_url ?? '')}`
      );
      await admin
        .from('drive_mirrors')
        .update({ status: 'synced', drive_file_id: driveFileId, last_error: '', attempts: Number(row.attempts ?? 0) + 1, updated_at: new Date().toISOString() })
        .eq('id', mirrorId);
      report.synced += 1;
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : String(caught);
      await admin
        .from('drive_mirrors')
        .update({ status: 'failed', attempts: Number(row.attempts ?? 0) + 1, last_error: message.slice(0, 500), updated_at: new Date().toISOString() })
        .eq('id', mirrorId);
      report.failed += 1;
    }
  }
  return report;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const url = new URL(req.url);
  const queryAction = url.searchParams.get('action') ?? '';

  try {
    if (queryAction === 'callback') return await handleCallback(req);
    if (!supabaseUrl() || !env('SUPABASE_SERVICE_ROLE_KEY')) return fail('Fungsi belum dikonfigurasi.', 500);

    let body: Record<string, unknown> = {};
    if (req.method === 'POST') {
      const contentType = req.headers.get('Content-Type') ?? '';
      if (contentType.includes('multipart/form-data')) {
        // ditangani khusus pada upload-export di bawah
        body = { __multipart: true } as Record<string, unknown>;
      } else {
        body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      }
    }
    const action = String(body.action ?? queryAction ?? '');

    if (action === 'process') {
      const workerSecret = env('DRIVE_WORKER_SECRET');
      const headerSecret = req.headers.get('x-drive-worker-secret') ?? '';
      const caller = await resolveCaller(req).catch(() => null);
      const authorized = (!!workerSecret && headerSecret === workerSecret) || !!caller?.isService || !!caller?.isAdmin;
      if (!authorized) return fail('Tidak berhak menjalankan sinkronisasi.', 403);
      if (!googleConfigured()) return fail('Google Drive belum dikonfigurasi di server (GOOGLE_CLIENT_ID/SECRET).', 503);
      const limitRaw = Number(body.limit ?? url.searchParams.get('limit') ?? 20);
      const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(100, Math.floor(limitRaw))) : 20;
      return respond(await processPending(limit));
    }

    const caller = await resolveCaller(req);
    if (!caller) return fail('Sesi tidak valid. Masuk lagi.', 401);

    if (action === 'connect-url') {
      if (!caller.isAdmin) return fail('Hanya administrator sekolah yang dapat menghubungkan Google Drive.', 403);
      if (!googleConfigured()) return fail('Google Drive belum dikonfigurasi di server (GOOGLE_CLIENT_ID/SECRET belum disetel).', 503);
      const exp = Math.floor(Date.now() / 1000) + 10 * 60;
      const nonce = crypto.randomUUID().replace(/-/g, '');
      const state = await signState(`${caller.userId}.${exp}.${nonce}`);
      const params = new URLSearchParams({
        client_id: env('GOOGLE_CLIENT_ID'),
        redirect_uri: redirectUri(),
        response_type: 'code',
        scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile openid',
        access_type: 'offline',
        prompt: 'consent',
        include_granted_scopes: 'true',
        state
      });
      return respond({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
    }

    if (action === 'status') {
      if (!caller.isAdmin && !caller.isService) return fail('Akun ini staf/guru, bukan administrator sekolah. Masuk dengan akun administrator untuk menghubungkan Drive.', 403);
      const admin = serviceClient();
      const conn = await activeConnection(admin);
      const counts: Record<string, number> = { pending: 0, synced: 0, failed: 0 };
      const { data: rows } = await admin.from('drive_mirrors').select('status');
      for (const row of (rows ?? []) as Array<{ status: string }>) {
        if (row.status in counts) counts[row.status] += 1;
      }
      return respond({
        configured: googleConfigured(),
        connected: !!conn,
        email: conn?.email ?? '',
        scopes: conn?.scopes ?? '',
        counts
      });
    }

    if (action === 'disconnect') {
      if (!caller.isAdmin) return fail('Akun ini staf/guru, bukan administrator sekolah. Masuk dengan akun administrator untuk menghubungkan Drive.', 403);
      const admin = serviceClient();
      const conn = await activeConnection(admin);
      if (conn) {
        try {
          const refreshToken = await decryptToken(conn.refresh_token_encrypted);
          await fetch('https://oauth2.googleapis.com/revoke', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ token: refreshToken })
          });
        } catch {
          // pencabutan di Google bersifat best-effort; baris lokal tetap dinonaktifkan
        }
        await admin
          .from('google_connections')
          .update({ status: 'revoked', refresh_token_encrypted: '', updated_at: new Date().toISOString() })
          .eq('id', conn.id);
      }
      return respond({ ok: true });
    }

    if (action === 'ensure-folders') {
      if (!caller.isAdmin) return fail('Akun ini staf/guru, bukan administrator sekolah. Masuk dengan akun administrator untuk menghubungkan Drive.', 403);
      if (!googleConfigured()) return fail('Google Drive belum dikonfigurasi di server.', 503);
      const admin = serviceClient();
      const conn = await activeConnection(admin);
      if (!conn) return fail('Google Drive belum terhubung. Klik Hubungkan terlebih dahulu.', 400);
      const accessToken = await accessTokenFor(conn);
      for (const path of TAXONOMY_PATHS) {
        await ensureFolderPath(accessToken, admin, path);
      }
      return respond({ ok: true, root: ROOT_FOLDER, folders: TAXONOMY_PATHS.length + 1 });
    }

    if (action === 'enqueue') {
      if (!caller.isAdmin && !caller.isService) return fail('Tidak berhak mengantrekan cermin Drive.', 403);
      const folderPath = sanitizeFolderPath(String(body.folderPath ?? ''));
      const fileName = sanitizeSegment(String(body.fileName ?? ''));
      if (!folderPath || !fileName) return fail('folderPath dan fileName wajib diisi.', 400);
      const admin = serviceClient();
      const sourceSystem = String(body.sourceSystem ?? 'manual');
      const sourceBucket = body.sourceBucket ? String(body.sourceBucket) : null;
      const sourcePath = body.sourcePath ? String(body.sourcePath) : null;
      const payload = {
        source_system: sourceSystem,
        source_bucket: sourceBucket,
        source_path: sourcePath,
        source_url: body.sourceUrl ? String(body.sourceUrl) : null,
        source_record_id: body.sourceRecordId ? String(body.sourceRecordId) : null,
        folder_path: folderPath,
        file_name: fileName,
        mime_type: body.mimeType ? String(body.mimeType) : null,
        status: 'pending',
        updated_at: new Date().toISOString()
      };
      if (sourcePath) {
        const { data: existing } = await admin
          .from('drive_mirrors')
          .select('id, status')
          .eq('source_system', sourceSystem)
          .eq('source_bucket', sourceBucket ?? '')
          .eq('source_path', sourcePath)
          .maybeSingle();
        if (existing && (existing as { status: string }).status === 'synced') {
          return respond({ ok: true, skipped: true });
        }
        if (existing) {
          await admin.from('drive_mirrors').update({ ...payload, status: 'pending', last_error: '' }).eq('id', (existing as { id: string }).id);
          return respond({ ok: true });
        }
      }
      const { error } = await admin.from('drive_mirrors').insert(payload);
      if (error) return fail(`Antrean gagal disimpan: ${error.message}`, 500);
      return respond({ ok: true });
    }

    if (action === 'upload-export') {
      if (!caller.isAdmin) return fail('Akun ini staf/guru, bukan administrator sekolah. Masuk dengan akun administrator untuk menghubungkan Drive.', 403);
      if (!googleConfigured()) return fail('Google Drive belum dikonfigurasi di server.', 503);
      const form = await req.formData();
      const file = form.get('file');
      const folderPath = sanitizeFolderPath(String(form.get('folderPath') ?? 'Lainnya/Umum'));
      const fileName = sanitizeSegment(String(form.get('fileName') ?? (file instanceof File ? file.name : 'arsip')));
      if (!(file instanceof File)) return fail('Berkas tidak ditemukan pada unggahan.', 400);
      const admin = serviceClient();
      const conn = await activeConnection(admin);
      if (!conn) return fail('Google Drive belum terhubung.', 400);
      const accessToken = await accessTokenFor(conn);
      const driveFileId = await uploadToDrive(
        accessToken,
        folderPath,
        fileName,
        file,
        file.type || 'application/octet-stream',
        admin,
        `Arsip ekspor otomatis E-PRESENSI oleh ${caller.email}`
      );
      await admin.from('drive_mirrors').insert({
        source_system: 'epresensi-export',
        folder_path: folderPath,
        file_name: fileName,
        mime_type: file.type || null,
        file_size: file.size,
        drive_file_id: driveFileId,
        status: 'synced',
        attempts: 1
      });
      return respond({ ok: true, driveFileId });
    }

    if (action === 'retry-failed') {
      if (!caller.isAdmin) return fail('Akun ini staf/guru, bukan administrator sekolah. Masuk dengan akun administrator untuk menghubungkan Drive.', 403);
      const admin = serviceClient();
      const { error } = await admin
        .from('drive_mirrors')
        .update({ status: 'pending', updated_at: new Date().toISOString() })
        .eq('status', 'failed');
      if (error) return fail(error.message, 500);
      return respond({ ok: true });
    }

    return fail(`Aksi "${action}" tidak dikenal.`, 400);
  } catch (caught) {
    const message = caught instanceof Error ? caught.message : String(caught);
    return fail(message.slice(0, 500), 500);
  }
});
