import { useEffect, useState } from 'react';

// 최신 환율 자동 불러오기: 앱을 열 때와 켜 둔 동안 10분마다 확인해서, 새 지출의 기본 환율로 씀
// 지출에는 적는 순간의 환율이 고정되므로, 여기 값이 바뀌어도 이미 적은 지출은 그대로
const KEY = 'miniplan-live-rates';
const TTL = 10 * 60 * 1000;
let timer = null;
const subs = new Set();
let state = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } })();
let loading = null;

const round = v => (v >= 100 ? Math.round(v) : v >= 1 ? Math.round(v * 100) / 100 : Math.round(v * 10000) / 10000);

export async function refreshLiveRates(force = false) {
  if (!force && state && Date.now() - state.at < TTL) return state;
  if (!navigator.onLine) return state;
  if (loading) return loading;
  loading = (async () => {
    try {
      const d = await (await fetch('https://open.er-api.com/v6/latest/KRW')).json();
      if (d.result !== 'success') throw new Error('환율을 불러오지 못했어요');
      state = { at: Date.now(), updated: d.time_last_update_unix * 1000, perKrw: d.rates };
      localStorage.setItem(KEY, JSON.stringify(state));
      subs.forEach(f => f(state));
      return state;
    } finally { loading = null; }
  })();
  return loading;
}

// 1단위당 원 (없으면 0)
export const liveRate = (s, c) => (c && c !== 'KRW' && s?.perKrw?.[c] ? round(1 / s.perKrw[c]) : 0);

export function useLiveRates() {
  const [s, setS] = useState(state);
  useEffect(() => {
    subs.add(setS);
    refreshLiveRates().catch(() => {});
    if (!timer) timer = setInterval(() => refreshLiveRates(true).catch(() => {}), TTL);
    const onVisible = () => { if (document.visibilityState === 'visible') refreshLiveRates().catch(() => {}); };
    document.addEventListener('visibilitychange', onVisible);
    const onOnline = () => refreshLiveRates().catch(() => {});
    window.addEventListener('online', onOnline);
    return () => { subs.delete(setS); window.removeEventListener('online', onOnline); document.removeEventListener('visibilitychange', onVisible); };
  }, []);
  return s;
}

const hm = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
// 최종 업데이트: 환율 제공처가 값을 바꾼 시각 · 앱이 마지막으로 확인한 시각
export const fmtUpdated = s => (s?.updated ? `최종 업데이트 ${hm(s.updated)} · 확인 ${hm(s.at).split(' ')[1]}` : '');
