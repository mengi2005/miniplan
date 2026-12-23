import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import { useNav } from '../App';
import { Page, Edited } from '../components/ui';
import { Icon } from '../components/Icons';
import { getFileBlob } from '../lib/files';
import { fmtShortW, fromMin } from '../lib/time';
import BookingEdit from './BookingEdit';

export default function BookingDetail({ id }) {
  const { data, booking, place } = useStore();
  const { back, go, openPlace } = useNav();
  const b = booking(id);
  const [url, setUrl] = useState(null);
  const [state, setState] = useState('loading');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let alive = true, made = null;
    setUrl(null);
    if (!b?.file_path) { setState('none'); return; }
    setState('loading');
    getFileBlob(b.file_path, b.mime)
      .then(blob => { if (!alive) return; if (!blob) { setState('missing'); return; } made = URL.createObjectURL(blob); setUrl(made); setState('ok'); })
      .catch(() => alive && setState('error'));
    return () => { alive = false; if (made) URL.revokeObjectURL(made); };
  }, [b?.file_path]);

  if (!b) return <Page onBack={back}><p className="pad">지워진 예약이에요.</p></Page>;
  const isPdf = (b.mime || '').includes('pdf') || /\.pdf$/i.test(b.file_name || '');
  const evs = data.events.filter(e => e.booking_id === id);
  const p = place(b.place_id);

  return (
    <Page onBack={back} className="detail booking">
      <div className="viewer">
        {state === 'loading' && <p className="muted">파일 여는 중…</p>}
        {state === 'none' && <p className="muted">아직 파일이 없어요. 아래 "수정"에서 올려 주세요.</p>}
        {(state === 'error' || state === 'missing') && <p className="muted">파일을 받지 못했어요. 인터넷에 연결되면 다시 열어 주세요.</p>}
        {state === 'ok' && (isPdf ? <iframe title={b.title} src={url} /> : <img src={url} alt={b.title} />)}
      </div>
      <div className="dbody static">
        <span className="zone">{b.category}{b.date ? ` · ${fmtShortW(b.date)}` : ''}</span>
        <h2>{b.title}</h2>
        <div className="info2">
          {[['내용', b.detail], ['예약번호', b.ref_no], ['금액', typeof b.amount === 'number' ? `${b.currency && b.currency !== 'KRW' ? `${b.currency} ` : ''}${b.amount.toLocaleString('ko-KR')}${!b.currency || b.currency === 'KRW' ? '원' : ''}${b.payer ? ` · ${b.payer} 결제` : ''}${b.expense_id ? ' · 지출에 기록됨' : ''}` : b.amount], ['메모', b.memo], ['파일', b.file_name]].filter(r => r[1]).map(([k, v]) => (
            <div key={k} className="irow"><span className="k">{k}</span><span className="v">{v}</span></div>
          ))}
          {evs.map(e => (
            <div key={e.id} className="irow"><span className="k">일정</span>
              <button className="linkbtn" onClick={() => go('schedule', { date: e.date })}>{fmtShortW(e.date)} {fromMin(e.start_min)} {e.title}</button>
            </div>
          ))}
          {p && <div className="irow"><span className="k">장소</span><button className="linkbtn" onClick={() => openPlace(p.id)}>{p.name}</button></div>}
        </div>
        <div className="btns">
          {url && <a className="btn p" href={url} target="_blank" rel="noreferrer">크게 보기</a>}
          {b.drive_url && <a className="btn s" href={b.drive_url} target="_blank" rel="noreferrer">Drive 원본</a>}
          <button className="btn s" onClick={() => setEditing(true)}><Icon.edit />수정</button>
        </div>
        <Edited row={b} />
      </div>
      {editing && <BookingEdit initial={b} onClose={() => setEditing(false)} onDeleted={back} />}
    </Page>
  );
}
