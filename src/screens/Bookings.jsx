import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { Chips, Fab, Empty } from '../components/ui';
import { Icon } from '../components/Icons';
import { BOOKING_CATS, BOOKING_COLOR } from '../lib/constants';
import { isCached } from '../lib/files';
import { fmtShortW } from '../lib/time';
import BookingEdit from './BookingEdit';

export default function Bookings() {
  const { data } = useStore();
  const { openBooking } = useNav();
  const [cat, setCat] = useState('전체');
  const [editing, setEditing] = useState(null);
  const [cached, setCached] = useState({});
  const fileInput = useRef(null);

  useEffect(() => {
    let alive = true;
    Promise.all(data.bookings.map(async b => [b.id, await isCached(b.file_path)]))
      .then(pairs => alive && setCached(Object.fromEntries(pairs)));
    return () => { alive = false; };
  }, [data.bookings]);

  const counts = useMemo(() => Object.fromEntries(BOOKING_CATS.map(c => [c, data.bookings.filter(b => b.category === c).length])), [data.bookings]);
  const list = data.bookings.filter(b => cat === '전체' || b.category === cat)
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.title.localeCompare(b.title, 'ko'));
  const groups = [];
  for (const b of list) {
    const key = b.date || '';
    if (!groups.length || groups.at(-1)[0] !== key) groups.push([key, []]);
    groups.at(-1)[1].push(b);
  }
  const withFile = data.bookings.filter(b => b.file_path).length;

  return (
    <div className="bookings">
      <header className="head">
        <div>
          <h2>예약</h2>
          <div className="sub">파일 {withFile}개 · 휴대폰에 저장 {Object.values(cached).filter(Boolean).length}개</div>
        </div>
      </header>
      <Chips items={[['전체', `전체 ${data.bookings.length}`], ...BOOKING_CATS.map(c => [c, `${c} ${counts[c]}`])]} value={cat} onChange={setCat} dark />
      <div className="list">
        {list.length === 0 && <Empty>예약 내역이 없어요</Empty>}
        {groups.map(([d, items]) => (
          <div key={d || 'none'} className="rgroup-wrap">
            <div className="rgroup">{d ? fmtShortW(d) : '날짜 미정'}</div>
            {items.map(b => (
              <button key={b.id} className="rcard" onClick={() => openBooking(b.id)}>
                <span className="thumb"><em style={{ background: BOOKING_COLOR[b.category] || '#7B8DA8' }}>{b.category}</em></span>
                <span className="info">
                  <span className="t">{b.title}</span>
                  {b.detail && <span className="d">{b.detail}</span>}
                  <span className="f">
                    {!b.file_path
                      ? <span className="warn">{b.memo?.startsWith('Drive 파일') ? 'Drive에 있음 · 앱에 올려 주세요' : '파일 없음 · 올려 주세요'}</span>
                      : <>{cached[b.id] ? <span className="off">오프라인</span> : <span className="muted">받는 중</span>}<span className="fname">{b.file_name}</span></>}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <input ref={fileInput} type="file" accept="image/*,application/pdf" hidden
        onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) setEditing({ file: f, title: f.name.replace(/\.[^.]+$/, '') }); }} />
      <Fab icon={<Icon.upload />} label="사진 · PDF 올리기" onClick={() => fileInput.current.click()} />
      {editing && <BookingEdit initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
