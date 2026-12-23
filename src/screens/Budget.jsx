import { useEffect, useMemo, useState } from 'react';
import { useLiveRates, liveRate, refreshLiveRates, fmtUpdated } from '../lib/rates';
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
  const live = useLiveRates();
  return useMemo(() => {
    const rate = c => (c && c !== 'KRW' ? Number(cfg.rates[c]) || 0 : 1);
    // 새로 적는 지출의 기본 환율: 최신 환율(자동) → 없으면 설정 환율
    const nowRate = c => (c && c !== 'KRW' ? liveRate(live, c) || rate(c) : 1);
    const liveAt = fmtUpdated(live);
    // 지출마다 적을 때의 환율을 같이 저장 → 나중에 환율이 바뀌어도 이미 쓴 돈은 그대로
    const rateOf = e => (!e.currency || e.currency === 'KRW' ? 1 : Number(e.rate) || rate(e.currency));
    const krw = e => Number(e.amount || 0) * rateOf(e);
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
    return { cfg, rate, nowRate, liveAt, rateOf, krw, spent, targets, byCat, foodBudget, foodSpent, cityOf, today };
  }, [data.expenses, JSON.stringify(cfg), days, live]);
}

export default function Budget() {
  const [tab, setTab] = useState('summary');
  return (
    <div className="budget">
      <header className="head"><div><h2>예산</h2><div className="sub">2인 기준 · 원화 환산</div></div></header>
      <div className="seg2">
        {[['summary', '요약'], ['food', '식비'], ['list', '지출 기록'], ['settle', '정산'], ['rates', '환율'], ['settings', '설정']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {tab === 'summary' && <Summary onFood={() => setTab('food')} />}
      {tab === 'food' && <Food />}
      {tab === 'list' && <ExpenseList />}
      {tab === 'settle' && <Settle />}
      {tab === 'rates' && <Rates />}
      {tab === 'settings' && <BudgetSettings />}
    </div>
  );
}

// 식비: 지출 기록 중 분류가 "식비"인 것을 도시별로 모아 예산과 비교
function Food() {
  const { data } = useStore();
  const { date } = useNav();
  const B = useBudget();
  const [open, setOpen] = useState(null);
  const [editing, setEditing] = useState(null);
  const now = B.cityOf(date) || B.cityOf(B.today);
  const food = data.expenses.filter(e => e.category === '식비');
  // 머무는 도시 순서대로, 식비 기록이 있는 다른 도시(공통 등)는 뒤에
  const stayCities = Object.keys(B.cfg.cityDays);
  const extra = [...new Set(food.map(e => e.city))].filter(c => !stayCities.includes(c));
  const rows = [...stayCities, ...extra].map(c => {
    const list = food.filter(e => e.city === c).sort((a, b) => (b.spent_on || '').localeCompare(a.spent_on || ''));
    const spent = list.reduce((s, e) => s + B.krw(e), 0);
    const budget = stayCities.includes(c) ? B.foodBudget(c) : 0;
    return { c, list, spent, budget, days: Number(B.cfg.cityDays[c] || 0) };
  });
  const total = B.targets['식비'];
  const spent = food.reduce((s, e) => s + B.krw(e), 0);
  return (
    <>
      <div className="hero food">
        <small>식비 남은 돈</small>
        <b>{won(total - spent)}원</b>
        <div className="bar"><i style={{ width: `${Math.min(100, (spent / (total || 1)) * 100)}%` }} /></div>
        <div className="foot"><span>쓴 돈 {won(spent)}원 · {food.length}건</span><span>식비 예산 {won(total)}</span></div>
      </div>
      <div className="cat">
        <div className="cattitle">도시별 식비<span className="muted right">눌러서 기록 보기</span></div>
        {rows.map(r => {
          const left = r.budget - r.spent;
          const over = left < 0;
          const pct = r.budget ? (r.spent / r.budget) * 100 : r.spent ? 100 : 0;
          return (
            <div key={r.c} className={`catrow foodrow ${r.c === now ? 'now' : ''}`}>
              <button className="l" onClick={() => setOpen(open === r.c ? null : r.c)}>
                <span className="fc">{r.c}{r.c === now && <em>지금</em>}{r.days ? <small>{r.days}일</small> : null}</span>
                <span className={over ? 'over' : 'left'}>{r.budget ? (over ? `${won(-left)}원 초과` : `${won(left)}원 남음`) : `${won(r.spent)}원`}</span>
              </button>
              {r.budget > 0 && <div className="fsub">쓴 돈 {won(r.spent)} / 예산 {won(r.budget)}{r.days ? ` · 하루 ${won(r.budget / r.days)}` : ''}</div>}
              <div className="mbar"><i style={{ width: `${Math.min(100, Math.max(1.5, pct))}%`, background: over ? '#E5484D' : CAT_BAR['식비'] }} /></div>
              {open === r.c && (
                <div className="flist">
                  {r.list.length === 0 && <p className="muted">아직 식비 기록이 없어요</p>}
                  {r.list.map(e => (
                    <button key={e.id} className="xrow" onClick={() => setEditing(e)}>
                      <span className="xl"><b>{e.item || '식비'}</b><small>{e.spent_on || ''}{e.payer ? ` · ${e.payer}` : ''}</small></span>
                      <span className="xr"><b>{won(B.krw(e))}원</b>{e.currency && e.currency !== 'KRW' && <small>{e.currency} {Number(e.amount).toLocaleString()} · {Number(B.rateOf(e)).toLocaleString('ko-KR', { maximumFractionDigits: 2 })}</small>}</span>
                    </button>
                  ))}
                  <button className="btn s" onClick={() => setEditing({ city: r.c, category: '식비' })}>+ {r.c} 식비 기록</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="muted pad">도시별 예산 = 식비 예산 ÷ 전체 일수 × 그 도시에 머무는 일수. 일수는 설정에서 바꿀 수 있어요.</p>
      <div className="spacer" />
      <Fab label="식비" onClick={() => setEditing({ city: now || '공통', category: '식비' })} />
      {editing && <ExpenseSheet initial={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function Summary({ onFood }) {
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
        <div className="mini" onClick={onFood} role="button"><small>식비 · {city || '-'} ›</small><b>{won(fb - fs)}원 남음</b><span>예산 {won(fb)} · 쓴 돈 {won(fs)}</span></div>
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
    const head = ['도시', '항목', '분류', '통화', '금액', '환율', '결제자', '정산', '메모', '날짜', '원화'];
    const rows = data.expenses.map(e => [e.city, e.item, e.category, e.currency, e.amount, B.rateOf(e), e.payer, e.settled ? '정산완료' : '', e.memo, e.spent_on || '', Math.round(B.krw(e))]);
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
            <span className="xl"><b>{e.item || e.category}</b><small>{e.booking_id && <em className="badge">예약</em>}{e.city} · {e.category} · {e.payer || '결제자 없음'}{e.settled ? ' · 정산완료' : ''}</small></span>
            <span className="xr"><b>{won(B.krw(e))}원</b>{e.currency && e.currency !== 'KRW' && <small>{e.currency} {Number(e.amount).toLocaleString()} · {Number(B.rateOf(e)).toLocaleString('ko-KR', { maximumFractionDigits: 2 })}</small>}</span>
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
  // 환율: 이 지출에 고정 (처음엔 최신 환율, 카드·출금 환율로 고칠 수 있음)
  // 예전에 적은(환율 없는) 지출은 설정 환율 그대로 보여 줌 → 열었다 저장해도 금액이 바뀌지 않게
  const [rate, setRate] = useState(() => (initial.rate != null ? String(initial.rate) : String((initial.id ? B.rate : B.nowRate)(initial.currency || e.currency) || '')));
  const [touched, setTouched] = useState(initial.rate != null || Boolean(initial.id));
  const foreign = e.currency && e.currency !== 'KRW';
  useEffect(() => { if (!touched) setRate(String(B.nowRate(e.currency) || '')); }, [B.liveAt]);
  function save() {
    if (!Number(e.amount)) { notify('금액을 입력해 주세요'); return; }
    if (foreign && !Number(rate)) { notify('환율을 입력해 주세요'); return; }
    upsert('expenses', { ...e, id: e.id || uid(), amount: Number(e.amount), rate: foreign ? Number(rate) : null });
    onClose();
  }
  return (
    <Sheet title={isNew ? '지출 기록' : '지출 수정'} onClose={onClose} onSave={save}
      footer={<div className="btns pad"><button className="btn p" onClick={save}><Icon.check />저장</button></div>}>
      <div className="box">
        <Field label="금액">
          <input className="big" inputMode="decimal" value={e.amount === '' ? '' : Number(String(e.amount).replace(/,/g, '')).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + (String(e.amount).endsWith('.') ? '.' : '')} onChange={x => set({ amount: x.target.value.replace(/[^\d.]/g, '') })} placeholder="0" />
          <select value={e.currency} onChange={x => { set({ currency: x.target.value }); setRate(String(B.nowRate(x.target.value) || '')); setTouched(false); }}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select>
        </Field>
        {foreign && <Field label="환율"><input inputMode="decimal" value={rate} onChange={x => { setRate(x.target.value.replace(/[^\d.]/g, '')); setTouched(true); }} placeholder="1단위당 원" /></Field>}
        {foreign && !touched && B.liveAt && <div className="row muted small">최신 환율 자동 적용 · {B.liveAt}</div>}
        <div className="row muted">원화 {won(Number(e.amount || 0) * (foreign ? Number(rate) || 0 : 1))}원{foreign ? ' · 이 지출은 이 환율로 고정돼요. 카드·출금 환율이 다르면 고쳐 주세요' : ''}</div>
      </div>
      {e.booking_id && <p className="muted pad small">예약 "{e.item}"에서 자동으로 만든 기록이에요. 금액·통화·결제자는 예약에서 고치면 여기에도 반영돼요. (정산완료·메모는 여기서 고쳐도 돼요)</p>}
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

// 환율 탭: 최신 환율(자동)과 인터넷이 없을 때 쓰는 기본 환율
function Rates() {
  const { saveSetting, notify, setting, data, upsert } = useStore();
  const B = useBudget();
  const live = useLiveRates();
  const [rates, setRates] = useState(() => ({ ...B.cfg.rates }));
  const [loading, setLoading] = useState(false);
  const others = CURRENCIES.filter(c => c !== 'KRW');
  const unlocked = data.expenses.filter(x => x.currency && x.currency !== 'KRW' && !Number(x.rate) && B.rate(x.currency));
  const fmt = v => Number(v).toLocaleString('ko-KR', { maximumFractionDigits: 4 });
  async function check() {
    if (!navigator.onLine) { notify('인터넷이 없어서 기본 환율을 써요'); return; }
    setLoading(true);
    try { await refreshLiveRates(true); notify('최신 환율을 확인했어요'); } catch { notify('환율을 불러오지 못했어요'); }
    setLoading(false);
  }
  function save(next) {
    const clean = Object.fromEntries(Object.entries(next).map(([k, v]) => [k, Number(v) || 0]));
    if (others.every(c => clean[c] === B.rate(c))) return;
    // 기본 환율을 바꾸기 전에, 환율 없이 적힌 예전 지출은 지금 환율로 고정 → 이미 쓴 돈이 바뀌지 않게
    unlocked.forEach(x => upsert('expenses', { ...x, rate: B.rate(x.currency) }));
    saveSetting('budget', { ...(setting('budget') || {}), rates: clean });
  }
  return (
    <div className="list">
      <div className="box">
        <div className="row"><b>최신 환율</b><span className="muted small">&nbsp;10분마다 자동</span><button className="chip right" onClick={check} disabled={loading}>{loading ? '확인 중…' : '지금 다시 확인'}</button></div>
        {others.map(c => (
          <div key={c} className="field"><span className="k">{c}</span><span className="right"><b>{liveRate(live, c) ? fmt(liveRate(live, c)) + '원' : '—'}</b></span></div>
        ))}
        <div className="row muted small">{live?.updated ? fmtUpdated(live) : '아직 받아 온 환율이 없어요. 인터넷에 연결되면 자동으로 받아 와요.'}</div>
        <div className="row muted small">새로 적는 지출·예약에는 이 환율이 자동으로 들어가고, 저장하는 순간 그 지출에 고정돼요. 이미 적은 지출은 바뀌지 않아요.</div>
      </div>
      <div className="box">
        <div className="row"><b>기본 환율</b><span className="muted small">&nbsp;인터넷이 없을 때</span><button className="chip right" disabled={!live?.perKrw} onClick={() => { const got = Object.fromEntries(others.map(c => [c, liveRate(live, c)]).filter(([, v]) => v)); const next = { ...rates, ...got }; setRates(next); save(next); notify('최신 환율을 기본 환율로 저장했어요'); }}>최신 환율로 채우기</button></div>
        {others.map(c => (
          <Field key={c} label={c}><input inputMode="decimal" value={rates[c] ?? ''} onChange={e => setRates({ ...rates, [c]: e.target.value.replace(/[^\d.]/g, '') })} onBlur={() => save(rates)} placeholder="1단위당 원" /></Field>
        ))}
        <div className="row muted small">최신 환율을 못 받아 올 때(비행기·지하철 등) 새 지출에 이 값을 써요. 고치면 바로 저장돼요.</div>
      </div>
      {unlocked.length > 0 && (
        <div className="box">
          <div className="row"><span className="muted small">환율이 고정되지 않은 예전 지출 {unlocked.length}건</span><button className="chip right" onClick={() => { if (confirm(`예전 지출 ${unlocked.length}건에 지금 기본 환율을 고정할까요?`)) { unlocked.forEach(x => upsert('expenses', { ...x, rate: B.rate(x.currency) })); notify('환율을 고정했어요'); } }}>지금 환율로 고정</button></div>
        </div>
      )}
      <p className="muted pad small">💡 카드 명세서나 출금 환율이 다르면 <b>지출 기록</b>에서 그 지출을 눌러 환율을 고쳐 주세요.</p>
      <div className="spacer" />
    </div>
  );
}

function BudgetSettings() {
  const { saveSetting, notify, setting } = useStore();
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
        <div className="row"><b>도시별 머무는 일수</b><span className="muted right">식비 예산 나누기용</span></div>
        {Object.keys(cfg.cityDays).map(c => (
          <Field key={c} label={c}><input inputMode="numeric" value={cfg.cityDays[c]} onChange={e => setCfg({ ...cfg, cityDays: { ...cfg.cityDays, [c]: num(e.target.value) } })} /></Field>
        ))}
      </div>
      <button className="btn p" onClick={() => {
        saveSetting('budget', { ...cfg, rates: (setting('budget') || {}).rates || cfg.rates }); notify('설정을 저장했어요');
      }}>설정 저장</button>
      <div className="spacer" />
    </div>
  );
}
