import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { Sheet, Field, Edited } from '../components/ui';
import { Icon } from '../components/Icons';
import { SWATCHES, EVENT_CATS, CAT_COLOR } from '../lib/constants';
import { fmtShortW, fromMin, toMin, uid } from '../lib/time';

export default function EventSheet({ initial, onClose }) {
  const { data, days, upsert, remove, stayFor, place: getPlace, notify } = useStore();
  const { openPlace, openBooking } = useNav();
  const isNew = !initial.id;
  const [ev, setEv] = useState(() => ({
    title: '', comment: '', category: '관광', color: CAT_COLOR['관광'], place_id: null, booking_id: null,
    ...initial,
  }));
  const set = patch => setEv(v => ({ ...v, ...patch }));

  const city = stayFor(ev.date)?.city;
  const placeGroups = useMemo(() => {
    const byCity = {};
    for (const p of [...data.places].sort((a, b) => a.name.localeCompare(b.name, 'ko'))) (byCity[p.city] ||= []).push(p);
    const order = Object.keys(byCity).sort((a, b) => (a === city ? -1 : b === city ? 1 : 0));
    return order.map(c => [c, byCity[c]]);
  }, [data.places, city]);

  function save() {
    if (ev.end_min <= ev.start_min) { notify('종료 시간이 시작 시간보다 늦어야 해요'); return; }
    const title = ev.title.trim() || getPlace(ev.place_id)?.name || ev.category;
    const { fromDrag, ...row } = ev;
    upsert('events', { ...row, id: ev.id || uid(), title });
    onClose();
  }

  function del() {
    if (confirm('이 일정을 지울까요?')) { remove('events', ev.id); onClose(); }
  }

  const linkedPlace = getPlace(ev.place_id);
  return (
    <Sheet title={isNew ? '일정 추가하기' : '일정 수정'} onClose={onClose} onSave={save}
      footer={
        <div className="sw">
          <button className="ok" onClick={save} aria-label="저장"><Icon.check /></button>
          {SWATCHES.map((c, i) => (
            <button key={c} className={`dot ${ev.color === i ? 'pick' : ''}`} style={{ background: c }} onClick={() => set({ color: i })} aria-label={`색 ${i + 1}`} />
          ))}
        </div>
      }>
      <div className="box">
        <div className="row titlerow">
          <i className="colorsq" style={{ background: SWATCHES[ev.color] }} />
          <input className="title-input" placeholder={linkedPlace?.name || '일정 이름'} value={ev.title} onChange={e => set({ title: e.target.value })} />
        </div>
        <div className="row">
          <textarea placeholder="코멘트 입력하기" rows={2} value={ev.comment || ''} onChange={e => set({ comment: e.target.value })} />
        </div>
      </div>
      <div className="box">
        <div className="row wrap">
          {EVENT_CATS.map(c => (
            <button key={c} className={`chip ${ev.category === c ? 'on' : ''}`} onClick={() => set({ category: c, color: isNew || ev.color === CAT_COLOR[ev.category] ? CAT_COLOR[c] : ev.color })}>{c}</button>
          ))}
        </div>
      </div>
      <div className="box">
        <Field label="날짜">
          <select value={ev.date} onChange={e => set({ date: e.target.value })}>
            {days.map((d, i) => <option key={d} value={d}>Day {i + 1} · {fmtShortW(d)} · {stayFor(d)?.city || ''}</option>)}
          </select>
        </Field>
        <Field label="시작">
          <input type="time" step="300" value={fromMin(ev.start_min)} onChange={e => e.target.value && set({ start_min: toMin(e.target.value) })} />
        </Field>
        <Field label="종료">
          <input type="time" step="300" value={fromMin(Math.min(ev.end_min, 1439))} onChange={e => e.target.value && set({ end_min: toMin(e.target.value) })} />
        </Field>
        <Field label="장소">
          <select value={ev.place_id || ''} onChange={e => set({ place_id: e.target.value || null })}>
            <option value="">연결 안 함</option>
            {placeGroups.map(([c, list]) => (
              <optgroup key={c} label={c}>{list.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>
            ))}
          </select>
        </Field>
        <Field label="예약">
          <select value={ev.booking_id || ''} onChange={e => set({ booking_id: e.target.value || null })}>
            <option value="">연결 안 함</option>
            {[...data.bookings].sort((a, b) => (a.date || '9').localeCompare(b.date || '9')).map(b => (
              <option key={b.id} value={b.id}>{b.date ? fmtShortW(b.date) + ' · ' : ''}{b.title}</option>
            ))}
          </select>
        </Field>
      </div>
      {ev.fromDrag && <p className="note">드래그한 시간이 자동으로 입력됐어요</p>}
      {!isNew && (
        <div className="btns">
          {ev.place_id && <button className="btn s" onClick={() => { onClose(); openPlace(ev.place_id); }}>장소 보기</button>}
          {ev.booking_id && <button className="btn s" onClick={() => { onClose(); openBooking(ev.booking_id); }}>바우처 보기</button>}
          <button className="btn danger" onClick={del}><Icon.trash />삭제</button>
        </div>
      )}
      {!isNew && <Edited row={initial} />}
    </Sheet>
  );
}
