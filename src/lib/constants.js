// 일정 블록 색 10단계 (연한 하늘색 → 깊은 남색)
export const SWATCHES = ['#E3F4FF', '#C4E7FF', '#9ED6FA', '#6EC1F2', '#3FA9E6', '#1E8FD6', '#2F6BFF', '#2350C8', '#1D3C94', '#16325C'];

export const EVENT_CATS = ['관광', '이동', '식사', '숙소', '휴식', '기타'];
export const CAT_COLOR = { 관광: 6, 이동: 4, 식사: 2, 숙소: 8, 휴식: 1, 기타: 3 };

export const BOOKING_CATS = ['항공', '열차', '숙소', '입장권', '기타'];
export const BOOKING_COLOR = { 항공: '#2F6BFF', 열차: '#1FA7C4', 숙소: '#1D3C94', 입장권: '#3FA9E6', 기타: '#7B8DA8' };

export const RESERVATION = ['예약 필요', '예약 완료', '현장 구매', '무료', '선택'];

export const EXPENSE_CATS = ['숙소', '식비', '교통', '관광·입장', '항공·패스·보험', '기타'];
export const CURRENCIES = ['KRW', 'EUR', 'CHF', 'HUF', 'CZK', 'USD'];

export function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

const CITY_EN = { 파리: 'Paris', 루체른: 'Lucerne', 인터라켄: 'Interlaken', 밀라노: 'Milan', 베네치아: 'Venice', 잘츠부르크: 'Salzburg', 빈: 'Vienna', 부다페스트: 'Budapest', 프라하: 'Prague' };
const placeQuery = p => (p.name_en ? `${p.name_en}, ${CITY_EN[p.city] || p.city}` : `${p.lat},${p.lng}`);
// 구글맵 길찾기 (영문 이름이 있으면 이름으로, 없으면 좌표로)
export const mapsLink = p => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(placeQuery(p))}`;
// 구글맵에서 장소 보기 (사진·리뷰·영업시간)
export const mapsSearch = p => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeQuery(p))}`;
