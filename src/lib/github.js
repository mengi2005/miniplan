import { DATA_REPO, DATA_BRANCH } from '../config';

const API = 'https://api.github.com';
const KEY = 'miniplan-key';

// 링크 #k=... 또는 붙여 넣은 링크/열쇠에서 토큰을 꺼내 저장
export function parseKey(text) {
  const m = String(text || '').match(/(github_pat_[A-Za-z0-9_]+|gh[pousr]_[A-Za-z0-9]+)/);
  return m ? m[1] : null;
}
export function initKeyFromUrl() {
  const k = parseKey(decodeURIComponent(location.hash));
  if (k) localStorage.setItem(KEY, k);
}
export const getKey = () => localStorage.getItem(KEY);
export const setKey = k => localStorage.setItem(KEY, k);
export const clearKey = () => localStorage.removeItem(KEY);

export class GhError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function gh(path, opts = {}) {
  let res;
  try {
    res = await fetch(`${API}/repos/${DATA_REPO}${path}`, {
      ...opts,
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${getKey()}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(opts.headers || {}),
      },
    });
  } catch (e) {
    throw new GhError(0, '네트워크 연결 없음');
  }
  return res;
}

async function ok(res) {
  if (res.ok) return res;
  let msg = res.statusText;
  try { msg = (await res.json()).message || msg; } catch { /* 본문 없음 */ }
  throw new GhError(res.status, msg);
}

export async function checkAccess() {
  const res = await gh('');
  if (res.status === 401 || res.status === 403 || res.status === 404) return false;
  await ok(res);
  return true;
}

export async function headSha() {
  const res = await ok(await gh(`/branches/${DATA_BRANCH}`));
  return (await res.json()).commit.sha;
}

// ---------- 인코딩 ----------
function bytesToB64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const textToB64 = s => bytesToB64(new TextEncoder().encode(s));
const b64ToText = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));

// ---------- JSON 파일 ----------
export async function readJson(path) {
  const res = await gh(`/contents/${path}?ref=${DATA_BRANCH}`);
  if (res.status === 404) return { data: null, sha: null };
  const meta = await (await ok(res)).json();
  let text;
  if (meta.encoding === 'base64' && meta.content) text = b64ToText(meta.content);
  else text = await (await ok(await gh(`/contents/${path}?ref=${DATA_BRANCH}`, { headers: { Accept: 'application/vnd.github.raw' } }))).text();
  return { data: JSON.parse(text), sha: meta.sha };
}

export async function writeJson(path, data, sha, message) {
  const body = { message, content: textToB64(JSON.stringify(data, null, 1) + '\n'), branch: DATA_BRANCH };
  if (sha) body.sha = sha;
  const res = await ok(await gh(`/contents/${path}`, { method: 'PUT', body: JSON.stringify(body) }));
  return (await res.json()).content.sha;
}

// ---------- 예약 파일 ----------
export async function putBinary(path, blob, message) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const body = { message, content: bytesToB64(bytes), branch: DATA_BRANCH };
  await ok(await gh(`/contents/${path}`, { method: 'PUT', body: JSON.stringify(body) }));
}

export async function getBinary(path) {
  const res = await ok(await gh(`/contents/${path}?ref=${DATA_BRANCH}`, { headers: { Accept: 'application/vnd.github.raw' } }));
  return res.blob();
}

export async function deletePath(path, message) {
  const res = await gh(`/contents/${path}?ref=${DATA_BRANCH}`);
  if (res.status === 404) return;
  const { sha } = await (await ok(res)).json();
  await ok(await gh(`/contents/${path}`, { method: 'DELETE', body: JSON.stringify({ message, sha, branch: DATA_BRANCH }) }));
}
