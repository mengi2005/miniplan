import { useState } from 'react';
import { parseKey, setKey, checkAccess, clearKey } from '../lib/github';
import { setMe } from '../lib/store';

// 처음 열 때: 열쇠(링크) 확인 → 누구인지 고르기
export default function Welcome({ needKey, onDone }) {
  const [step, setStep] = useState(needKey ? 'key' : 'who');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function submitKey() {
    const k = parseKey(text);
    if (!k) { setMsg('링크나 열쇠를 찾지 못했어요. 카톡으로 받은 링크 전체를 붙여 넣어 주세요.'); return; }
    setBusy(true); setMsg('');
    setKey(k);
    try {
      if (!(await checkAccess())) { clearKey(); setMsg('이 열쇠로는 열 수 없어요. 새 링크를 받아 주세요.'); setBusy(false); return; }
    } catch { /* 오프라인이면 일단 저장하고 진행 */ }
    setBusy(false);
    setStep('who');
  }

  function pick(name) { setMe(name); onDone(); }

  return (
    <div className="login">
      <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" className="login-icon" />
      <h1>미니플랜</h1>
      {step === 'key' ? (
        <>
          <p>카톡으로 받은 미니플랜 링크를 길게 눌러 복사한 뒤 아래에 붙여 넣어 주세요. 한 번만 하면 돼요.</p>
          <textarea className="keybox" rows={3} placeholder="https://…/miniplan/#k=…" value={text} onChange={e => setText(e.target.value)} />
          <button className="btn p" disabled={busy || !text.trim()} onClick={submitKey}>{busy ? '확인 중…' : '시작하기'}</button>
        </>
      ) : (
        <>
          <p>누가 쓰는 폰인가요? 수정 기록에 이름이 남아요.</p>
          <div className="who">
            <button className="btn p" onClick={() => pick('수민')}>수민</button>
            <button className="btn p" onClick={() => pick('채민')}>채민</button>
          </div>
        </>
      )}
      {msg && <p className="err">{msg}</p>}
    </div>
  );
}
