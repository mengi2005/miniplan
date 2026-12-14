import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { Icon } from '../components/Icons';
import { Sheet } from '../components/ui';
import { SWATCHES, rgba } from '../lib/constants';
import { fmtLong, fmtShortW, fromMin, pad } from '../lib/time';
import EventSheet from './EventSheet';

const H0 = 6, H1 = 24;            // 06:00 ~ 24:00
const ROWS = H1 - H0;
const RH = 38, CH = 32, LABEL_W = 40;
const LONG_PRESS = 260;

export default function Schedule() {
  const { data, days, stayFor } = useStore();
  const { date, setDate } = useNav();
  const [sheet, setSheet] = useState(null);
  const [pickDay, setPickDay] = useState(false);
  const [sel, setSel] = useState(null);
  const gridRef = useRef(null);
  const scrollRef = useRef(null);

  const idx = days.indexOf(date);
  const stay = stayFor(date);
  const events = useMemo(() => data.events.filter(e => e.date === date).sort((a, b) => a.start_min - b.start_min), [data.events, date]);

  // 처음 열 때 첫 일정 근처로 스크롤
  useEffect(() => {
    const first = events[0]?.start_min ?? 9 * 60;
    if (scrollRef.current) scrollRef.current.scrollTop = Math.max(0, (Math.floor(first / 60) - H0 - 1) * RH);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  // 길게 눌러 끌기 → 시간 선택. 짧게 움직이면 그냥 스크롤.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    let timer = null, start = null, dragging = false, a = 0, b = 0;
    const slotAt = (x, y) => {
      const r = grid.getBoundingClientRect();
      const col = Math.min(11, Math.max(0, Math.floor((x - r.left - LABEL_W) / ((r.width - LABEL_W) / 12))));
      const row = Math.min(ROWS - 1, Math.max(0, Math.floor((y - r.top) / RH)));
      return row * 12 + col;
    };
    const begin = (x, y) => { dragging = true; a = b = slotAt(x, y); setSel({ a, b }); };
    const finish = () => {
      if (!dragging) return;
      dragging = false;
      const lo = Math.min(a, b), hi = Math.max(a, b);
      setSel(null);
      setSheet({ date, start_min: H0 * 60 + lo * 5, end_min: H0 * 60 + (hi + 1) * 5, fromDrag: true });
    };
    const edgeScroll = y => {
      const sc = scrollRef.current; if (!sc) return;
      const r = sc.getBoundingClientRect();
      if (y > r.bottom - 50) sc.scrollTop += 12; else if (y < r.top + 50) sc.scrollTop -= 12;
    };
    const onTouchStart = e => {
      if (e.target.closest('.ev')) return;
      const t = e.touches[0];
      start = { x: t.clientX, y: t.clientY };
      timer = setTimeout(() => begin(start.x, start.y), LONG_PRESS);
    };
    const onTouchMove = e => {
      const t = e.touches[0];
      if (!dragging) {
        if (start && Math.hypot(t.clientX - start.x, t.clientY - start.y) > 8) { clearTimeout(timer); start = null; }
        return;
      }
      e.preventDefault();
      b = slotAt(t.clientX, t.clientY); setSel({ a, b }); edgeScroll(t.clientY);
    };
    const onTouchEnd = () => { clearTimeout(timer); start = null; finish(); };
    const onMouseDown = e => { if (e.button || e.target.closest('.ev')) return; begin(e.clientX, e.clientY); };
    const onMouseMove = e => { if (dragging) { b = slotAt(e.clientX, e.clientY); setSel({ a, b }); } };
    grid.addEventListener('touchstart', onTouchStart, { passive: true });
    grid.addEventListener('touchmove', onTouchMove, { passive: false });
    grid.addEventListener('touchend', onTouchEnd);
    grid.addEventListener('touchcancel', onTouchEnd);
    grid.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', finish);
    grid.addEventListener('contextmenu', e => e.preventDefault());
    return () => {
      clearTimeout(timer);
      grid.removeEventListener('touchstart', onTouchStart);
      grid.removeEventListener('touchmove', onTouchMove);
      grid.removeEventListener('touchend', onTouchEnd);
      grid.removeEventListener('touchcancel', onTouchEnd);
      grid.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', finish);
    };
  }, [date]);

  const cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < 12; c++) cells.push(<i key={`${r}-${c}`} className="cell" style={cellStyle(r, c, 1)} />);

  const blocks = [];
  for (const ev of events) {
    const segs = segments(ev.start_min, ev.end_min);
    if (!segs.length) continue;
    const best = segs.reduce((m, s) => (s.c1 - s.c0 > m.c1 - m.c0 ? s : m), segs[0]);
    const color = SWATCHES[ev.color ?? 6];
    const strong = SWATCHES[Math.max(ev.color ?? 6, 5)];
    const bg = (ev.color ?? 6) >= 6 ? rgba(color, 0.22) : (ev.color ?? 6) <= 1 ? color : rgba(color, 0.6);
    segs.forEach((s, i) => blocks.push(
      <button key={`${ev.id}-${i}`} className={`ev ${ev.category === '이동' ? 'move' : ''}`}
        style={{ ...cellStyle(s.r, s.c0, s.c1 - s.c0), backgroundColor: bg }}
        onClick={() => setSheet(ev)}>
        {i === 0 && <i className="mk" style={{ background: strong }} />}
        {s === best && <span className="lb">{ev.title}{ev.booking_id && s.c1 - s.c0 >= 7 ? <em className="tag">예약</em> : null}</span>}
      </button>
    ));
  }

  const selCells = [];
  if (sel) {
    const lo = Math.min(sel.a, sel.b), hi = Math.max(sel.a, sel.b);
    for (let k = lo; k <= hi; k++) selCells.push(<i key={k} className="sel" style={cellStyle(Math.floor(k / 12), k % 12, 1)} />);
  }

  return (
    <div className="schedule">
      <header className="head">
        <div>
          <h2>{fmtLong(date)}</h2>
          <div className="sub">
            <span className="pill">Day {idx + 1}</span>
            {stay ? `${stay.city} · ${stay.lodging}` : ''}
          </div>
        </div>
        <div className="headbtns">
          <button className="roundbtn sm" disabled={idx <= 0} onClick={() => setDate(days[idx - 1])} aria-label="이전 날"><Icon.left /></button>
          <button className="roundbtn" onClick={() => setPickDay(true)} aria-label="날짜 고르기"><Icon.calendar /></button>
          <button className="roundbtn sm" disabled={idx >= days.length - 1} onClick={() => setDate(days[idx + 1])} aria-label="다음 날"><Icon.right /></button>
        </div>
      </header>
      <div className="mins" style={{ marginLeft: LABEL_W + 16 }}>
        {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m, i) => <span key={m} style={{ left: `${(i + 0.5) / 12 * 100}%` }}>{m}</span>)}
      </div>
      <div className="tt-scroll" ref={scrollRef}>
        <div className="grid" ref={gridRef} style={{ height: ROWS * RH }}>
          {Array.from({ length: ROWS }, (_, r) => <span key={r} className="hr" style={{ top: r * RH + 8 }}>{pad((H0 + r) % 24)}</span>)}
          {cells}{blocks}{selCells}
        </div>
        <p className="hint">빈 칸을 길게 누른 채 끌면 일정이 추가돼요</p>
      </div>
      {sel && (
        <div className="bubble">
          <small>종료 시간</small>
          <b>{fromMin(H0 * 60 + (Math.max(sel.a, sel.b) + 1) * 5)}</b>
        </div>
      )}
      {sheet && <EventSheet initial={sheet} onClose={() => setSheet(null)} />}
      {pickDay && (
        <Sheet title="날짜 고르기" onClose={() => setPickDay(false)}>
          <div className="daylist">
            {days.map((d, i) => {
              const s = stayFor(d);
              const n = data.events.filter(e => e.date === d).length;
              return (
                <button key={d} className={`dayrow ${d === date ? 'on' : ''}`} onClick={() => { setDate(d); setPickDay(false); }}>
                  <span className="pill">Day {i + 1}</span>
                  <b>{fmtShortW(d)}</b>
                  <span className="muted">{s?.city || ''}</span>
                  <span className="muted right">일정 {n}개</span>
                </button>
              );
            })}
          </div>
        </Sheet>
      )}
    </div>
  );
}

function cellStyle(r, c, n) {
  return {
    top: r * RH,
    left: `calc(${LABEL_W}px + (100% - ${LABEL_W}px) * ${c / 12})`,
    width: `calc((100% - ${LABEL_W}px) * ${n / 12} - 4px)`,
    height: CH,
  };
}

function segments(s, e) {
  const out = [];
  for (let h = Math.floor(s / 60); h * 60 < e; h++) {
    const r = h - H0;
    if (r < 0 || r >= ROWS) continue;
    const a = Math.max(s, h * 60) - h * 60, b = Math.min(e, h * 60 + 60) - h * 60;
    out.push({ r, c0: Math.floor(a / 5), c1: Math.max(Math.ceil(b / 5), Math.floor(a / 5) + 1) });
  }
  return out;
}
