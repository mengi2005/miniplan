import { useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { Sheet, Field } from '../components/ui';
import { CAT_COLOR } from '../lib/constants';
import { fmtShortW, fromMin, toMin, uid, fmtDuration } from '../lib/time';

// 관광지 카드에서 "일정에 넣기"
export default function AddToSchedule({ place, onClose }) {
  const { days, stayFor, upsert, notify } = useStore();
  const { go } = useNav();
  const firstDay = days.find(d => stayFor(d)?.city === place.city) || days[0];
  const [date, setDate] = useState(firstDay);
  const [start, setStart] = useState('10:00');
  const [dur, setDur] = useState(place.duration_min || 60);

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
    <Sheet title="일정에 넣기" onClose={onClose}>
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
            {[10, 15, 20, 30, 45, 60, 90, 120, 150, 180, 240, 300].map(m => <option key={m} value={m}>{fmtDuration(m)}</option>)}
          </select>
        </Field>
        <div className="row muted">종료 {fromMin(Math.min(toMin(start) + Number(dur), 1439))}</div>
      </div>
      <div className="btns"><button className="btn p" onClick={add}>일정에 넣기</button></div>
    </Sheet>
  );
}
