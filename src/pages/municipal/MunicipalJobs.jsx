import { useCallback, useEffect, useMemo, useState } from 'react';
import { Briefcase, Plus, RefreshCw, Loader2, MapPin, Clock, Users } from 'lucide-react';
import Dialog from '../../components/common/Dialog.jsx';
import { supabase } from '../../services/supabase.js';
import { useAuth } from '../../hooks/useAuth.jsx';

const DAY_FMT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export default function MunicipalJobs() {
  const { user } = useAuth();
  const [commune, setCommune] = useState(null);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(false);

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
    setLoading(true);
    setError('');
    const { data, error: err } = await supabase
      .from('job_offers')
      .select('id, title, workplace, description, responsibilities, qualifications, required_documents, application_instructions, deadline, max_enrollments, published_at, expires_at, capacity_reached_at, status, commune, created_by')
      .eq('commune', commune)
      .order('published_at', { ascending: false });
    if (err) { setError('Could not load offers.'); setLoading(false); return; }
    setOffers(data ?? []);
    setLoading(false);
  }, [commune]);

  useEffect(() => { loadOffers(); }, [loadOffers]);

  const openOffer = useMemo(() => offers.find((o) => o.id === openId) ?? null, [offers, openId]);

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

  return (
    <div className="page">
      <header className="feed-header">
        <div>
          <h1>Job offers — {commune}</h1>
          <p className="muted small">Offers you publish are visible to all citizens of the wilaya</p>
        </div>
        <div className="row">
          <button type="button" className="btn btn-secondary" onClick={loadOffers} disabled={loading}>
            <RefreshCw size={16} /><span>{loading ? 'Loading…' : 'Refresh'}</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus size={16} /><span>New offer</span>
          </button>
        </div>
      </header>

      {loading && <div className="post-list">{[0,1,2].map(i => <div key={i} className="skeleton" style={{height:90}} />)}</div>}
      {!loading && error && <div className="alert alert-error" role="alert">{error}</div>}
      {!loading && !error && offers.length === 0 && (
        <div className="empty-state">
          <Briefcase size={28} aria-hidden="true" />
          <h3>No job offers yet</h3>
          <p className="small">Publish an offer to reach the whole wilaya.</p>
        </div>
      )}

      {!loading && !error && offers.length > 0 && (
        <ul className="post-list">
          {offers.map((o, idx) => (
            <li key={o.id}>
              <button
                type="button"
                className={'post-card' + (idx === 0 ? ' lead' : '')}
                onClick={() => setOpenId(o.id)}
              >
                <div className="post-body">
                  <div className="post-meta">
                    <span className="meta">{o.status ?? 'open'}</span>
                    <span className="meta">{formatDay(o.published_at)}</span>
                  </div>
                  <h2 className="post-title">{o.title}</h2>
                  <p className="post-desc">{(o.description ?? '').slice(0, 180)}</p>
                  <div className="post-foot">
                    {o.workplace && <span className="post-foot-item"><MapPin size={12} /> {o.workplace}</span>}
                    {o.deadline && <span className="post-foot-item"><Clock size={12} /> Deadline {formatDay(o.deadline)}</span>}
                    <span className="post-foot-item"><Users size={12} /> Max {o.max_enrollments}</span>
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!openOffer} onClose={() => setOpenId(null)} title={openOffer?.title ?? ''}>
        {openOffer && <OfferDetail offer={openOffer} currentUserId={user.id} onDeleted={async () => { setOpenId(null); await loadOffers(); }} />}
      </Dialog>

      <CreateOfferDialog
        open={creating}
        commune={commune}
        onClose={() => setCreating(false)}
        onCreated={async () => { setCreating(false); await loadOffers(); }}
      />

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

function OfferDetail({ offer, currentUserId, onDeleted }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [delError, setDelError] = useState('');
  const canDelete = offer.created_by === currentUserId;

  async function handleDelete() {
    setBusy(true);
    setDelError('');
    try {
      const { error: err } = await supabase.from('job_offers').delete().eq('id', offer.id);
      if (err) throw err;
      onDeleted && onDeleted();
    } catch (e) {
      console.error('[BLADI] delete offer failed', e);
      setDelError(e.message ?? 'Could not delete.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="fact-box">
        {offer.workplace && <div className="fact"><MapPin size={14} /><span>{offer.workplace}</span></div>}
        {offer.deadline && <div className="fact"><Clock size={14} /><span>Deadline {formatDay(offer.deadline)}</span></div>}
        <div className="fact"><Users size={14} /><span>Max enrollments: {offer.max_enrollments}</span></div>
        <div className="fact"><span>Status: {offer.status ?? 'open'}</span></div>
      </div>
      {offer.description && <p style={{ whiteSpace:'pre-wrap', lineHeight:1.6 }}>{offer.description}</p>}
      {offer.day_pay != null && (<div className="fact"><span>Day pay: {offer.day_pay} DA</span></div>)}
      {offer.required_documents && (<><h3 style={{fontSize:'var(--fs-md)'}}>Required documents</h3><p style={{ whiteSpace:'pre-wrap', lineHeight:1.6 }}>{offer.required_documents}</p></>)}

      {canDelete && (
        <>
          <hr style={{ border:'none', borderTop:'1px solid var(--border)', margin:'var(--s-4) 0' }} />
          {!confirm ? (
            <button type="button" className="btn btn-secondary" onClick={() => setConfirm(true)} disabled={busy}>Delete this offer</button>
          ) : (
            <div className="stack" style={{ gap:'var(--s-2)' }}>
              <p className="small">Delete this job offer permanently? Enrollments will also be removed.</p>
              <div className="row" style={{ justifyContent:'flex-end', gap:'var(--s-2)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setConfirm(false)} disabled={busy}>Cancel</button>
                <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={busy}>
                  {busy ? <Loader2 size={14} className="spin" /> : null} Delete
                </button>
              </div>
            </div>
          )}
          {delError && <div className="alert alert-error" role="alert">{delError}</div>}
        </>
      )}
    </div>
  );
}

function CreateOfferDialog({ open, commune, onClose, onCreated }) {
  const { user } = useAuth();
  const [form, setForm] = useState(emptyForm());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) { setForm(emptyForm()); setError(''); setBusy(false); }
  }, [open]);

  function setField(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function submit() {
    setError('');
    if (!form.title.trim()) { setError('Title is required.'); return; }
    if (!form.description.trim() || form.description.trim().length < 20) { setError('Description must be at least 20 characters.'); return; }
    const cap = parseInt(form.max_enrollments, 10);
    if (!Number.isFinite(cap) || cap <= 0) { setError('Max enrollments must be a positive number.'); return; }

    setBusy(true);
    try {
      const now = new Date();
      const expires = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);
      const { error: err } = await supabase.from('job_offers').insert({
        title: form.title.trim(),
        workplace: commune,
        description: form.description.trim(),
        required_documents: form.required_documents.trim() || null,
        day_pay: form.day_pay ? Number(form.day_pay) : null,
        deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
        max_enrollments: cap,
        published_at: now.toISOString(),
        expires_at: expires.toISOString(),
        status: 'open',
        commune,
        created_by: user.id
      });
      if (err) throw err;
      await onCreated();
    } catch (e) {
      setError(e.message ?? 'Could not create offer.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={busy ? () => {} : onClose}
      title={`New job offer — ${commune}`}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={submit} disabled={busy}>
            {busy ? <Loader2 size={16} className="spin" /> : null}
            {busy ? 'Publishing…' : 'Publish offer'}
          </button>
        </>
      }
    >
      <div className="field"><label>Title *</label><input value={form.title} onChange={(e) => setField('title', e.target.value)} disabled={busy} /></div>
      <div className="field"><label>Commune</label><input value={commune} disabled readOnly /><span className="hint">Automatically set from your municipal account.</span></div>
      <div className="field"><label>Description *</label><textarea rows={4} value={form.description} onChange={(e) => setField('description', e.target.value)} disabled={busy} /></div>
      <div className="field"><label>Day pay (DA)</label><input type="number" min="0" step="100" value={form.day_pay} onChange={(e) => setField('day_pay', e.target.value)} disabled={busy} placeholder="e.g. 3000" /></div>
      <div className="field"><label>Required documents</label><textarea rows={2} value={form.required_documents} onChange={(e) => setField('required_documents', e.target.value)} disabled={busy} /></div>
      <div className="row" style={{ gap: 'var(--s-3)' }}>
        <div className="field" style={{ flex: 1 }}>
          <label>Deadline</label>
          <input type="date" value={form.deadline} onChange={(e) => setField('deadline', e.target.value)} disabled={busy} />
        </div>
        <div className="field" style={{ flex: 1 }}>
          <label>Max enrollments *</label>
          <input type="number" min="1" value={form.max_enrollments} onChange={(e) => setField('max_enrollments', e.target.value)} disabled={busy} />
        </div>
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </Dialog>
  );
}

function emptyForm() {
  return { title:'', workplace:'', description:'', required_documents:'', day_pay:'', deadline:'', max_enrollments:'10' };
}

function formatDay(iso) {
  if (!iso) return '—';
  try { return DAY_FMT.format(new Date(iso)); } catch { return iso; }
}