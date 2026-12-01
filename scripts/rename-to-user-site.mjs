// Mengganti nama repo menjadi GitHub user site dan memperbarui isi cabang gh-pages.
// Token masuk lewat kartu rahasia, tidak pernah ditulis ke repo atau ditampilkan.
import { copyFileSync, cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const token = (process.env.GITHUB_TOKEN ?? '').trim();
if (!token) throw new Error('GITHUB_TOKEN tidak ada.');

const OWNER = 'lordboymobile-design';
const OLD = 'presensi-digital-smp-45-3-kedungpring';
const NEW = `${OWNER}.github.io`;
const WEB = `https://${NEW}/`;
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

function git(args, cwd) {
  const result = spawnSync('git', args, { encoding: 'utf8', cwd });
  if (result.stdout) process.stdout.write(hide(result.stdout));
  if (result.stderr) process.stderr.write(hide(result.stderr));
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log(`1. Mengganti nama repo menjadi ${NEW}`);
const renamed = await api(`/repos/${OWNER}/${OLD}`, {
  method: 'PATCH',
  body: JSON.stringify({ name: NEW })
});
if (renamed.status !== 200) {
  const current = await api(`/repos/${OWNER}/${NEW}`);
  if (current.status !== 200) {
    throw new Error(
      `Gagal mengganti nama (${renamed.status}): ${renamed.data?.message ?? JSON.stringify(renamed.data).slice(0, 200)}`
    );
  }
  console.log('  ok  sudah bernama demikian');
} else {
  console.log(`  ok  ${renamed.data.html_url}`);
}

console.log('2. Memperbarui remote lokal');
git(['remote', 'set-url', 'origin', `https://github.com/${OWNER}/${NEW}.git`], fileURLToPath(new URL('../', import.meta.url)));

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
if (!existsSync(join(dist, 'index.html'))) {
  throw new Error('dist/index.html tidak ada. Jalankan npm run build terlebih dahulu.');
}
copyFileSync(join(dist, 'index.html'), join(dist, '404.html'));

const temp = mkdtempSync(join('/tmp/opencode', 'usersite-'));
try {
  console.log('3. Mendorong build dengan base "/" ke cabang gh-pages');
  cpSync(dist, temp, { recursive: true });
  writeFileSync(join(temp, '.nojekyll'), '');
  git(['init', '-b', 'gh-pages'], temp);
  git(['add', '-A'], temp);
  git(['-c', 'user.name=OpenCode', '-c', 'user.email=opencode@local', 'commit', '-m', 'Deploy user site'], temp);
  git(['push', '--force', `https://x-access-token:${token}@github.com/${OWNER}/${NEW}.git`, 'HEAD:gh-pages'], temp);
  console.log('  ok  gh-pages terpush');

  console.log('4. Memastikan Pages memakai cabang gh-pages');
  const existing = await api(`/repos/${OWNER}/${NEW}/pages`);
  const body = JSON.stringify({ source: { branch: 'gh-pages', path: '/' } });
  let pages;
  if (existing.status === 200) {
    pages = await api(`/repos/${OWNER}/${NEW}/pages`, { method: 'PUT', body });
    if (pages.status !== 204 && pages.status !== 200) {
      throw new Error(`Gagal memperbarui Pages (${pages.status}): ${pages.data?.message ?? ''}`);
    }
  } else {
    pages = await api(`/repos/${OWNER}/${NEW}/pages`, { method: 'POST', body });
    if (pages.status !== 201 && pages.status !== 200) {
      throw new Error(`Gagal mengaktifkan Pages (${pages.status}): ${pages.data?.message ?? ''}`);
    }
  }
  console.log('  ok  Pages aktif');
} finally {
  rmSync(temp, { recursive: true, force: true });
}

console.log(`\nAlamat web baru: ${WEB}`);
