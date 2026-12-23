import { createContext, useContext, useEffect, useState } from 'react';
import { initKeyFromUrl, getKey } from './lib/github';
import { StoreProvider, useStore, getMe } from './lib/store';
import { Icon } from './components/Icons';
import { Toast } from './components/ui';
import Welcome from './screens/Welcome';
import { useLiveRates } from './lib/rates';
import Schedule from './screens/Schedule';
import MapScreen from './screens/MapScreen';
import Places from './screens/Places';
import PlaceDetail from './screens/PlaceDetail';
import Bookings from './screens/Bookings';
import BookingDetail from './screens/BookingDetail';
import Budget from './screens/Budget';

const TABS = [
  ['schedule', '일정', Icon.schedule],
  ['map', '지도', Icon.map],
  ['places', '장소', Icon.place],
  ['bookings', '예약', Icon.ticket],
  ['budget', '예산', Icon.wallet],
];

const NavCtx = createContext(null);
export const useNav = () => useContext(NavCtx);

function Shell() {
  const { days, online, pending, remote } = useStore();
  useLiveRates(); // 앱을 켜 둔 동안 10분마다 최신 환율을 받아 둠
  const [tab, setTab] = useState(() => new URLSearchParams(location.search).get('tab') || sessionStorage.getItem('tab') || 'schedule');
  const [overlays, setOverlays] = useState([]);
  const [date, setDate] = useState(() => {
    const saved = sessionStorage.getItem('date');
    const today = new Date().toISOString().slice(0, 10);
    return saved || (days.includes(today) ? today : days[0]);
  });
  const [mapFocus, setMapFocus] = useState(null);

  useEffect(() => { sessionStorage.setItem('tab', tab); }, [tab]);
  useEffect(() => { if (date) sessionStorage.setItem('date', date); }, [date]);
  useEffect(() => { if (!days.includes(date) && days.length) setDate(days[0]); }, [days, date]);

  const nav = {
    tab, date, setDate, mapFocus,
    go: (t, opts = {}) => {
      if (opts.date) setDate(opts.date);
      setMapFocus(opts.focus || null);
      setOverlays([]);
      setTab(t);
    },
    openPlace: id => setOverlays(o => [...o, { type: 'place', id }]),
    openBooking: id => setOverlays(o => [...o, { type: 'booking', id }]),
    back: () => setOverlays(o => o.slice(0, -1)),
  };

  const top = overlays.at(-1);
  return (
    <NavCtx.Provider value={nav}>
      <div className="app">
        {!online && <div className="offline">오프라인 · 저장된 내용으로 보는 중{pending ? ` · 보낼 수정 ${pending}건` : ''}</div>}
        {!remote && <div className="offline local">로컬 모드 · 이 기기에만 저장돼요</div>}
        <main className="content">
          {tab === 'schedule' && <Schedule />}
          {tab === 'map' && <MapScreen />}
          {tab === 'places' && <Places />}
          {tab === 'bookings' && <Bookings />}
          {tab === 'budget' && <Budget />}
        </main>
        {top?.type === 'place' && <PlaceDetail id={top.id} />}
        {top?.type === 'booking' && <BookingDetail id={top.id} />}
        <nav className="tabbar">
          {TABS.map(([k, label, I]) => (
            <button key={k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => nav.go(k)}>
              <I />{label}
            </button>
          ))}
        </nav>
        <Toast />
      </div>
    </NavCtx.Provider>
  );
}

export default function App() {
  const [ready, setReady] = useState(() => {
    initKeyFromUrl();
    return import.meta.env.DEV || (Boolean(getMe()) && Boolean(getKey()));
  });
  if (!ready) return <Welcome needKey={!getKey() && !import.meta.env.DEV} onDone={() => setReady(true)} />;
  return <StoreProvider><Shell /></StoreProvider>;
}
