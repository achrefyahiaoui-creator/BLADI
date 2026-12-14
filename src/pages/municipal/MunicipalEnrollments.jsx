import { useCallback, useEffect, useState } from 'react';
import { Briefcase, RefreshCw, Users, Phone, Clock } from 'lucide-react';
import { supabase } from '../../services/supabase.js';
import { useAuth } from '../../hooks/useAuth.jsx';

const DATE_FMT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function MunicipalEnrollments() {
  const { user } = useAuth();
  const [commune, setCommune] = useState(null);
  const [offers, setOffers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [loadingEnr, setLoadingEnr] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from('user_roles')
        .select('commune')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!cancelled) setCommune(data?.commune ?? null);
    })();
    return () => { cancelled = true; };
  }, [user.id]);

  const loadOffers = useCallback(async () => {
    if (!commune) return;
    setLoadingOffers(true);
    setError('');
    const { data, error: err } = await supabase
      .from('job_offers')
      .select('id, title, max_enrollments, published_at, status')
      .eq('commune', commune)
      .order('published_at', { ascending: false });
    if (err) { setError('Could not load offers.'); setLoadingOffers(false); return; }
    setOffers(data ?? []);
    setLoadingOffers(false);
    if (!selected && data && data.length > 0) setSelected(data[0].id);
  }, [commune, selected]);

  useEffect(() => { loadOffers(); }, [loadOffers]);

  const loadEnrollments = useCallback(async () => {
    if (!selected) { setEnrollments([]); return; }
    setLoadingEnr(true);
    const { data, error: err } = await supabase.rpc('get_job_enrollments_with_names', { p_job_id: selected });
    if (err) { setError('Could not load enrollments.'); setLoadingEnr(false); return; }
    setEnrollments(data ?? []);
    setLoadingEnr(false);
  }, [selected]);

  useEffect(() => { loadEnrollments(); }, [loadEnrollments]);

  if (!commune) {
    return (
      <div className="page">
        <div className="empty-state">
          <h3>No commune assigned</h3>
          <p className="small">Your account is not linked to a commune.</p>
        </div>
      </div>
    );
  }

  const current = offers.find((o) => o.id === selected);

  return (
    <div className="page">
      <header className="feed-header">
        <div>
          <h1>Enrollments — {commune}</h1>
          <p className="muted small">Citizens who signed up for your job offers</p>
        </div>
        
      </header>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <div className="field" style={{ marginBottom: 'var(--s-4)' }}>
        <label>Job offer</label>
        <select value={selected ?? ''} onChange={(e) => setSelected(e.target.value)} disabled={loadingOffers}>
          {offers.length === 0 && <option value="">No offers yet</option>}
          {offers.map((o) => (
            <option key={o.id} value={o.id}>{o.title}</option>
          ))}
        </select>
      </div>

      {current && (
        <div className="offer-info">
          <span><Briefcase size={14} /> {current.title}</span>
          <span><Users size={14} /> {enrollments.length} / {current.max_enrollments}</span>
        </div>
      )}

      {loadingEnr && <div className="post-list">{[0,1].map(i => <div key={i} className="skeleton" style={{height:70}} />)}</div>}

      {!loadingEnr && enrollments.length === 0 && (
        <div className="empty-state">
          <Users size={28} aria-hidden="true" />
          <h3>No enrollments yet</h3>
          <p className="small">When citizens enroll in this offer, they'll appear here.</p>
        </div>
      )}

      {!loadingEnr && enrollments.length > 0 && (
        <ul className="enr-list">
          {enrollments.map((e) => (
            <li key={e.id} className="enr-item">
              <div className="enr-name">{[(e.first_name ?? ''), (e.last_name ?? '')].filter(Boolean).join(' ') || 'Anonymous'}</div>
              <div className="enr-phone"><Phone size={14} /> <strong>{e.phone_number}</strong></div>
              <div className="enr-meta"><Clock size={12} /> {formatDate(e.enrolled_at)} · {e.status ?? 'enrolled'}</div>
            </li>
          ))}
        </ul>
      )}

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

function formatDate(iso) {
  if (!iso) return '—';
  try { return DATE_FMT.format(new Date(iso)); } catch { return iso; }
}