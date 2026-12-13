// Deploy Edge Function penukar sesi portal -> E-PRESENSI (SSO tanpa login ulang).
// Membutuhkan SUPABASE_PAT dengan izin edge_functions:write di lingkungan proses.
import { readFile } from 'node:fs/promises';

const REF = 'przyzadovuauxyzotrpn';
const SLUG = 'portal-session';
const token = (process.env.SUPABASE_PAT ?? '').trim();
if (!token) throw new Error('SUPABASE_PAT tidak ada.');

const body = await readFile(new URL('../supabase/functions/portal-session/index.ts', import.meta.url), 'utf8');
const headers = { Authorization: `Bearer ${token}` };
const base = `https://api.supabase.com/v1/projects/${REF}/functions`;

async function request(path, init) {
  const response = await fetch(`${base}${path}`, { ...init, headers: { ...headers, ...init.headers } });
  const text = await response.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = { raw: text };
  }
  return { status: response.status, payload };
}

const existing = await request(`/${SLUG}`, { method: 'GET' });
let result;
if (existing.status === 200) {
  result = await request(`/${SLUG}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Sesi portal',
      body,
      verify_jwt: false,
      entrypoint_path: 'index.ts'
    })
  });
} else if (existing.status === 404) {
  result = await request('', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      slug: SLUG,
      name: 'Sesi portal',
      body,
      verify_jwt: false,
      entrypoint_path: 'index.ts'
    })
  });
} else {
  throw new Error(`Gagal memeriksa fungsi (${existing.status}): ${JSON.stringify(existing.payload)}`);
}

if (result.status >= 300) {
  throw new Error(`Deploy gagal (${result.status}): ${JSON.stringify(result.payload)}`);
}
console.log(`ok  fungsi ${SLUG} ter-deploy (${existing.status === 200 ? 'diperbarui' : 'dibuat'}).`);
