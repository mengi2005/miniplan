import { createPortal } from 'react-dom';
import { Icon } from './Icons';
import { useStore } from '../lib/store';

// 시트와 상세 화면은 body에 바로 붙여서 지도·탭바 뒤로 숨지 않게 합니다.
export function Sheet({ title, onClose, children, footer, onSave, saveLabel = '저장', saving }) {
  return createPortal(
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="grab" />
        <div className="sheethead">
          <button className="x" onClick={onClose} aria-label="닫기"><Icon.close /></button>
          <h3>{title}</h3>
          {onSave && <button className="headsave" disabled={saving} onClick={onSave}>{saving ? '저장 중…' : saveLabel}</button>}
        </div>
        <div className="sheet-body">{children}</div>
        {footer}
      </div>
    </div>,
    document.body,
  );
}

export function Page({ onBack, children, className = '' }) {
  return createPortal(
    <div className={`page ${className}`}>
      {onBack && <button className="back" onClick={onBack} aria-label="뒤로"><Icon.left /></button>}
      {children}
    </div>,
    document.body,
  );
}

export function Chips({ items, value, onChange, dark }) {
  return (
    <div className="chips">
      {items.map(it => {
        const [k, label] = Array.isArray(it) ? it : [it, it];
        return <button key={k} className={`c ${value === k ? (dark ? 'on dark' : 'on') : ''}`} onClick={() => onChange(k)}>{label}</button>;
      })}
    </div>
  );
}

export function Stars({ n = 0, onChange }) {
  return (
    <span className="stars">
      {[1, 2, 3].map(i => (
        <span key={i} className={i <= n ? '' : 'off'} onClick={onChange ? () => onChange(i) : undefined}>★</span>
      ))}
    </span>
  );
}

export function Fab({ icon = <Icon.plus />, label, onClick }) {
  return <button className="fab" onClick={onClick}>{icon}{label}</button>;
}

export function Field({ label, children }) {
  return <label className="field"><span className="k">{label}</span>{children}</label>;
}

export function Edited({ row }) {
  const { nameOf } = useStore();
  if (!row?.updated_at) return null;
  const d = new Date(row.updated_at);
  return <div className="edited">{nameOf(row.updated_by)} · {d.getMonth() + 1}/{d.getDate()} {String(d.getHours()).padStart(2, '0')}:{String(d.getMinutes()).padStart(2, '0')} 수정</div>;
}

export function Toast() {
  const { toast } = useStore();
  return toast ? <div className="toast">{toast}</div> : null;
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}
