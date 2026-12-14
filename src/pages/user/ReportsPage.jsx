import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flag, MapPin, Calendar, Camera, Plus, Trash2, Loader2,
  User as UserIcon, ImageIcon, Lock, CheckCircle2
} from 'lucide-react';
import Dialog from '../../components/common/Dialog.jsx';
import MapPicker from '../../components/common/MapPicker.jsx';
import CommuneInput from '../../components/common/CommuneInput.jsx';
import { supabase } from '../../services/supabase.js';
import { generateUUID } from '../../utils/uuid.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { useDraft } from '../../hooks/useDraft.js';
import {
  MIN_REPORT_PHOTOS, MAX_REPORT_PHOTOS,
  REPORT_PHOTO_MAX_BYTES, REPORT_PHOTO_MIME,
  BUCKET_REPORT_PHOTOS
} from '../../config.js';

const DATE_FMT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/* ============================================================
   IndexedDB helpers — persist selected photos across page reloads
   ============================================================ */
function openPhotoDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('bladi-report-photos', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('photos')) {
        req.result.createObjectStore('photos', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function savePhotosToDB(photos) {
  try {
    const db = await openPhotoDB();
    const tx = db.transaction('photos', 'readwrite');
    const store = tx.objectStore('photos');
    store.clear();
    for (let i = 0; i < photos.length; i++) {
      const p = photos[i];
      store.put({
        id: i,
        blob: p.file,
        name: p.file.name,
        type: p.file.type
      });
    }
    return new Promise((resolve) => { tx.oncomplete = resolve; });
  } catch (e) {
    console.warn('[BLADI] savePhotosToDB failed', e);
  }
}

async function loadPhotosFromDB() {
  try {
    const db = await openPhotoDB();
    const tx = db.transaction('photos', 'readonly');
    const store = tx.objectStore('photos');
    const req = store.getAll();
    return new Promise((resolve) => {
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch (e) {
    console.warn('[BLADI] loadPhotosFromDB failed', e);
    return [];
  }
}

async function clearPhotosDB() {
  try {
    const db = await openPhotoDB();
    const tx = db.transaction('photos', 'readwrite');
    tx.objectStore('photos').clear();
    return new Promise((resolve) => { tx.oncomplete = resolve; });
  } catch (e) {
    console.warn('[BLADI] clearPhotosDB failed', e);
  }
}

export default function ReportsPage() {
  const { session, user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(false);

  const openReport = useMemo(() => reports.find((r) => r.id === openId) ?? null, [reports, openId]);

  const loadReports = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    const { data, error: err } = await supabase.rpc('get_my_reports');
    if (err) { setError('Could not load your reports. Please try again.'); setLoading(false); return; }
    setReports(data ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => { loadReports(); }, [loadReports]);

  if (!authLoading && !session) {
    return <ReportsGate onSignIn={() => navigate('/auth')} onGuest={() => navigate('/app/news')} />;
  }

  const profileIncomplete = !profile?.profile_completed;

  return (
    <div className="page">
      <header className="feed-header">
        <div>
          <h1>My reports</h1>
          <p className="muted small">Reports you have submitted</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setCreating(true)}
          disabled={authLoading}
        >
          <Plus size={16} /> <span>New report</span>
        </button>
      </header>

      {profileIncomplete && !authLoading && (
        <div className="alert alert-info" role="status">
          Complete your profile (name, surname, date of birth, identity document) before submitting a report.{' '}
          <a href="/app/profile">Go to profile →</a>
        </div>
      )}

      {loading && <div className="post-list" aria-hidden="true">{[0, 1, 2].map(i => <div key={i} className="skeleton" style={{ height: 96 }} />)}</div>}
      {!loading && error && <div className="alert alert-error" role="alert">{error}</div>}

      {!loading && !error && reports.length === 0 && (
        <div className="empty-state">
          <Flag size={28} aria-hidden="true" />
          <h3>No reports yet</h3>
          <p className="small">Spot a damaged road, waste buildup, or a municipal issue? Create your first report.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setCreating(true)}
            style={{ marginTop: 'var(--s-4)' }}
            disabled={profileIncomplete}
          >
            <Plus size={16} /> Create a report
          </button>
        </div>
      )}

      {!loading && !error && reports.length > 0 && (
        <ul className="post-list">
          {reports.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className="post-card"
                onClick={() => setOpenId(r.id)}
              >
                <div className="post-body">
                  <div className="post-meta">
                    <span className="meta">{formatDate(r.submitted_at)}</span>
                    {r.status && <span className="meta">· {r.status}</span>}
                  </div>
                  <p className="post-desc">{trim(r.description, 220)}</p>
                  <div className="post-foot">
                    <span className="post-foot-item">
                      <MapPin size={12} aria-hidden="true" /> {r.latitude.toFixed(4)}, {r.longitude.toFixed(4)}
                    </span>
                    <span className="post-foot-item">
                      <UserIcon size={12} aria-hidden="true" /> You
                    </span>
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!openReport} onClose={() => setOpenId(null)} title="Report details">
        {openReport && <ReportDetail report={openReport} onDeleted={async () => { setOpenId(null); await loadReports(); }} />}
      </Dialog>

      <CreateReportDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={async () => { setCreating(false); await loadReports(); }}
        user={user}
        profile={profile}
      />

      <style>{`
        .feed-header { margin-bottom: 20px; }
        .feed-header h1 {
          font-family: var(--font-sans);
          font-size: 1.75rem;
          font-weight: 800;
          letter-spacing: -0.02em;
          color: var(--text);
        }
        .post-list {
          list-style: none; margin: 0; padding: 0;
          display: flex; flex-direction: column; gap: 12px;
        }
        .post-card {
          display: block; width: 100%; text-align: left;
          background: var(--surface);
          border: none;
          border-radius: 16px;
          padding: 18px 20px;
          cursor: pointer;
          font-family: inherit; color: inherit;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.03);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .post-card:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.06), 0 12px 32px rgba(0,0,0,0.05);
        }
        .post-meta {
          display: flex; flex-wrap: wrap; gap: 10px;
          margin-bottom: 8px;
        }
        .post-desc {
          font-size: var(--fs-sm);
          color: var(--text);
          line-height: 1.55;
          margin: 0 0 10px;
        }
        .post-foot {
          display: flex; flex-wrap: wrap; gap: 14px;
          font-size: var(--fs-xs);
          color: var(--text-muted);
          font-weight: 500;
        }
        .post-foot-item { display: inline-flex; align-items: center; gap: 4px; }

        .skeleton {
          height: 96px; border-radius: 16px;
          background: linear-gradient(90deg, var(--surface-2) 25%, var(--border) 37%, var(--surface-2) 63%);
          background-size: 400% 100%;
          animation: skeleton 1.2s ease-in-out infinite;
        }
        @keyframes skeleton { 0%{background-position:100% 50%;} 100%{background-position:0 50%;} }

        .photo-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
          gap: 8px;
        }
        .photo-tile {
          position: relative;
          aspect-ratio: 1 / 1;
          border-radius: 12px;
          overflow: hidden;
          background: var(--surface-2);
        }
        .photo-tile img { width: 100%; height: 100%; object-fit: cover; }
        .photo-tile button {
          position: absolute; top: 6px; right: 6px;
          background: rgba(255,255,255,0.95);
          border-radius: 50%;
          width: 28px; height: 28px;
          display: grid; place-items: center;
          border: none; cursor: pointer;
          color: var(--danger);
          box-shadow: 0 2px 6px rgba(0,0,0,0.15);
        }
        .add-photo-row {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .add-photo {
          flex: 1;
          min-width: 120px;
          aspect-ratio: 1 / 1;
          max-width: 140px;
          border: 2px dashed var(--border);
          border-radius: 12px;
          background: var(--surface);
          color: var(--text-muted);
          display: grid; place-items: center; cursor: pointer;
          font-size: var(--fs-xs); gap: 6px;
          transition: border-color 0.15s ease, color 0.15s ease;
        }
        .add-photo:hover { border-color: var(--accent); color: var(--accent); }

        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .fact-box {
          display: flex; flex-direction: column; gap: 8px;
          padding: 14px;
          background: var(--surface-2);
          border-radius: 12px;
        }
        .fact {
          display: flex; align-items: center; gap: 8px;
          font-size: var(--fs-sm);
          color: var(--text-muted);
          font-weight: 500;
        }

        .gate-wrap {
          position: relative;
          display: flex; align-items: center; justify-content: center;
          min-height: calc(100vh - 140px);
          padding: 32px 16px;
          margin-bottom: -120px;
        }
        .gate-card {
          background: var(--surface);
          border: none;
          border-radius: 20px;
          padding: 40px 32px;
          max-width: 500px; width: 100%;
          box-shadow: 0 20px 60px rgba(0,0,0,0.1), 0 4px 16px rgba(0,0,0,0.06);
        }
        .gate-lock {
          width: 56px; height: 56px;
          border-radius: 50%;
          background: var(--accent);
          color: #fff;
          display: grid; place-items: center;
          margin: 0 auto 20px;
        }
        .gate-title {
          font-family: var(--font-sans);
          font-size: 1.5rem;
          font-weight: 800;
          text-align: center;
          line-height: 1.25;
          letter-spacing: -0.01em;
          margin: 0 0 12px;
          color: var(--text);
        }
        .gate-lede {
          font-size: var(--fs-sm);
          color: var(--text-muted);
          line-height: 1.6;
          text-align: center;
          margin: 0 0 24px;
        }
        .gate-benefits {
          list-style: none;
          margin: 0 0 24px;
          padding: 16px 0;
          border-top: 1px solid var(--border);
          border-bottom: 1px solid var(--border);
          display: flex; flex-direction: column; gap: 12px;
        }
        .gate-benefits li {
          display: flex; align-items: flex-start; gap: 10px;
          font-size: var(--fs-sm);
          color: var(--text);
          line-height: 1.5;
        }
        .gate-benefits svg { color: var(--accent); flex-shrink: 0; margin-top: 2px; }
        .gate-actions { display: flex; flex-direction: column; gap: 10px; }
        .gate-cta {
          width: 100%;
          min-height: 48px;
          font-size: var(--fs-md);
        }
        .gate-secondary {
          background: transparent; border: none;
          color: var(--text-muted);
          font-size: var(--fs-sm);
          cursor: pointer;
          padding: 8px;
          text-decoration: underline;
          text-underline-offset: 3px;
          align-self: center;
        }
        .gate-secondary:hover { color: var(--text); }
      `}</style>
    </div>
  );
}

function ReportDetail({ report, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [lightbox, setLightbox] = useState(null);
  const [confirm, setConfirm] = useState(false);

  async function handleDelete() {
    setDeleteError('');
    setDeleting(true);
    try {
      const paths = (report.photos ?? []).map((p) => p.storage_path).filter(Boolean);
      if (paths.length > 0) {
        const { error: rmErr } = await supabase.storage.from(BUCKET_REPORT_PHOTOS).remove(paths);
        if (rmErr) console.warn('[BLADI] photo cleanup failed', rmErr);
      }
      const { error: delErr } = await supabase.from('reports').delete().eq('id', report.id);
      if (delErr) throw delErr;
      onDeleted && onDeleted();
    } catch (e) {
      console.error('[BLADI] delete report failed', e);
      setDeleteError(e.message ?? 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="stack">
      <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{report.description}</p>
      <div className="fact-box">
        <div className="fact"><MapPin size={16} aria-hidden="true" /><span>{report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}</span></div>
        {report.commune && <div className="fact"><span>Commune: {report.commune}</span></div>}
        <div className="fact"><Calendar size={16} aria-hidden="true" /><span>Submitted {formatDate(report.submitted_at)}</span></div>
        {report.status && <span className="badge">{report.status}</span>}
      </div>
      {Array.isArray(report.photos) && report.photos.length > 0 && (
        <div className="photo-grid">
          {report.photos.map((p) => (
            <div key={p.id} className="photo-tile">
              <ReportPhoto path={p.storage_path} alt="Report photo" />
            </div>
          ))}
        </div>
      )}

      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(null)} role="dialog" aria-label="Photo">
          <ReportPhoto path={lightbox} alt="Report photo" large />
          <button type="button" className="lightbox-close" onClick={() => setLightbox(null)} aria-label="Close">✕</button>
        </div>
      )}

      <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: 'var(--s-4) 0' }} />

      {!confirm ? (
        <button type="button" className="btn btn-secondary" onClick={() => setConfirm(true)}>
          <Trash2 size={16} /> Delete this report
        </button>
      ) : (
        <div className="stack" style={{ gap: 'var(--s-2)' }}>
          <p className="small">Delete this report permanently? This cannot be undone.</p>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirm(false)} disabled={deleting}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />}
              {deleting ? 'Deleting…' : 'Delete permanently'}
            </button>
          </div>
        </div>
      )}
      {deleteError && <div className="alert alert-error" role="alert">{deleteError}</div>}
    </div>
  );
}

function ReportPhoto({ path, alt }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.storage.from(BUCKET_REPORT_PHOTOS).createSignedUrl(path, 300);
      if (cancelled) return;
      if (error) { setFailed(true); return; }
      setUrl(resolveSignedUrl(data));
    })();
    return () => { cancelled = true; };
  }, [path]);
  if (failed) return <ImageIcon size={20} aria-hidden="true" />;
  if (!url) return <div style={{ width: '100%', height: '100%', background: 'var(--surface-2)' }} />;
  return <img src={url} alt={alt} />;
}

function CreateReportDialog({ open, onClose, onCreated, user, profile }) {
  const [draft, setDraft, clearDraft] = useDraft('bladi-draft-report', { description: '', commune: '', coords: null });
  const description = draft.description ?? '';
  const commune = draft.commune ?? '';
  const coords = draft.coords ?? null;
  const setDescription = (v) => setDraft((d) => ({ ...d, description: v }));
  const setCommune = (v) => setDraft((d) => ({ ...d, commune: v }));
  const setCoords = (v) => setDraft((d) => ({ ...d, coords: v }));
  const [photos, setPhotos] = useState([]);
  const [mapOpen, setMapOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (wasOpenRef.current && !open) {
      // NE PAS appeler clearDraft() ici — le brouillon doit survivre
      // aux rechargements de page (Android, changement d'onglet, F5).
      // Il est effacé uniquement après Submit réussi ou clic sur Cancel.
      setPhotos((prev) => { prev.forEach((p) => URL.revokeObjectURL(p.previewUrl)); return []; });
      setMapOpen(false);
      setError('');
      setBusy(false);
    }
    wasOpenRef.current = open;
  }, [open]);

  // Restaurer les photos depuis IndexedDB au chargement (après un rechargement Android)
  useEffect(() => {
    (async () => {
      const saved = await loadPhotosFromDB();
      if (saved.length > 0 && photos.length === 0) {
        const restored = saved.map((s) => ({
          file: s.blob,
          previewUrl: URL.createObjectURL(s.blob)
        }));
        setPhotos(restored);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const profileIncomplete = !profile?.profile_completed;

  async function onPickPhotos(e) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    setError('');
    const next = [...photos];
    for (const file of files) {
      if (next.length >= MAX_REPORT_PHOTOS) { setError('Maximum photos reached.'); break; }
      if (!REPORT_PHOTO_MIME.includes(file.type)) { setError('Only JPEG, PNG, and WebP images are allowed.'); continue; }
      if (file.size > REPORT_PHOTO_MAX_BYTES) { setError('Each photo must be 5 MB or smaller.'); continue; }
      next.push({ file, previewUrl: URL.createObjectURL(file) });
    }
    setPhotos(next);
    // Sauvegarde immédiate dans IndexedDB pour survivre à un rechargement Android
    await savePhotosToDB(next);
  }

  function removePhoto(idx) {
    setPhotos((prev) => {
      const copy = [...prev];
      URL.revokeObjectURL(copy[idx].previewUrl);
      copy.splice(idx, 1);
      // Mettre à jour IndexedDB après suppression
      savePhotosToDB(copy);
      return copy;
    });
  }

  async function handleCancel() {
    // Effacer explicitement le brouillon + photos quand l'utilisateur annule
    clearDraft();
    setPhotos((prev) => { prev.forEach((p) => URL.revokeObjectURL(p.previewUrl)); return []; });
    await clearPhotosDB();
    onClose();
  }

  async function submit() {
    setError('');
    if (profileIncomplete) { setError('Complete your profile before submitting.'); return; }
    if (!description.trim() || description.trim().length < 10) { setError('Please describe the situation in at least 10 characters.'); return; }
    if (photos.length < MIN_REPORT_PHOTOS) { setError('At least ' + MIN_REPORT_PHOTOS + ' photos are required.'); return; }
    if (!coords) { setError('Location is required — pick it on the map.'); return; }
    if (!commune || !commune.trim()) { setError('Please choose the commune for this report.'); return; }

    setBusy(true);
    const uploadedPaths = [];
    try {
      for (const p of photos) {
        const ext = p.file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
        const path = user.id + '/' + generateUUID() + '.' + ext;
        const { error: upErr } = await supabase.storage
          .from(BUCKET_REPORT_PHOTOS)
          .upload(path, p.file, { cacheControl: '3600', upsert: false, contentType: p.file.type });
        if (upErr) throw new Error('Photo upload failed: ' + upErr.message);
        uploadedPaths.push(path);
      }
      const { error: rpcErr } = await supabase.rpc('create_report_with_photos', {
        p_description: description.trim(),
        p_latitude: coords.latitude,
        p_longitude: coords.longitude,
        p_commune: commune.trim(),
        p_storage_paths: uploadedPaths
      });
      if (rpcErr) throw new Error(rpcErr.message);
      // Succès → effacer le brouillon et les photos d'IndexedDB
      clearDraft();
      await clearPhotosDB();
      await onCreated();
    } catch (e) {
      console.error('[BLADI] report submit failed', e);
      setError(e.message ?? 'Submission failed. Please try again.');
      if (uploadedPaths.length > 0) {
        await supabase.storage.from(BUCKET_REPORT_PHOTOS).remove(uploadedPaths);
      }
    } finally {
      setBusy(false);
    }
  }

  const coordsLabel = coords
    ? '(' + coords.latitude.toFixed(5) + ', ' + coords.longitude.toFixed(5) + ')'
    : 'Pick location on map';

  return (
    <>
      <Dialog
        open={open}
        onClose={busy ? () => { } : onClose}
        title="New report"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={handleCancel} disabled={busy}>Cancel</button>
            <button type="button" className="btn btn-primary" onClick={submit} disabled={busy || profileIncomplete}>
              {busy ? <Loader2 size={16} className="spin" /> : null}
              {busy ? 'Submitting…' : 'Submit report'}
            </button>
          </>
        }
      >
        {profileIncomplete && (
          <div className="alert alert-error">
            Complete your profile before submitting a report. <a href="/app/profile">Go to profile →</a>
          </div>
        )}

        <div className="field">
          <label htmlFor="report-description">Description</label>
          <textarea id="report-description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the situation: what, where, and how severe." disabled={busy} />
        </div>

        <div className="field">
          <label>Photos (minimum {MIN_REPORT_PHOTOS})</label>
          <div className="photo-grid">
            {photos.map((p, i) => (
              <div key={p.previewUrl} className="photo-tile">
                <img src={p.previewUrl} alt={'Preview ' + (i + 1)} />
                <button type="button" onClick={() => removePhoto(i)} aria-label={'Remove photo ' + (i + 1)} disabled={busy}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            {photos.length < MAX_REPORT_PHOTOS && (
              <div className="add-photo-row">
                <button type="button" className="add-photo" onClick={() => cameraInputRef.current?.click()} disabled={busy}>
                  <Camera size={20} /><span>Prendre une photo</span>
                </button>
                <button type="button" className="add-photo" onClick={() => galleryInputRef.current?.click()} disabled={busy}>
                  <ImageIcon size={20} /><span>Galerie</span>
                </button>
              </div>
            )}
          </div>
          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" hidden onChange={onPickPhotos} />
          <input ref={galleryInputRef} type="file" accept="image/*" multiple hidden onChange={onPickPhotos} />
          <span className="hint">{photos.length} of max {MAX_REPORT_PHOTOS} · JPEG/PNG/WebP · ≤ 5 MB each</span>
        </div>

        <div className="field">
          <label>Location</label>
          <div className="row">
            <button
              type="button"
              className={'btn ' + (coords ? 'btn-secondary' : 'btn-primary')}
              onClick={() => setMapOpen(true)}
              disabled={busy}
            >
              <MapPin size={16} />
              <span>{coordsLabel}</span>
            </button>
            {coords && <span className="badge badge-success">Located</span>}
          </div>
          <span className="hint">Tap "Pick location on map", place the pin where the photo was taken, then confirm. Inside the map you can also press "Locate me" to try GPS.</span>
        </div>

        <div className="field">
          <label htmlFor="report-commune">Commune</label>
          <CommuneInput
            id="report-commune"
            value={commune}
            onChange={setCommune}
            placeholder="Start typing the commune name"
            disabled={busy}
          />
          <span className="hint">Required — choose from the list.</span>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
      </Dialog>

      <MapPicker
        open={mapOpen}
        initial={coords}
        onClose={() => setMapOpen(false)}
        onConfirm={(c) => { setCoords(c); setMapOpen(false); }}
      />
    </>
  );
}

function ReportsGate({ onSignIn, onGuest }) {
  return (
    <div className="gate-wrap">
      <div className="gate-card" role="dialog" aria-labelledby="gate-title">
        <div className="gate-lock"><Lock size={20} aria-hidden="true" /></div>
        <h2 id="gate-title" className="gate-title">Sign in to submit reports</h2>
        <p className="gate-lede">
          Reports let you notify the municipality of local problems — damaged
          roads, waste buildup, public infrastructure issues. An account is
          required so the municipality can follow up with you and so you can
          track your own reports.
        </p>
        <ul className="gate-benefits">
          <li><CheckCircle2 size={18} aria-hidden="true" /><span>Photograph the problem — at least two photos are required.</span></li>
          <li><CheckCircle2 size={18} aria-hidden="true" /><span>Place the exact location on a map.</span></li>
          <li><CheckCircle2 size={18} aria-hidden="true" /><span>Track your submissions and their status over time.</span></li>
        </ul>
        <div className="gate-actions">
          <button type="button" className="btn btn-primary gate-cta" onClick={onSignIn}>Sign in or create an account</button>
          <button type="button" className="gate-secondary" onClick={onGuest}>Continue browsing as guest</button>
        </div>
      </div>
      <style>{`
        .gate-wrap { position:relative; display:flex; align-items:center; justify-content:center; min-height:calc(100vh - 140px); padding:var(--s-6) var(--s-4); margin-bottom:-120px; }
        .gate-card { background:var(--surface); border:1px solid var(--border); border-radius:var(--r-lg); padding:var(--s-7) var(--s-6); max-width:500px; width:100%; box-shadow:0 24px 60px rgba(20,18,15,0.18), 0 4px 12px rgba(20,18,15,0.08); }
        .gate-lock { width:52px; height:52px; border-radius:50%; background:var(--text); color:var(--surface); display:grid; place-items:center; margin:0 auto var(--s-5); }
        .gate-title { font-family:var(--font-serif); font-size:clamp(1.5rem,1.1rem + 1.2vw,2rem); font-weight:600; text-align:center; line-height:1.2; margin:0 0 var(--s-4); }
        .gate-lede { font-size:var(--fs-sm); color:var(--text-muted); line-height:1.6; text-align:center; margin:0 0 var(--s-6); }
        .gate-benefits { list-style:none; margin:0 0 var(--s-6); padding:var(--s-4) 0; border-top:1px solid var(--border); border-bottom:1px solid var(--border); display:flex; flex-direction:column; gap:var(--s-3); }
        .gate-benefits li { display:flex; align-items:flex-start; gap:var(--s-3); font-size:var(--fs-sm); color:var(--text); line-height:1.5; }
        .gate-benefits svg { color:var(--accent); flex-shrink:0; margin-top:3px; }
        .gate-actions { display:flex; flex-direction:column; gap:var(--s-3); }
        .gate-cta { width:100%; min-height:46px; font-size:var(--fs-md); }
        .gate-secondary { background:transparent; border:none; color:var(--text-muted); font-size:var(--fs-sm); cursor:pointer; padding:var(--s-2); text-decoration:underline; text-underline-offset:3px; align-self:center; }
        .gate-secondary:hover { color:var(--text); }
      `}</style>
    </div>
  );
}

function formatDate(iso) {
  if (!iso) return '—';
  try { return DATE_FMT.format(new Date(iso)); } catch { return iso; }
}
function trim(text, max) {
  if (!text) return '';
  return text.length <= max ? text : text.slice(0, max).trimEnd() + '…';
}
function resolveSignedUrl(data) {
  if (!data) return null;
  const raw = data.signedUrl ?? data.signedURL;
  if (!raw) return null;
  if (raw.startsWith('http')) return raw;
  return 'https://zoyktfpvuqhkjruaelac.supabase.co/storage/v1' + raw;
}