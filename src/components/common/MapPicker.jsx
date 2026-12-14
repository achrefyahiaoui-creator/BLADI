import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { X, Crosshair } from 'lucide-react';

// Fix Leaflet's default icon path (Vite breaks it otherwise).
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

const BEJAIA_CENTER = [36.7509, 5.0567];

export default function MapPicker({ open, initial, onClose, onConfirm }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [selected, setSelected] = useState(initial ?? null);
  const [locateError, setLocateError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (!containerRef.current) return;

    const map = L.map(containerRef.current).setView(
      initial ? [initial.latitude, initial.longitude] : BEJAIA_CENTER,
      initial ? 15 : 13
    );

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    if (initial) {
      markerRef.current = L.marker([initial.latitude, initial.longitude]).addTo(map);
    }

    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      setSelected({ latitude: lat, longitude: lng });
      if (markerRef.current) {
        markerRef.current.setLatLng(e.latlng);
      } else {
        markerRef.current = L.marker(e.latlng).addTo(map);
      }
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [open, initial]);

  function locateMe() {
    if (!mapRef.current) return;
    setLocateError('');
    mapRef.current.locate({ setView: true, maxZoom: 16 });
    mapRef.current.once('locationfound', (e) => {
      setSelected({ latitude: e.latlng.lat, longitude: e.latlng.lng });
      if (markerRef.current) markerRef.current.setLatLng(e.latlng);
      else markerRef.current = L.marker(e.latlng).addTo(mapRef.current);
    });
    mapRef.current.once('locationerror', (e) => {
      const msg = e && e.message ? e.message : '';
      if (/secure|https/i.test(msg) || /Only secure origins/i.test(msg)) {
        setLocateError('GPS is blocked on HTTP. Tap the map to place the pin, or open the app over HTTPS.');
      } else {
        setLocateError('Could not get your location. Tap the map to place the pin, or check that location services are on.');
      }
    });
  }

  if (!open) return null;

  return (
    <div className="map-picker-backdrop" role="dialog" aria-modal="true" aria-label="Choose location on map">
      <div className="map-picker">
        <div className="map-picker-head">
          <div>
            <h2>Choose location</h2>
            <p className="xs muted">Tap anywhere on the map to place the pin.</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close map">
            <X size={18} />
          </button>
        </div>

        <div ref={containerRef} className="map-picker-canvas" />

        <div className="map-picker-foot">
          <button type="button" className="btn btn-secondary" onClick={locateMe}>
            <Crosshair size={16} /> Locate me
          </button>
          <div className="map-picker-coords xs muted">
            {selected
              ? `${selected.latitude.toFixed(5)}, ${selected.longitude.toFixed(5)}`
              : 'No location selected'}
            {locateError && (
              <div style={{ color: 'var(--danger)', marginTop: 4 }}>{locateError}</div>
            )}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => selected && onConfirm(selected)}
            disabled={!selected}
          >
            Use this location
          </button>
        </div>
      </div>

      <style>{`
        .map-picker-backdrop {
          position: fixed; inset: 0;
          background: rgba(20,18,15,0.55);
          display: grid; place-items: center;
          padding: var(--s-4);
          z-index: 60;
        }
        .map-picker {
          background: var(--surface);
          border-radius: var(--r-lg);
          box-shadow: var(--shadow-dialog);
          width: 100%; max-width: 720px;
          display: flex; flex-direction: column;
          overflow: hidden;
        }
        .map-picker-head {
          display: flex; align-items: flex-start; justify-content: space-between;
          gap: var(--s-3);
          padding: var(--s-4) var(--s-5);
          border-bottom: 1px solid var(--border);
        }
        .map-picker-head h2 {
          font-family: var(--font-serif);
          font-size: var(--fs-lg);
        }
        .map-picker-canvas {
          width: 100%;
          height: 55vh;
          min-height: 300px;
        }
        .map-picker-foot {
          display: flex; align-items: center; gap: var(--s-3);
          padding: var(--s-3) var(--s-5);
          border-top: 1px solid var(--border);
          background: var(--surface-2);
          flex-wrap: wrap;
        }
        .map-picker-coords { flex: 1; text-align: center; }
        @media (max-width: 640px) {
          .map-picker-head { padding: var(--s-3) var(--s-4); }
          .map-picker-foot { padding: var(--s-3) var(--s-4); }
          .map-picker-canvas { height: 45vh; }
        }
      `}</style>
    </div>
  );
}