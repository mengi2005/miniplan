import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import MapView from '../components/MapView';
import { Stars } from '../components/ui';
import { mapsLink } from '../lib/constants';
import { fmtShortW, fromMin } from '../lib/time';
import AddToSchedule from './AddToSchedule';

export default function MapScreen() {
  const { data, days, stayFor, place: getPlace } = useStore();
  const { date, setDate, openPlace, mapFocus } = useNav();
  const [mode, setMode] = useState(mapFocus ? 'city' : 'day');
  const cities = useMemo(() => [...new Set(data.places.map(p => p.city))], [data.places]);
  const [city, setCity] = useState(() => (mapFocus && getPlace(mapFocus)?.city) || stayFor(date)?.city || cities[0]);
  const [card, setCard] = useState(() => (mapFocus ? getPlace(mapFocus) : null));
  const [adding, setAdding] = useState(null);
  const [open, setOpen] = useState(true);
  const pick = p => { setCard(p); if (p) setOpen(true); };

  const plannedIds = useMemo(() => new Set(data.events.map(e => e.place_id).filter(Boolean)), [data.events]);
  const stay = stayFor(date);

  const stops = useMemo(() => data.events
    .filter(e => e.date === date && e.place_id && getPlace(e.place_id))
    .sort((a, b) => a.start_min - b.start_min)
    .map((e, i) => ({ ev: e, p: getPlace(e.place_id), n: i + 1 })), [data.events, data.places, date]);

  let markers, route = null, fitKey;
  if (mode === 'day') {
    markers = stops.map(s => ({ id: s.ev.id, placeId: s.p.id, lat: s.p.lat, lng: s.p.lng, kind: 'stop', label: s.n }));
    if (stay?.lat) markers.push({ id: 'stay', lat: stay.lat, lng: stay.lng, kind: 'stay' });
    route = stops.filter(s => s.p.lat != null).map(s => [s.p.lat, s.p.lng]);
    fitKey = `day-${date}`;
  } else {
    markers = data.places.filter(p => p.city === city).map(p => ({ id: p.id, placeId: p.id, lat: p.lat, lng: p.lng, kind: 'place', level: p.importance, planned: plannedIds.has(p.id), label: '' }));
    const st = [...new Set(staysIn(days, stayFor, city))];
    st.forEach((s, i) => s.lat && markers.push({ id: `stay-${i}`, lat: s.lat, lng: s.lng, kind: 'stay' }));
    fitKey = `city-${city}`;
  }

  const focusId = card ? (mode === 'day' ? stops.find(s => s.p.id === card.id)?.ev.id : card.id) : null;

  return (
    <div className="mapscreen">
      <MapView markers={markers} route={route} fitKey={fitKey} focusId={focusId}
        onMarker={m => m.placeId && pick(getPlace(m.placeId))} className="map-main"
        padBottom={open ? Math.round(window.innerHeight * 0.42) + 16 : 110} />
      <div className="mapbar">
        <b>{mode === 'day' ? stay?.city || '' : city}</b>
        <span>{mode === 'day' ? `Day ${days.indexOf(date) + 1} 동선 · ${stops.length}곳` : `관광지 ${markers.filter(m => m.kind === 'place').length}곳`}</span>
        <div className="seg">
          <button className={mode === 'day' ? 'on' : ''} onClick={() => { setMode('day'); setCard(null); }}>날짜별</button>
          <button className={mode === 'city' ? 'on' : ''} onClick={() => { setMode('city'); setCity(stay?.city || city); setCard(null); }}>도시 전체</button>
        </div>
      </div>

      <div className={`bottom ${open ? '' : 'closed'}`}>
        <button className="grabbtn" onClick={() => setOpen(o => !o)} aria-label={open ? '목록 접기' : '목록 펴기'}>
          <div className="grab" />
          <small>{open ? '눌러서 접기 · 지도 크게 보기' : '눌러서 목록 펴기'}</small>
        </button>
        {card ? (
          <div className="mapcard">
            <div className="top">
              <h4>{card.name}</h4>
              {card.zone && <span className="zone">{card.zone}</span>}
              <Stars n={card.importance} />
            </div>
            {card.name_en && <div className="en">{card.name_en}</div>}
            {card.kind && <div className="kind">{card.kind}</div>}
            {card.description && <p>{card.description}</p>}
            <div className="meta">
              {plannedIds.has(card.id) ? <span className="done">일정에 있음</span> : <span>아직 일정에 없음</span>}
              {card.duration_min ? <span>{card.duration_min}분</span> : null}
              {card.reservation && <span className={card.reservation === '예약 필요' ? 'need' : ''}>{card.reservation}</span>}
            </div>
            <div className="btns">
              <button className="btn s" onClick={() => openPlace(card.id)}>상세</button>
              <button className="btn s" onClick={() => setAdding(card)}>일정에 넣기</button>
              {card.lat != null && <a className="btn p" href={mapsLink(card)} target="_blank" rel="noreferrer">길찾기</a>}
            </div>
            <button className="linkbtn" onClick={() => setCard(null)}>목록으로</button>
          </div>
        ) : mode === 'day' ? (
          <>
            <div className="days">
              {days.map((d, i) => (
                <button key={d} className={`day ${d === date ? 'on' : ''}`} onClick={() => setDate(d)}>Day {i + 1} · {fmtShortW(d).split(' ')[0]}</button>
              ))}
            </div>
            <div className="dayhead"><span className="pill">Day {days.indexOf(date) + 1}</span>{fmtShortW(date)}<span className="w">{stay?.lodging}</span></div>
            {stops.length === 0 && <p className="muted pad">이 날은 장소가 연결된 일정이 없어요. 일정 블록에서 장소를 고르면 지도에 핀이 생겨요.</p>}
            {stops.map(s => (
              <button key={s.ev.id} className="stop" onClick={() => pick(s.p)}>
                <span className="num">{s.n}</span>
                <span className="stopcard">
                  <small>{s.ev.booking_id && <em className="badge">예약</em>}{fromMin(s.ev.start_min)} – {fromMin(s.ev.end_min)}</small>
                  <span>{s.ev.title}</span>
                </span>
              </button>
            ))}
          </>
        ) : (
          <>
            <div className="days">
              {cities.map(c => <button key={c} className={`day ${c === city ? 'on' : ''}`} onClick={() => setCity(c)}>{c}</button>)}
            </div>
            <div className="legend">
              <span><i className="pin place lv3" />필수</span><span><i className="pin place lv2" />권장</span><span><i className="pin place lv1" />선택</span><span><i className="pin place lv2 planned" />일정에 있음</span>
            </div>
            {data.places.filter(p => p.city === city).sort((a, b) => b.importance - a.importance).map(p => (
              <button key={p.id} className="stop" onClick={() => pick(p)}>
                <span className={`num lvbg${p.importance}`}>{'★'.repeat(p.importance)}</span>
                <span className="stopcard"><small>{p.kind || p.zone}{plannedIds.has(p.id) ? ' · 일정에 있음' : ''}</small><span>{p.name}</span></span>
              </button>
            ))}
          </>
        )}
      </div>
      {adding && <AddToSchedule place={adding} onClose={() => setAdding(null)} />}
    </div>
  );
}

function staysIn(days, stayFor, city) {
  return days.map(stayFor).filter(s => s && s.city === city);
}
