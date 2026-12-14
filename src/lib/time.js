const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

export const pad = n => String(n).padStart(2, '0');
export const toMin = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
export const fromMin = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

export function parseDate(d) { const [y, m, day] = d.split('-').map(Number); return new Date(y, m - 1, day); }
export function isoDate(dt) { return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`; }
export const todayIso = () => isoDate(new Date());

export function dateRange(from, to) {
  const out = []; const end = parseDate(to);
  for (let d = parseDate(from); d <= end; d.setDate(d.getDate() + 1)) out.push(isoDate(d));
  return out;
}

export const weekday = d => WEEK[parseDate(d).getDay()];
export const fmtLong = d => { const dt = parseDate(d); return `${dt.getMonth() + 1}월 ${dt.getDate()}일 ${WEEK[dt.getDay()]}`; };
export const fmtShort = d => { const dt = parseDate(d); return `${dt.getMonth() + 1}/${dt.getDate()}`; };
export const fmtShortW = d => `${fmtShort(d)} (${weekday(d)})`;

export function fmtDuration(min) {
  if (!min) return '';
  const h = Math.floor(min / 60), m = min % 60;
  return h ? (m ? `${h}시간 ${m}분` : `${h}시간`) : `${m}분`;
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
export const won = n => Math.round(Number(n) || 0).toLocaleString('ko-KR');
