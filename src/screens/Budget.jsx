import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { Sheet, Field, Fab, Chips, Empty, Edited } from '../components/ui';
import { Icon } from '../components/Icons';
import { EXPENSE_CATS, CURRENCIES, SWATCHES } from '../lib/constants';
import { uid, won, todayIso } from '../lib/time';

const CAT_BAR = { 숙소: SWATCHES[6], 식비: SWATCHES[4], 교통: '#1FA7C4', '관광·입장': SWATCHES[3], '항공·패스·보험': SWATCHES[8], 기타: '#9AAAC2' };
const DEFAULT = { total: 20000000, targets: {}, rates: { KRW: 1 }, cityDays: {}, cities: ['공통', '도시 간 이동'], people: ['수민', '채민'] };

export function useBudget() {
  const { data, setting, stayFor, days } = useStore();
  const cfg = { ...DEFAULT, ...(setting('budget') || {}) };
  return useMemo(() => {
    const rate = c => (c && c !== 'KRW' ? Number(cfg.rates[c]) || 0 : 1);
    const krw = e => Number(e.amount || 0) * rate(e.currency);
    const ex = data.expenses;
    const spent = ex.reduce((s, e) => s + krw(e), 0);
    const named = EXPENSE_CATS.filter(c => c !== '기타');
    const targets = { ...Object.fromEntries(named.map(c => [c, Number(cfg.targets[c]) || 0])) };
    targets['기타'] = cfg.total - named.reduce((s, c) => s + targets[c], 0);
    const byCat = Object.fromEntries(EXPENSE_CATS.map(c => [c, ex.filter(e => e.category === c).reduce((s, e) => s + krw(e), 0)]));
    const totalDays = Object.values(cfg.cityDays).reduce((s, n) => s + Number(n || 0), 0) || 1;
    const foodBudget = city => (targets['식비'] * Number(cfg.cityDays[city] || 0)) / totalDays;
    const foodSpent = city => ex.filter(e => e.city === city && e.category === '식비').reduce((s, e) => s + krw(e), 0);
    const cityOf = d => stayFor(d)?.key;
    const today = days.includes(todayIso()) ? todayIso() : days[0];
    return { cfg, rate, krw, spent, targets, byCat, foodBudget, foodSpent, cityOf, today };
  }, [data.expenses, JSON.stringify(cfg), days]);
}

export default function Budget() {
  const [tab, setTab] = useState('summary');
  return (
    <div className="budget">
      <header className="head"><div><h2>예산</h2><div className="sub">2인 기준 · 원화 환산</div></div></header>
      <div className="seg2">
        {[['summary', '요약'], ['list', '지출 기록'], ['settle', '정산'], ['settings', '설정']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {tab === 'summary' && <Summary />}
      {tab === 'list' && <ExpenseList />}
      {tab === 'settle' && <Settle />}
      {tab === 'settings' && <BudgetSettings />}
    </div>
  );
}

function Summary() {
  const B = useBudget();
  const { data } = useStore();
  const { date } = useNav();
  const [adding, setAdding] = useState(null);
  const city = B.cityOf(date) || B.cityOf(B.today);
  const left = B.cfg.total - B.spent;
  const fb = B.foodBudget(city), fs = B.foodSpent(city);
  const cities = B.cfg.cities.filter(c => data.expenses.some(e => e.city === c));
  return (
    <>
      <div className="hero">
        <small>남은 예산</small>
        <b>{won(left)}원</b>
        <div className="bar"><i style={{ width: `${Math.min(100, (B.spent / B.cfg.total) * 100)}%` }} /></div>
        <div className="foot"><span>쓴 돈 {won(B.spent)}원 ({((B.spent / B.cfg.total) * 100).toFixed(1)}%)</span><span>목표 {won(B.cfg.total)}</span></div>
      </div>
      <div className="duo">
        <div className="mini"><small>식비 · {city || '-'}</small><b>{won(fb - fs)}원 남음</b><span>예산 {won(fb)} · 쓴 돈 {won(fs)}</span></div>
        <div className="mini"><small>1인당 쓴 돈</small><b>{won(B.spent / 2)}원</b><span>지출 {data.expenses.length}건</span></div>
      </div>
      <div className="cat">
        <div className="cattitle">분류별</div>
        {EXPENSE_CATS.map(c => (
          <div key={c} className="catrow">
            <div className="l">{c}<span>{won(B.byCat[c])} / {won(B.targets[c])}</span></div>
            <div className="mbar"><i style={{ width: `${Math.min(100, Math.max(1.5, (B.byCat[c] / (B.targets[c] || 1)) * 100))}%`, background: CAT_BAR[c] }} /></div>
          </div>
        ))}
      </div>
      <div className="cat">
        <div className="cattitle">도시별</div>
        {cities.length === 0 && <p className="muted pad">아직 지출이 없어요</p>}
        {cities.map(c => {
          const sum = data.expenses.filter(e => e.city === c).reduce((s, e) => s + B.krw(e), 0);
          return <div key={c} className="catrow"><div className="l">{c}<span>{won(sum)}원</span></div></div>;
        })}
      </div>
      <div className="spacer" />
      <Fab label="지출" onClick={() => setAdding({ city, category: '식비' })} />
      {adding && <ExpenseSheet initial={adding} onClose={() => setAdding(null)} />}
    </>
  );
}

function ExpenseList() {
  const { data } = useStore();
  const { date } = useNav();
  const B = useBudget();
  const [city, setCity] = useState('전체');
  const [editing, setEditing] = useState(null);
  const list = data.expenses.filter(e => city === '전체' || e.city === city)
    .sort((a, b) => (b.spent_on || '').localeCompare(a.spent_on || '') || (b.updated_at || '').localeCompare(a.updated_at || ''));

  function exportCsv() {
    const head = ['도시', '항목', '분류', '통화', '금액', '결제자', '정산', '메모', '날짜', '원화'];
    const rows = data.expenses.map(e => [e.city, e.item, e.category, e.currency, e.amount, e.payer, e.settled ? '정산완료' : '', e.memo, e.spent_on || '', Math.round(B.krw(e))]);
    const csv = '﻿' + [head, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `미니플랜_지출_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <>
      <Chips items={['전체', ...B.cfg.cities]} value={city} onChange={setCity} dark />
      <div className="list">
        {list.length === 0 && <Empty>지출 기록이 없어요</Empty>}
        {list.map(e => (
          <button key={e.id} className="xrow" onClick={() => setEditing(e)}>
            <span className="xl"><b>{e.item || e.category}</b><small>{e.city} · {e.category} · {e.payer || '결제자 없음'}{e.settled ? ' · 정산완료' : ''}</small></span>
            <span className="xr"><b>{won(B.krw(e))}원</b>{e.currency && e.currency !== 'KRW' && <small>{e.currency} {Number(e.amount).toLocaleString()}</small>}</span>
          </button>
        ))}
        <button className="btn s" onClick={exportCsv}>엑셀(CSV)로 내보내기</button>
      </div>
      <div className="spacer" />
      <Fab label="지출" onClick={() => setEditing({ city: city === '전체' ? B.cityOf(date) || '공통' : city, category: '식비' })} />
      {editing && <ExpenseSheet initial={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function ExpenseSheet({ initial, onClose }) {
  const { upsert, remove, notify } = useStore();
  const B = useBudget();
  const isNew = !initial.id;
  const [e, setE] = useState(() => ({ city: '공통', item: '', category: '기타', currency: 'EUR', amount: '', payer: '', settled: false, memo: '', spent_on: todayIso(), ...initial }));
  const set = p => setE(v => ({ ...v, ...p }));
  function save() {
    if (!Number(e.amount)) { notify('금액을 입력해 주세요'); return; }
    upsert('expenses', { ...e, id: e.id || uid(), amount: Number(e.amount) });
    onClose();
  }
  return (
    <Sheet title={isNew ? '지출 기록' : '지출 수정'} onClose={onClose} onSave={save}
      footer={<div className="btns pad"><button className="btn p" onClick={save}><Icon.check />저장</button></div>}>
      <div className="box">
        <Field label="금액">
          <input className="big" inputMode="decimal" value={e.amount === '' ? '' : Number(String(e.amount).replace(/,/g, '')).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + (String(e.amount).endsWith('.') ? '.' : '')} onChange={x => set({ amount: x.target.value.replace(/[^\d.]/g, '') })} placeholder="0" />
          <select value={e.currency} onChange={x => set({ currency: x.target.value })}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select>
        </Field>
        <div className="row muted">원화 약 {won(Number(e.amount || 0) * B.rate(e.currency))}원</div>
      </div>
      <div className="box"><div className="row wrap">{EXPENSE_CATS.map(c => <button key={c} className={`chip ${e.category === c ? 'on' : ''}`} onClick={() => set({ category: c })}>{c}</button>)}</div></div>
      <div className="box">
        <Field label="항목"><input value={e.item} onChange={x => set({ item: x.target.value })} placeholder="예: 점심 Paul" /></Field>
        <Field label="도시"><select value={e.city} onChange={x => set({ city: x.target.value })}>{B.cfg.cities.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="결제자">
          <span className="row-inline">{B.cfg.people.map(p => <button key={p} className={`chip ${e.payer === p ? 'on' : ''}`} onClick={() => set({ payer: p })}>{p}</button>)}</span>
        </Field>
        <Field label="날짜"><input type="date" value={e.spent_on || ''} onChange={x => set({ spent_on: x.target.value })} /></Field>
        <Field label="정산완료"><input type="checkbox" checked={!!e.settled} onChange={x => set({ settled: x.target.checked })} /></Field>
        <Field label="메모"><input value={e.memo || ''} onChange={x => set({ memo: x.target.value })} /></Field>
      </div>
      {!isNew && <div className="btns"><button className="btn danger" onClick={() => { if (confirm('이 지출을 지울까요?')) { remove('expenses', e.id); onClose(); } }}><Icon.trash />삭제</button></div>}
      {!isNew && <Edited row={initial} />}
    </Sheet>
  );
}

function Settle() {
  const { data, upsert } = useStore();
  const B = useBudget();
  const [a, b] = B.cfg.people;
  const open = data.expenses.filter(e => !e.settled && e.payer);
  const paid = p => open.filter(e => e.payer === p).reduce((s, e) => s + B.krw(e), 0);
  const total = paid(a) + paid(b);
  const diff = paid(a) - total / 2;
  const all = p => data.expenses.filter(e => e.payer === p).reduce((s, e) => s + B.krw(e), 0);
  const noPayer = data.expenses.filter(e => !e.payer);
  return (
    <div className="list">
      <div className="settle-card">
        {Math.abs(diff) < 1
          ? <><small>정산할 금액</small><b>정산할 것 없음</b></>
          : <><small>정산할 금액</small><b>{diff > 0 ? `${b} → ${a}` : `${a} → ${b}`} {won(Math.abs(diff))}원</b></>}
        <p>정산 안 한 지출 {open.length}건을 반반으로 나눈 금액이에요.</p>
        {open.length > 0 && <button className="btn p" onClick={() => { if (confirm('정산 안 한 지출을 모두 "정산완료"로 바꿀까요?')) open.forEach(e => upsert('expenses', { ...e, settled: true })); }}>보냈어요 · 모두 정산완료</button>}
      </div>
      <div className="cat flat">
        <div className="catrow"><div className="l">결제자<span>전체 낸 금액 · 아직 정산 안 한 금액</span></div></div>
        {[a, b].map(p => <div key={p} className="catrow"><div className="l">{p}<span>{won(all(p))} · {won(paid(p))}</span></div></div>)}
      </div>
      {noPayer.length > 0 && <p className="warn pad">결제자가 비어 있는 지출 {noPayer.length}건은 정산에서 빠져요.</p>}
    </div>
  );
}

function BudgetSettings() {
  const { saveSetting, notify } = useStore();
  const B = useBudget();
  const [cfg, setCfg] = useState(() => JSON.parse(JSON.stringify(B.cfg)));
  const named = EXPENSE_CATS.filter(c => c !== '기타');
  const etc = cfg.total - named.reduce((s, c) => s + Number(cfg.targets[c] || 0), 0);
  const num = v => Number(String(v).replace(/[^\d.]/g, '')) || 0;
  return (
    <div className="list">
      <div className="box">
        <Field label="총 목표"><input inputMode="numeric" value={won(cfg.total)} onChange={e => setCfg({ ...cfg, total: num(e.target.value) })} /></Field>
        {named.map(c => (
          <Field key={c} label={c}><input inputMode="numeric" value={won(cfg.targets[c] || 0)} onChange={e => setCfg({ ...cfg, targets: { ...cfg.targets, [c]: num(e.target.value) } })} /></Field>
        ))}
        <div className="row muted">기타·예비비 {won(etc)}원 (총 목표에서 나머지)</div>
      </div>
      <div className="box">
        <div className="row"><b>환율 (1단위당 원)</b></div>
        {CURRENCIES.filter(c => c !== 'KRW').map(c => (
          <Field key={c} label={c}><input inputMode="decimal" value={cfg.rates[c] ?? ''} onChange={e => setCfg({ ...cfg, rates: { ...cfg.rates, [c]: e.target.value } })} /></Field>
        ))}
      </div>
      <div className="box">
        <div className="row"><b>도시별 머무는 일수</b><span className="muted right">식비 예산 나누기용</span></div>
        {Object.keys(cfg.cityDays).map(c => (
          <Field key={c} label={c}><input inputMode="numeric" value={cfg.cityDays[c]} onChange={e => setCfg({ ...cfg, cityDays: { ...cfg.cityDays, [c]: num(e.target.value) } })} /></Field>
        ))}
      </div>
      <button className="btn p" onClick={() => {
        const rates = Object.fromEntries(Object.entries(cfg.rates).map(([k, v]) => [k, Number(v) || 0]));
        saveSetting('budget', { ...cfg, rates }); notify('설정을 저장했어요');
      }}>설정 저장</button>
      <div className="spacer" />
    </div>
  );
}
