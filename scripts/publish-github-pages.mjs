// Membuka repository GitHub dan mendorong konfigurasi GitHub Pages.
// Token masuk lewat kartu rahasia, tidak pernah ditulis ke repo atau ditampilkan.
import { spawnSync } from 'node:child_process';

const token = (process.env.GITHUB_TOKEN ?? '').trim();
if (!token) throw new Error('GITHUB_TOKEN tidak ada.');

const OWNER = 'lordboymobile-design';
const NAME = `${OWNER}.github.io`;
const URL_WEB = `https://${OWNER}.github.io/${NAME}/`;
const hide = (text) => (text ?? '').split(token).join('[secret:GITHUB_TOKEN]');

async function api(path, init = {}) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'opencode',
      ...init.headers
    }
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text.slice(0, 200) };
  }
  return { status: response.status, data };
}

console.log('1. Menjadikan repository public (syarat GitHub Pages gratis)');
const changed = await api(`/repos/${OWNER}/${NAME}`, {
  method: 'PATCH',
  body: JSON.stringify({ private: false, has_pages: true })
});
if (changed.status !== 200) {
  throw new Error(
    `Gagal mengubah visibility (${changed.status}): ${changed.data?.message ?? JSON.stringify(changed.data).slice(0, 200)}`
  );
}
console.log(`  ok  public: ${changed.data.html_url}`);

console.log('2. Mendorong konfigurasi Pages ke cabang main');
const push = spawnSync(
  'git',
  ['push', `https://x-access-token:${token}@github.com/${OWNER}/${NAME}.git`, 'main:main'],
  { encoding: 'utf8' }
);
if (push.stdout) process.stdout.write(hide(push.stdout));
if (push.stderr) process.stderr.write(hide(push.stderr));
if (push.status !== 0) process.exit(push.status ?? 1);

console.log(`\nWorkflow deploy akan berjalan otomatis.`);
console.log(`Alamat web: ${URL_WEB}`);
