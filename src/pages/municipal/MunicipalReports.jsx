import { useCallback, useEffect, useMemo, useState } from 'react';
import { Flag, MapPin, CalendarDays, RefreshCw, Loader2 } from 'lucide-react';
import Dialog from '../../components/common/Dialog.jsx';
import MiniMap from '../../components/common/MiniMap.jsx';
import { supabase } from '../../services/supabase.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { BUCKET_REPORT_PHOTOS } from '../../config.js';

const DATE_FMT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Not Reviewed' },
  { value: 'in_progress', label: 'Being Processed' },
  { value: 'in_work', label: 'Intervention in Progress' },
  { value: 'done', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' }
];

const STATUS_LABELS = {
  pending: 'Not Reviewed',
  in_progress: 'Being Processed',
  in_work: 'Intervention in Progress',
  done: 'Resolved',
  rejected: 'Rejected'
};

function statusLabel(s) {
  return STATUS_LABELS[s] ?? s;
}

export default function MunicipalReports() {
  const [commune, setCommune] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.from('user_roles').select('commune')
        .eq('user_id', (await supabase.auth.getUser()).data.user.id).maybeSingle();
      if (!cancelled) setCommune(data?.commune ?? null);
    })();
    return () => { cancelled = true; };
  }, []);

  const loadReports = useCallback(async () => {
    if (!commune) return;
    setLoading(true);
    setError('');
    const { data, error: err } = await supabase.rpc('get_commune_reports_with_submitter');
    if (err) { setError('Could not load reports.'); setLoading(false); return; }
    setReports(data ?? []);
    setLoading(false);
  }, [commune]);

  useEffect(() => { if (commune) loadReports(); }, [commune, loadReports]);

  const openReport = useMemo(() => reports.find((r) => r.id === openId) ?? null, [reports, openId]);

  if (!commune) {
    return <div className="page"><div className="empty-state"><h3>No commune assigned</h3></div></div>;
  }

  return (
    <div className="page">
      <header className="feed-header">
        <div>
          <h1>Reports — {commune}</h1>
          <p className="muted small">Reports submitted by citizens in your commune</p>
        </div>
        
      </header>

      {loading && <div className="post-list">{[0,1,2].map(i => <div key={i} className="skeleton" style={{height:90}} />)}</div>}
      {!loading && error && <div className="alert alert-error" role="alert">{error}</div>}
      {!loading && !error && reports.length === 0 && (
        <div className="empty-state">
          <Flag size={28} aria-hidden="true" />
          <h3>No reports yet</h3>
          <p className="small">Reports submitted in {commune} will appear here.</p>
        </div>
      )}

      {!loading && !error && reports.length > 0 && (
        <ul className="post-list">
          {reports.map((r, idx) => (
            <li key={r.id}>
              <button
                type="button"
                className={'post-card' + (idx === 0 ? ' lead' : '')}
                onClick={() => setOpenId(r.id)}
              >
                <div className="post-body">
                  <div className="post-meta">
                    <span className="meta">{formatDate(r.submitted_at)}</span>
                    <span className="meta">· {statusLabel(r.status)}</span>
                  </div>
                  <p className="post-desc">{r.description?.slice(0, 200)}</p>
                  <div className="post-foot" style={{ marginBottom: 'var(--s-2)' }}>
                    <span className="post-foot-item"><MapPin size={12} /> {r.latitude?.toFixed(4)}, {r.longitude?.toFixed(4)}</span>
                  </div>
                  <MiniMap lat={r.latitude} lng={r.longitude} height={120} />
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!openReport} onClose={() => setOpenId(null)} title="Report details">
        {openReport && (
          <ReportDetail report={openReport} onStatusChanged={async () => { await loadReports(); }} />
        )}
      </Dialog>

      <style>{`
        .feed-header { margin-bottom: 20px; }
        .feed-header h1 {
          font-family: var(--font-sans);
          font-size: 1.5rem;
          font-weight: 800;
          letter-spacing: -0.02em;
          color: var(--text);
        }
        .feed-header .muted { font-weight: 500; }
        .post-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
        .post-card {
          display: block; width: 100%; text-align: left;
          background: var(--surface); border: none;
          border-radius: 16px; padding: 18px 20px;
          cursor: pointer; font-family: inherit; color: inherit;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.03);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .post-card:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.06), 0 12px 32px rgba(0,0,0,0.05);
        }
        .post-meta { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 8px; }
        .post-title {
          font-family: var(--font-sans);
          font-size: 1.125rem; font-weight: 700;
          line-height: 1.3; color: var(--text);
          margin: 0 0 8px; letter-spacing: -0.01em;
        }
        .post-card.lead .post-title { font-size: 1.25rem; }
        .post-desc { font-size: var(--fs-sm); color: var(--text-muted); line-height: 1.55; margin: 0 0 12px; }
        .post-foot { display: flex; flex-wrap: wrap; gap: 14px; font-size: var(--fs-xs); color: var(--text-muted); font-weight: 500; }
        .post-foot-item { display: inline-flex; align-items: center; gap: 4px; }
        .skeleton {
          height: 96px; border-radius: 16px;
          background: linear-gradient(90deg, var(--surface-2) 25%, var(--border) 37%, var(--surface-2) 63%);
          background-size: 400% 100%;
          animation: skeleton 1.2s ease-in-out infinite;
        }
        @keyframes skeleton { 0%{background-position:100% 50%;} 100%{background-position:0 50%;} }
        .fact-box {
          display: flex; flex-direction: column; gap: 8px;
          padding: 14px;
          background: var(--surface-2);
          border-radius: 12px;
          margin-bottom: 12px;
        }
        .fact { display: flex; align-items: center; gap: 8px; font-size: var(--fs-sm); color: var(--text-muted); font-weight: 500; }
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px; }
        .photo-tile { aspect-ratio: 1/1; border-radius: 12px; overflow: hidden; background: var(--surface-2); }
        .photo-tile img { width: 100%; height: 100%; object-fit: cover; }
        .identity-card {
          border: none;
          border-radius: 14px;
          padding: 16px;
          background: var(--surface-2);
        }
        .identity-title {
          font-size: var(--fs-xs);
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--accent);
          font-weight: 800;
          margin-bottom: 10px;
        }
        .identity-row {
          display: flex; justify-content: space-between; gap: 12px;
          padding: 6px 0;
          font-size: var(--fs-sm);
          border-bottom: 1px solid var(--border);
        }
        .identity-row:last-child { border-bottom: none; }
        .identity-row span { color: var(--text-muted); font-weight: 500; }
        .identity-row strong { font-weight: 700; color: var(--text); }
        .offer-info {
          display: flex; gap: 16px;
          padding: 14px;
          background: var(--surface-2);
          border-radius: 12px;
          font-size: var(--fs-sm);
          margin-bottom: 16px;
          flex-wrap: wrap;
        }
        .offer-info span { display: inline-flex; align-items: center; gap: 6px; color: var(--text-muted); font-weight: 500; }
        .enr-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
        .enr-item {
          border-top: 1px solid var(--border);
          padding: 14px 0;
        }
        .enr-item:first-child { border-top: none; padding-top: 0; }
        .enr-name {
          font-family: var(--font-sans);
          font-size: var(--fs-md);
          font-weight: 700;
          margin-bottom: 4px;
          color: var(--text);
        }
        .enr-phone { display: flex; align-items: center; gap: 8px; font-size: var(--fs-sm); color: var(--text); }
        .enr-meta {
          display: flex; align-items: center; gap: 8px;
          font-size: var(--fs-xs);
          color: var(--text-muted);
          margin-top: 4px;
          font-weight: 500;
        }
      `}</style>
    </div>
  );
}

function ReportDetail({ report, onStatusChanged }) {
  const [status, setStatus] = useState(report.status ?? 'pending');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => { setStatus(report.status ?? 'pending'); }, [report.id, report.status]);

  async function saveStatus() {
    console.log('[saveStatus] clicked, status=', status, 'reason=', reason);
    setError(''); setSuccess('');
    if (status === 'rejected' && !reason.trim()) {
      setError('Please enter a reason for rejection.');
      return;
    }
    setBusy(true);
    try {
      const { data, error: err } = await supabase.rpc('update_report_status', {
        p_report_id: report.id,
        p_status: status,
        p_reason: status === 'rejected' ? reason.trim() : null
      });
      if (err) { console.log('[saveStatus] RPC error', err); throw err; }
      console.log('[saveStatus] result', data);
      if (data?.ok === false) throw new Error(data.reason ?? 'Failed.');
      setSuccess(data?.deleted ? 'Report removed and citizen notified.' : 'Status updated.');
      await onStatusChanged();
    } catch (e) {
      setError(e.message ?? 'Could not update status.');
    } finally {
      setBusy(false);
    }
  }

  const submitter = {
    name: [report.first_name, report.last_name].filter(Boolean).join(' ') || '—',
    dob: report.date_of_birth ?? null,
    phone: report.phone_number ?? null,
    idType: report.identity_document_type ?? null,
    idNumber: report.identity_document_number ?? null
  };

  const photos = Array.isArray(report.photos) ? report.photos : [];

  return (
    <div className="stack">
      <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{report.description}</p>

      <div className="fact-box">
        <div className="fact"><MapPin size={16} /><span>{report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}</span></div>
        <div className="fact"><CalendarDays size={16} /><span>Submitted {formatDate(report.submitted_at)}</span></div>
        {report.commune && <div className="fact"><span>Commune: {report.commune}</span></div>}
      </div>

      <MiniMap lat={report.latitude} lng={report.longitude} height={220} zoom={15} />

      <div className="identity-card">
        <div className="identity-title">Submitter</div>
        <div className="identity-row"><span>Name</span><strong>{submitter.name}</strong></div>
        <div className="identity-row"><span>Date of birth</span><strong>{submitter.dob ?? '—'}</strong></div>
        <div className="identity-row"><span>Phone</span><strong>{submitter.phone ?? '—'}</strong></div>
        <div className="identity-row"><span>ID type</span><strong>{submitter.idType ?? '—'}</strong></div>
        <div className="identity-row"><span>ID number</span><strong>{submitter.idNumber ?? '—'}</strong></div>
        <IdPhoto path={report.identity_document_photo_path} />
      </div>

      {photos.length > 0 && (
        <div className="photo-grid">
          {photos.map((p) => (
            <button key={p.id ?? p.storage_path} type="button" className="photo-tile" onClick={() => setLightbox(p.storage_path)} style={{ padding: 0, border: 'none', cursor: 'zoom-in' }}>
              <Photo path={p.storage_path} />
            </button>
          ))}
        </div>
      )}

      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(null)} role="dialog" aria-label="Photo">
          <Photo path={lightbox} large />
          <button type="button" className="lightbox-close" onClick={() => setLightbox(null)} aria-label="Close">✕</button>
        </div>
      )}

      <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: 'var(--s-4) 0' }} />

      <div className="field">
        <label htmlFor="status">Status</label>
        <select id="status" value={status} onChange={(e) => setStatus(e.target.value)} disabled={busy}>
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <span className="hint">Choosing Resolved or Rejected deletes the report and notifies the citizen.</span>
      </div>

      {status === 'rejected' && (
        <div className="field">
          <label htmlFor="reason">Reason for rejection *</label>
          <textarea id="reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} disabled={busy} placeholder="Explain why this report was rejected." />
        </div>
      )}

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {success && <div className="alert alert-success" role="status">{success}</div>}

      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-primary" onClick={saveStatus} disabled={busy}>
          {busy ? <Loader2 size={16} className="spin" /> : null}
          {busy ? 'Saving…' : 'Save status'}
        </button>
      </div>
    </div>
  );
}

function Photo({ path, large }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    const { data } = supabase.storage.from(BUCKET_REPORT_PHOTOS).getPublicUrl(path);
    if (data?.publicUrl) setUrl(data.publicUrl);
  }, [path]);
  const style = large
    ? { maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain', borderRadius: 'var(--r-md)' }
    : { width: '100%', height: '100%', objectFit: 'cover' };
  if (!url) return <div style={large ? { width: 200, height: 200, background: 'var(--surface-2)' } : { width: '100%', height: '100%', background: 'var(--surface-2)' }} />;
  return <img src={url} alt="" style={style} />;
}

function formatDate(iso) {
  if (!iso) return '—';
  try { return DATE_FMT.format(new Date(iso)); } catch { return iso; }
}
function IdPhoto({ path }) {
  const [url, setUrl] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!path) { setErr('no path'); return; }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.storage.from('identity-docs').createSignedUrl(path, 300);
      if (cancelled) return;
      if (error) { setErr(error.message); return; }
      const raw = data.signedUrl ?? data.signedURL;
      if (!raw) { setErr('no signedURL'); return; }
      setUrl(raw.startsWith('http') ? raw : 'https://zoyktfpvuqhkjruaelac.supabase.co/storage/v1' + raw);
    })();
    return () => { cancelled = true; };
  }, [path]);
  if (err) return <p className="xs muted">ID photo: {err}</p>;
  if (!url) return null;
  return <img src={url} alt="Identity document" style={{ maxWidth: '100%', borderRadius: 'var(--r-md)', marginTop: 'var(--s-2)' }} />;
}