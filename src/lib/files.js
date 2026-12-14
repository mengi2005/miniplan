import { getKey, putBinary, getBinary, deletePath } from './github';
import { uid } from './time';

// 예약 파일은 데이터 저장소의 files/ 폴더에 두고, 한 번 받으면 기기(Cache Storage)에 보관해 오프라인에서도 엽니다.
const CACHE = 'miniplan-files';
const keyOf = path => `https://miniplan.local/files/${encodeURIComponent(path)}`;
const cache = () => caches.open(CACHE);
const remote = () => Boolean(getKey());

export async function isCached(path) {
  if (!path || !('caches' in window)) return false;
  return Boolean(await (await cache()).match(keyOf(path)));
}

export async function getFileBlob(path, mime) {
  if (!path) return null;
  const c = await cache();
  const hit = await c.match(keyOf(path));
  if (hit) return new Blob([await hit.blob()], { type: mime || hit.headers.get('content-type') || '' });
  if (!remote()) return null;
  const raw = await getBinary(`files/${path}`);
  const blob = new Blob([raw], { type: mime || raw.type || 'application/octet-stream' });
  await c.put(keyOf(path), new Response(blob, { headers: { 'content-type': blob.type } }));
  return blob;
}

export async function uploadFile(file, who = '') {
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  const path = `${uid()}.${ext}`;
  if (remote()) await putBinary(`files/${path}`, file, `${who} 예약 파일 올림: ${file.name}`);
  await (await cache()).put(keyOf(path), new Response(file, { headers: { 'content-type': file.type || 'application/octet-stream' } }));
  return { file_path: path, file_name: file.name, mime: file.type || '' };
}

export async function deleteFile(path, who = '') {
  if (!path) return;
  if (remote()) await deletePath(`files/${path}`, `${who} 예약 파일 삭제`);
  await (await cache()).delete(keyOf(path));
}

// 아직 기기에 없는 예약 파일을 미리 받아 둡니다.
export async function prefetchFiles(bookings) {
  for (const b of bookings) {
    if (!b.file_path) continue;
    try { if (!(await isCached(b.file_path))) await getFileBlob(b.file_path, b.mime); } catch { /* 다음에 다시 */ }
  }
}
