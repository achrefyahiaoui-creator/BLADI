import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function MiniMap({ lat, lng, height = 140, zoom = 14 }) {
  const ref = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!ref.current || lat == null || lng == null) return;

    if (mapRef.current) {
      mapRef.current.setView([lat, lng], zoom);
      return;
    }

    const map = L.map(ref.current, {
      center: [lat, lng],
      zoom,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      touchZoom: false,
      keyboard: false,
      tap: false,
      boxZoom: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
    L.marker([lat, lng]).addTo(map);
    mapRef.current = map;

    // Force Leaflet to recalculate its size after the container is laid out
    setTimeout(() => {
      if (mapRef.current) mapRef.current.invalidateSize();
    }, 100);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [lat, lng, zoom]);

  return (
    <div
      ref={ref}
      style={{
        width: '100%',
        height: `${height}px`,
        borderRadius: 'var(--r-md)',
        overflow: 'hidden',
        position: 'relative',
        zIndex: 0,
        pointerEvents: 'none'
      }}
    />
  );
}