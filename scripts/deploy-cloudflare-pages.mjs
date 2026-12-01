// Deploy hasil build ke Cloudflare Pages lewat Wrangler.
// Token dan Account ID masuk lewat kartu rahasia, tidak ditulis ke repo.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const token = (process.env.CLOUDFLARE_API_TOKEN ?? '').trim();
const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID ?? '').trim();
if (!token) throw new Error('CLOUDFLARE_API_TOKEN tidak ada.');
if (!accountId) throw new Error('CLOUDFLARE_ACCOUNT_ID tidak ada.');

const PROJECT = 'presensi-45-3-kedungpring';
const cwd = fileURLToPath(new URL('../', import.meta.url));
const hide = (text) => (text ?? '').split(token).join('[secret:CLOUDFLARE_API_TOKEN]');
const env = {
  ...process.env,
  CLOUDFLARE_API_TOKEN: token,
  CLOUDFLARE_ACCOUNT_ID: accountId,
  CI: '1'
};

function wrangler(args, optional = false) {
  const result = spawnSync(join(cwd, 'node_modules', '.bin', 'wrangler'), args, {
    encoding: 'utf8',
    cwd,
    env
  });
  if (result.stdout) process.stdout.write(hide(result.stdout));
  if (result.stderr) process.stderr.write(hide(result.stderr));
  if (result.status !== 0 && !optional) process.exit(result.status ?? 1);
  return result.status === 0;
}

console.log('1. Menyiapkan proyek Cloudflare Pages');
const created = wrangler(
  ['pages', 'project', 'create', PROJECT, '--production-branch=main'],
  true
);
console.log(created ? '  ok  proyek tersedia' : '  proyek mungkin sudah ada, lanjut deploy');

console.log('2. Mengunggah hasil build');
wrangler(['pages', 'deploy', 'dist', `--project-name=${PROJECT}`, '--branch=main']);

console.log(`\nAlamat web: https://${PROJECT}.pages.dev`);
