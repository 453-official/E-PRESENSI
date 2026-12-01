// Deploy hasil build ke GitHub Pages lewat cabang gh-pages.
// Tidak memerlukan scope "workflow" pada PAT, cukup "repo".
// Token masuk lewat kartu rahasia, tidak pernah ditulis ke repo atau ditampilkan.
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const token = (process.env.GITHUB_TOKEN ?? '').trim();
if (!token) throw new Error('GITHUB_TOKEN tidak ada.');

const OWNER = 'lordboymobile-design';
const NAME = `${OWNER}.github.io`;
const WEB = `https://${NAME}/`;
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

function run(command, args, cwd) {
  const result = spawnSync(command, args, { encoding: 'utf8', cwd });
  if (result.stdout) process.stdout.write(hide(result.stdout));
  if (result.stderr) process.stderr.write(hide(result.stderr));
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log('1. Memastikan repository public');
const visibility = await api(`/repos/${OWNER}/${NAME}`, {
  method: 'PATCH',
  body: JSON.stringify({ private: false })
});
if (visibility.status !== 200) {
  throw new Error(`Gagal mengubah visibility (${visibility.status}): ${visibility.data?.message ?? ''}`);
}
console.log(`  ok  ${visibility.data.html_url}`);

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
if (!existsSync(join(dist, 'index.html'))) {
  throw new Error('dist/index.html tidak ada. Jalankan: npm run build');
}
copyFileSync(join(dist, 'index.html'), join(dist, '404.html'));

const tempRoot = join(tmpdir(), 'opencode');
mkdirSync(tempRoot, { recursive: true });
const temp = mkdtempSync(join(tempRoot, 'pages-'));
try {
  console.log('2. Menyiapkan isi cabang gh-pages');
  cpSync(dist, temp, { recursive: true });
  writeFileSync(join(temp, '.nojekyll'), '');
  console.log('  ok  build + 404.html + .nojekyll');

  console.log('3. Mendorong ke cabang gh-pages');
  run('git', ['init', '-b', 'gh-pages'], temp);
  run('git', ['add', '-A'], temp);
  run('git', ['-c', 'user.name=OpenCode', '-c', 'user.email=opencode@local', 'commit', '-m', 'Deploy GitHub Pages'], temp);
  run(
    'git',
    ['push', '--force', `https://x-access-token:${token}@github.com/${OWNER}/${NAME}.git`, 'HEAD:gh-pages'],
    temp
  );
  console.log('  ok  gh-pages terpush');

  console.log('4. Mengaktifkan GitHub Pages dari cabang gh-pages');
  const body = JSON.stringify({ source: { branch: 'gh-pages', path: '/' } });
  let pages = await api(`/repos/${OWNER}/${NAME}/pages`, { method: 'POST', body });
  if (pages.status === 422 || pages.status === 409) {
    pages = await api(`/repos/${OWNER}/${NAME}/pages`, { method: 'PUT', body });
  }
  if (pages.status !== 201 && pages.status !== 200 && pages.status !== 204) {
    throw new Error(
      `Gagal mengaktifkan Pages (${pages.status}): ${pages.data?.message ?? JSON.stringify(pages.data).slice(0, 200)}`
    );
  }
  console.log('  ok  Pages aktif');
} finally {
  rmSync(temp, { recursive: true, force: true });
}

console.log(`\nAlamat web: ${WEB}`);
console.log('Build pertama mungkin perlu beberapa menit sebelum bisa dibuka.');
