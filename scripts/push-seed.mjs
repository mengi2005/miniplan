// src/data/seed.local.js → 비공개 데이터 저장소의 data/*.json 으로 올립니다. (같은 파일은 덮어씀)
// 사용: MINIPLAN_KEY=github_pat_... npm run push-seed
import { existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { DATA_REPO, DATA_BRANCH } = await import(pathToFileURL(join(root, 'src/config.js')).href);
const key = process.env.MINIPLAN_KEY;
if (!key) { console.error('MINIPLAN_KEY 환경변수에 열쇠(토큰)를 넣어 주세요.'); process.exit(1); }
const src = join(root, 'src/data/seed.local.js');
if (!existsSync(src)) { console.error('src/data/seed.local.js 가 없어요.'); process.exit(1); }
const { SEED } = await import(pathToFileURL(src).href);

const headers = { Authorization: `Bearer ${key}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
const api = p => `https://api.github.com/repos/${DATA_REPO}/contents/${p}`;

for (const t of ['settings', 'places', 'bookings', 'events', 'expenses']) {
  const rows = [...(SEED[t] || [])].sort((a, b) => (a.id < b.id ? -1 : 1));
  const path = `data/${t}.json`;
  const cur = await fetch(`${api(path)}?ref=${DATA_BRANCH}`, { headers });
  const sha = cur.ok ? (await cur.json()).sha : undefined;
  const content = Buffer.from(JSON.stringify(rows, null, 1) + '\n').toString('base64');
  const res = await fetch(api(path), { method: 'PUT', headers, body: JSON.stringify({ message: `초기 데이터: ${t}`, content, sha, branch: DATA_BRANCH }) });
  if (!res.ok) { console.error(`${t} 실패: ${res.status} ${await res.text()}`); process.exit(1); }
  console.log(`  ${t}: ${rows.length}건 올림`);
}
console.log('완료');
