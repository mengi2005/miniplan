import { useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { Sheet, Field } from '../components/ui';
import { CAT_COLOR } from '../lib/constants';
import { fmtShortW, fromMin, toMin, uid, fmtDuration } from '../lib/time';

// 관광지 카드에서 "일정에 넣기"
export default function AddToSchedule({ place, onClose }) {
  const { data, days, stayFor, upsert, notify } = useStore();
  const { go, date: viewing } = useNav();
  // 보고 있던 날이 이 도시면 그날, 아니면 이 도시의 첫날
  const firstDay = stayFor(viewing)?.city === place.city ? viewing : days.find(d => stayFor(d)?.city === place.city) || viewing || days[0];
  const dayEvents = d => data.events.filter(e => e.date === d).sort((x, y) => x.start_min - y.start_min);
  // 그날 마지막 일정 바로 뒤 (5분 단위), 없으면 10:00
  const nextFree = d => { const last = dayEvents(d).filter(e => e.end_min < 22 * 60).at(-1); return last ? fromMin(Math.ceil(last.end_min / 5) * 5) : '10:00'; };
  const [date, setDateRaw] = useState(firstDay);
  const [start, setStart] = useState(() => nextFree(firstDay));
  const setDate = d => { setDateRaw(d); setStart(nextFree(d)); };
  const [dur, setDur] = useState(Number(place.duration_min) || 60);

  function add() {
    const s = toMin(start);
    upsert('events', {
      id: uid(), date, start_min: s, end_min: Math.min(s + Number(dur), 24 * 60),
      title: place.name, comment: '', category: '관광', color: CAT_COLOR['관광'], place_id: place.id, booking_id: null,
    });
    notify(`${fmtShortW(date)} ${start}에 넣었어요`);
    onClose();
    go('schedule', { date });
  }

  return (
    <Sheet title="일정에 넣기" onClose={onClose} onSave={add} saveLabel="넣기">
      <div className="box">
        <div className="row"><b>{place.name}</b><span className="muted right">{place.city}</span></div>
        <Field label="날짜">
          <select value={date} onChange={e => setDate(e.target.value)}>
            {days.map((d, i) => <option key={d} value={d}>Day {i + 1} · {fmtShortW(d)} · {stayFor(d)?.city || ''}</option>)}
          </select>
        </Field>
        <Field label="시작"><input type="time" step="300" value={start} onChange={e => setStart(e.target.value)} /></Field>
        <Field label="소요 시간">
          <select value={dur} onChange={e => setDur(e.target.value)}>
            {[...new Set([10, 15, 20, 30, 40, 45, 60, 75, 90, 120, 150, 180, 240, 300, Number(place.duration_min) || 60])].sort((x, y) => x - y).map(m => <option key={m} value={m}>{fmtDuration(m)}</option>)}
          </select>
        </Field>
        <div className="row muted">종료 {fromMin(Math.min(toMin(start) + Number(dur), 1439))}</div>
      </div>
      <div className="box">
        <div className="row"><b>그날 일정</b><span className="muted right">{stayFor(date)?.city || ''}</span></div>
        {dayEvents(date).length === 0 && <div className="row muted">아직 일정이 없어요</div>}
        {dayEvents(date).map(e => (
          <div key={e.id} className="row dayev"><span className="t">{fromMin(e.start_min)}–{fromMin(e.end_min)}</span><span>{e.title}</span></div>
        ))}
      </div>
      <div className="btns"><button className="btn p" onClick={add}>일정에 넣기</button></div>
    </Sheet>
  );
}
