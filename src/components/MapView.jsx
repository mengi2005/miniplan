import { useEffect, useRef } from 'react';
import L from 'leaflet';

// markers: [{ id, lat, lng, kind: 'stop'|'place'|'stay', label, level, planned }]
export default function MapView({ markers, route, onMarker, focusId, fitKey, padBottom = 40, className = '' }) {
  const box = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const refs = useRef({});

  useEffect(() => {
    map.current = L.map(box.current, { zoomControl: false, attributionControl: true }).setView([48.8566, 2.3522], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© OpenStreetMap',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    const ro = new ResizeObserver(() => map.current?.invalidateSize());
    ro.observe(box.current);
    return () => { ro.disconnect(); map.current.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current; if (!m) return;
    layer.current.clearLayers();
    refs.current = {};
    const pts = markers.filter(p => p.lat != null && p.lng != null);
    if (route?.length > 1) {
      L.polyline(route, { color: '#2F6BFF', weight: 3, dashArray: '7 7', opacity: 0.9 }).addTo(layer.current);
    }
    for (const p of pts) {
      const html = p.kind === 'stay'
        ? '<div class="pin stay"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 12v7h5v-5h4v5h5v-7l-7-6z" fill="#fff"/></svg></div>'
        : `<div class="pin ${p.kind} lv${p.level || 2} ${p.planned ? 'planned' : ''}">${p.label ?? ''}</div>`;
      const size = p.kind === 'place' ? 22 : 30;
      const mk = L.marker([p.lat, p.lng], {
        icon: L.divIcon({ html, className: 'pin-wrap', iconSize: [size, size], iconAnchor: [size / 2, size / 2] }),
        zIndexOffset: p.kind === 'stop' ? 1000 : p.kind === 'stay' ? 500 : 0,
      }).addTo(layer.current);
      if (onMarker) mk.on('click', () => onMarker(p));
      refs.current[p.id] = mk;
    }
    if (pts.length === 1) m.setView([pts[0].lat, pts[0].lng], 15);
    else if (pts.length) m.fitBounds(L.latLngBounds(pts.map(p => [p.lat, p.lng])), { paddingTopLeft: [30, 80], paddingBottomRight: [30, padBottom], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, padBottom, markers.length, JSON.stringify(markers.map(m => [m.id, m.label, m.planned]))]);

  useEffect(() => {
    const mk = refs.current[focusId];
    if (mk && map.current) map.current.flyTo(mk.getLatLng(), Math.max(map.current.getZoom(), 15), { duration: 0.5 });
  }, [focusId]);

  return <div ref={box} className={`mapview ${className}`} />;
}
