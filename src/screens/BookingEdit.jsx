import { useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { Sheet, Field } from '../components/ui';
import { Icon } from '../components/Icons';
import { BOOKING_CATS } from '../lib/constants';
import { uploadFile, deleteFile } from '../lib/files';
import { fmtShortW, uid } from '../lib/time';

export default function BookingEdit({ initial, onClose, onDeleted }) {
  const { data, days, upsert, remove, notify, me } = useStore();
  const { file: initFile, ...rest } = initial;
  const isNew = !initial.id;
  const [b, setB] = useState(() => ({ category: '기타', title: '', date: null, detail: '', ref_no: '', amount: '', memo: '', place_id: null, ...rest }));
  const [file, setFile] = useState(initFile || null);
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const set = patch => setB(v => ({ ...v, ...patch }));
  const places = useMemo(() => [...data.places].sort((x, y) => x.city.localeCompare(y.city, 'ko') || x.name.localeCompare(y.name, 'ko')), [data.places]);

  async function save() {
    if (!b.title.trim()) { notify('제목을 입력해 주세요'); return; }
    setBusy(true);
    try {
      let fileInfo = {};
      if (file) {
        fileInfo = await uploadFile(file, me);
        if (b.file_path) await deleteFile(b.file_path, me).catch(() => {});
      }
      upsert('bookings', { ...b, ...fileInfo, id: b.id || uid(), title: b.title.trim() });
      onClose();
    } catch (e) {
      notify(`파일을 올리지 못했어요: ${e.message || e}`);
    }
    setBusy(false);
  }

  async function del() {
    if (!confirm('이 예약과 파일을 지울까요?')) return;
    if (b.file_path) await deleteFile(b.file_path, me).catch(() => {});
    data.events.filter(e => e.booking_id === b.id).forEach(e => upsert('events', { ...e, booking_id: null }));
    remove('bookings', b.id);
    onClose(); onDeleted?.();
  }

  return (
    <Sheet title={isNew ? '예약 올리기' : '예약 수정'} onClose={onClose} onSave={save} saving={busy}
      footer={<div className="btns pad"><button className="btn p" disabled={busy} onClick={save}><Icon.check />{busy ? '올리는 중…' : '저장'}</button></div>}>
      <div className="box">
        <Field label="파일">
          <span className="fname">{file ? file.name : b.file_name || '없음'}</span>
          <button className="chip" onClick={() => input.current.click()}>{file || b.file_path ? '바꾸기' : '고르기'}</button>
        </Field>
        <input ref={input} type="file" accept="image/*,application/pdf" hidden onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) setFile(f); }} />
      </div>
      <div className="box">
        <div className="row wrap">
          {BOOKING_CATS.map(c => <button key={c} className={`chip ${b.category === c ? 'on' : ''}`} onClick={() => set({ category: c })}>{c}</button>)}
        </div>
      </div>
      <div className="box">
        <Field label="제목"><input value={b.title} onChange={e => set({ title: e.target.value })} placeholder="예: 파리 리옹역 → 바젤" /></Field>
        <Field label="날짜">
          <select value={b.date || ''} onChange={e => set({ date: e.target.value || null })}>
            <option value="">날짜 미정</option>
            {days.map((d, i) => <option key={d} value={d}>Day {i + 1} · {fmtShortW(d)}</option>)}
          </select>
        </Field>
        <Field label="내용"><input value={b.detail} onChange={e => set({ detail: e.target.value })} placeholder="12:22 출발 · 좌석 예약 완료" /></Field>
        <Field label="예약번호"><input value={b.ref_no} onChange={e => set({ ref_no: e.target.value })} /></Field>
        <Field label="금액"><input value={b.amount} onChange={e => set({ amount: e.target.value })} placeholder="94,538원" /></Field>
        <Field label="장소">
          <select value={b.place_id || ''} onChange={e => set({ place_id: e.target.value || null })}>
            <option value="">연결 안 함</option>
            {places.map(p => <option key={p.id} value={p.id}>{p.city} · {p.name}</option>)}
          </select>
        </Field>
        <Field label="메모"><input value={b.memo} onChange={e => set({ memo: e.target.value })} /></Field>
      </div>
      {!isNew && <div className="btns"><button className="btn danger" onClick={del}><Icon.trash />예약 삭제</button></div>}
    </Sheet>
  );
}
