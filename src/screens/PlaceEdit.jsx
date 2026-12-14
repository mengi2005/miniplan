import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { Sheet, Field, Stars } from '../components/ui';
import { Icon } from '../components/Icons';
import { RESERVATION } from '../lib/constants';
import { uid } from '../lib/time';

export default function PlaceEdit({ initial, onClose, onDeleted }) {
  const { data, upsert, remove, notify } = useStore();
  const isNew = !initial.id;
  const [p, setP] = useState(() => ({
    name: '', name_en: '', kind: '', city: '', zone: '', importance: 2, description: '', duration_min: 60, hours: '', price: '',
    reservation: '', link: '', lat: null, lng: null, memo: '', ...initial,
  }));
  const [finding, setFinding] = useState(false);
  const set = patch => setP(v => ({ ...v, ...patch }));
  const cities = useMemo(() => [...new Set(data.places.map(x => x.city))], [data.places]);
  const zones = useMemo(() => [...new Set(data.places.filter(x => x.city === p.city).map(x => x.zone).filter(Boolean))].sort(), [data.places, p.city]);

  async function findLocation() {
    if (!p.name) { notify('이름을 먼저 입력해 주세요'); return; }
    setFinding(true);
    try {
      const q = encodeURIComponent(p.name_en ? p.name_en : `${p.name} ${p.city}`);
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=ko&q=${q}`);
      const [hit] = await res.json();
      if (hit) { set({ lat: Number(hit.lat), lng: Number(hit.lon) }); notify('위치를 찾았어요'); }
      else notify('위치를 못 찾았어요. 영어 이름으로 다시 해 보세요');
    } catch { notify('인터넷 연결을 확인해 주세요'); }
    setFinding(false);
  }

  function save() {
    if (!p.name.trim() || !p.city.trim()) { notify('이름과 도시를 입력해 주세요'); return; }
    upsert('places', { ...p, id: p.id || uid(), name: p.name.trim(), city: p.city.trim(), duration_min: Number(p.duration_min) || 0 });
    onClose();
  }

  function del() {
    if (!confirm(`"${p.name}"을(를) 지울까요? 연결된 일정은 장소 연결만 풀려요.`)) return;
    data.events.filter(e => e.place_id === p.id).forEach(e => upsert('events', { ...e, place_id: null }));
    remove('places', p.id);
    onClose(); onDeleted?.();
  }

  return (
    <Sheet title={isNew ? '장소 추가' : '장소 수정'} onClose={onClose} onSave={save}
      footer={<div className="btns pad"><button className="btn p" onClick={save}><Icon.check />저장</button></div>}>
      <div className="box">
        <Field label="이름"><input value={p.name} onChange={e => set({ name: e.target.value })} placeholder="예: 루브르 박물관" /></Field>
        <Field label="영문 이름"><input value={p.name_en} onChange={e => set({ name_en: e.target.value })} placeholder="구글맵 이름 예: Louvre Museum" /></Field>
        <Field label="종류"><input value={p.kind} onChange={e => set({ kind: e.target.value })} placeholder="예: 바로크 양식 궁전 (18세기)" /></Field>
        <Field label="도시">
          <input list="city-list" value={p.city} onChange={e => set({ city: e.target.value })} />
          <datalist id="city-list">{cities.map(c => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label="구역">
          <input list="zone-list" value={p.zone} onChange={e => set({ zone: e.target.value })} placeholder="예: B 루브르·튀일리" />
          <datalist id="zone-list">{zones.map(z => <option key={z} value={z} />)}</datalist>
        </Field>
        <Field label="중요도"><Stars n={p.importance} onChange={i => set({ importance: i })} /><span className="muted">{['', '선택', '권장', '필수'][p.importance]}</span></Field>
      </div>
      <div className="box">
        <div className="row"><textarea rows={3} placeholder="설명" value={p.description} onChange={e => set({ description: e.target.value })} /></div>
      </div>
      <div className="box">
        <Field label="소요(분)"><input type="number" inputMode="numeric" value={p.duration_min} onChange={e => set({ duration_min: e.target.value })} /></Field>
        <Field label="운영"><input value={p.hours} onChange={e => set({ hours: e.target.value })} placeholder="09:00~18:00, 화 휴관" /></Field>
        <Field label="가격"><input value={p.price} onChange={e => set({ price: e.target.value })} placeholder="€32" /></Field>
        <Field label="예약">
          <select value={p.reservation} onChange={e => set({ reservation: e.target.value })}>
            <option value="">-</option>{RESERVATION.map(r => <option key={r}>{r}</option>)}
          </select>
        </Field>
        <Field label="링크"><input type="url" value={p.link} onChange={e => set({ link: e.target.value })} placeholder="https://" /></Field>
        <Field label="메모"><input value={p.memo} onChange={e => set({ memo: e.target.value })} /></Field>
      </div>
      <div className="box">
        <Field label="위치">
          <span className="muted">{p.lat != null ? `${Number(p.lat).toFixed(4)}, ${Number(p.lng).toFixed(4)}` : '없음'}</span>
          <button className="chip" onClick={findLocation} disabled={finding}>{finding ? '찾는 중…' : '이름으로 찾기'}</button>
        </Field>
        <Field label="위도"><input inputMode="decimal" value={p.lat ?? ''} onChange={e => set({ lat: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
        <Field label="경도"><input inputMode="decimal" value={p.lng ?? ''} onChange={e => set({ lng: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
      </div>
      {!isNew && <div className="btns"><button className="btn danger" onClick={del}><Icon.trash />장소 삭제</button></div>}
    </Sheet>
  );
}
