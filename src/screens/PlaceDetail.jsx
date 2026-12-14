import { useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { Page, Stars, Edited } from '../components/ui';
import { Icon } from '../components/Icons';
import MapView from '../components/MapView';
import { mapsLink, mapsSearch } from '../lib/constants';
import { fmtDuration, fmtShortW, fromMin } from '../lib/time';
import PlaceEdit from './PlaceEdit';
import AddToSchedule from './AddToSchedule';

export default function PlaceDetail({ id }) {
  const { data, place, upsert } = useStore();
  const { back, go, openBooking } = useNav();
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const p = place(id);
  if (!p) return <Page onBack={back}><p className="pad">지워진 장소예요.</p></Page>;

  const evs = data.events.filter(e => e.place_id === id).sort((a, b) => a.date.localeCompare(b.date) || a.start_min - b.start_min);
  const books = data.bookings.filter(b => b.place_id === id || evs.some(e => e.booking_id === b.id));
  const rows = [
    ['소요 시간', p.duration_min ? fmtDuration(p.duration_min) : ''],
    ['운영', p.hours],
    ['가격', p.price],
    ['예약', p.reservation],
    ['링크', p.link && <a href={p.link} target="_blank" rel="noreferrer">{p.link.replace(/^https?:\/\//, '').slice(0, 34)}</a>],
    ['메모', p.memo],
  ].filter(r => r[1]);

  return (
    <Page onBack={back} className="detail">
      <div className="dhero">
        {p.lat != null
          ? <MapView markers={[{ id: p.id, lat: p.lat, lng: p.lng, kind: 'stop', label: '★' }]} fitKey={p.id} className="mini" />
          : <div className="nomap">위치가 없어요 · 수정에서 "이름으로 찾기"</div>}
      </div>
      <div className="dbody">
        <div className="toprow"><span className="zone">{p.city}{p.zone ? ` · ${p.zone}` : ''}</span><Stars n={p.importance} /></div>
        <h2>{p.name}</h2>
        {p.name_en && <div className="en big">{p.name_en}</div>}
        {p.kind && <div className="kind big">{p.kind}</div>}
        {p.description && <p className="desc">{p.description}</p>}
        <div className="info2">
          <div className="irow"><span className="k">일정</span>
            <span className="v">
              {evs.length === 0 && <span className="muted">아직 일정에 없음</span>}
              {evs.map(e => (
                <button key={e.id} className="linkbtn block" onClick={() => go('schedule', { date: e.date })}>
                  {fmtShortW(e.date)} {fromMin(e.start_min)} ~ {fromMin(e.end_min)}
                </button>
              ))}
            </span>
          </div>
          {rows.map(([k, v]) => <div key={k} className="irow"><span className="k">{k}</span><span className="v">{v}</span></div>)}
          <div className="irow"><span className="k">다녀옴</span>
            <span className="v"><input type="checkbox" checked={!!p.visited} onChange={e => upsert('places', { ...p, visited: e.target.checked })} /></span>
          </div>
        </div>
        <div className="btns">
          {books.map(b => <button key={b.id} className="btn s" onClick={() => openBooking(b.id)}><Icon.file />바우처</button>)}
          <button className="btn s" onClick={() => setAdding(true)}>일정에 넣기</button>
          {p.lat != null && <a className="btn p" href={mapsLink(p)} target="_blank" rel="noreferrer"><Icon.nav />구글맵 길찾기</a>}
        </div>
        <div className="btns">
          <button className="btn s" onClick={() => go('map', { focus: p.id })}>지도에서 보기</button>
          <a className="btn s" href={mapsSearch(p)} target="_blank" rel="noreferrer">구글맵 정보</a>
          <button className="btn s" onClick={() => setEditing(true)}><Icon.edit />수정</button>
        </div>
        <Edited row={p} />
      </div>
      {editing && <PlaceEdit initial={p} onClose={() => setEditing(false)} onDeleted={back} />}
      {adding && <AddToSchedule place={p} onClose={() => setAdding(false)} />}
    </Page>
  );
}
