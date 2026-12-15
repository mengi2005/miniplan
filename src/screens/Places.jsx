import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { Chips, Stars, Fab, Empty } from '../components/ui';
import { fmtDuration, fmtShortW, fromMin } from '../lib/time';
import PlaceEdit from './PlaceEdit';

// 구역 A~G 먼저, 기타·교통은 맨 뒤
const zoneRank = z => (!z ? 2 : z === '기타' ? 3 : z === '교통' ? 4 : /^[A-Z]/.test(z) ? 0 : 1);

export default function Places() {
  const { data, stayFor } = useStore();
  const { date, openPlace } = useNav();
  const cities = useMemo(() => [...new Set(data.places.map(p => p.city))], [data.places]);
  const [city, setCity] = useState(() => stayFor(date)?.city || '전체');
  const [imp, setImp] = useState(0);
  const [only, setOnly] = useState('all');
  const [resv, setResv] = useState('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);

  // 장소별 일정 (날짜·시간 순)
  const evsOf = useMemo(() => {
    const m = new Map();
    for (const e of data.events) if (e.place_id) { if (!m.has(e.place_id)) m.set(e.place_id, []); m.get(e.place_id).push(e); }
    for (const l of m.values()) l.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.start_min - b.start_min));
    return m;
  }, [data.events]);
  const planned = evsOf;
  const list = data.places
    .filter(p => city === '전체' || p.city === city)
    .filter(p => p.importance >= imp)
    .filter(p => only === 'all' || (only === 'unplanned' ? !planned.has(p.id) : planned.has(p.id)))
    .filter(p => resv === 'all' || p.reservation === resv)
    .filter(p => !q || `${p.name} ${p.name_en || ''} ${p.kind || ''} ${p.description} ${p.zone}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => zoneRank(a.zone) - zoneRank(b.zone) || ((a.zone || '') < (b.zone || '') ? -1 : (a.zone || '') > (b.zone || '') ? 1 : 0) || b.importance - a.importance);

  const inCity = data.places.filter(p => city === '전체' || p.city === city);
  return (
    <div className="places">
      <header className="head">
        <div>
          <h2>장소</h2>
          <div className="sub">{city === '전체' ? '전체' : city} 관광지 {inCity.length}곳 · 일정에 넣은 곳 {inCity.filter(p => planned.has(p.id)).length}곳</div>
        </div>
      </header>
      <div className="searchbox"><input placeholder="이름·영문·종류 검색 (예: 성당, 궁전)" value={q} onChange={e => setQ(e.target.value)} /></div>
      <Chips items={['전체', ...cities]} value={city} onChange={setCity} dark />
      <Chips items={[[0, '중요도 전체'], [3, '★★★ 필수'], [2, '★★ 이상']]} value={imp} onChange={setImp} />
      <Chips items={[['all', '전부'], ['unplanned', '일정에 없음'], ['planned', '일정에 있음']]} value={only} onChange={setOnly} />
      <Chips items={[['all', '예약 전체'], ...['예약 필요', '예약 완료'].map(r => [r, `${r} ${inCity.filter(p => p.reservation === r).length}`])]} value={resv} onChange={setResv} />
      <div className="list">
        {list.length === 0 && <Empty>조건에 맞는 장소가 없어요</Empty>}
        {list.map(p => (
          <button key={p.id} className="pcard" onClick={() => openPlace(p.id)}>
            <div className="top">
              <h4>{p.name}</h4>
              {p.zone && <span className="zone">{city === '전체' ? `${p.city} · ` : ''}{p.zone}</span>}
              <Stars n={p.importance} />
            </div>
            {p.name_en && <div className="en">{p.name_en}</div>}
            {p.kind && <div className="kind">{p.kind}</div>}
            {p.description && <p>{p.description}</p>}
            <div className="meta">
              {p.duration_min ? <span>{fmtDuration(p.duration_min)}</span> : null}
              {p.price && <span>{p.price}</span>}
              {p.hours && <span>{p.hours}</span>}
              {p.reservation && <span className={p.reservation === '예약 완료' ? 'done' : p.reservation === '예약 필요' ? 'need' : ''}>{p.reservation}</span>}
              {(evsOf.get(p.id) || []).map(e => <span key={e.id} className="when">{fmtShortW(e.date)} {fromMin(e.start_min)} ~ {fromMin(e.end_min)}</span>)}
            </div>
          </button>
        ))}
      </div>
      <Fab label="장소 추가" onClick={() => setEditing({ city: city === '전체' ? cities[0] || '' : city })} />
      {editing && <PlaceEdit initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
