import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase, MapPin, Calendar, CheckCircle2, Loader2,
  RefreshCw, Clock, Banknote
} from 'lucide-react';
import Dialog from '../../components/common/Dialog.jsx';
import CommuneInput from '../../components/common/CommuneInput.jsx';
import { supabase } from '../../services/supabase.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { ALGERIAN_PHONE_REGEX } from '../../config.js';

const DATE_FMT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const DAY_FMT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export default function JobsPage() {
  const { user, session, profile } = useAuth();
  const navigate = useNavigate();

  const [offers, setOffers] = useState([]);
  const [myEnrollments, setMyEnrollments] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [communeFilter, setCommuneFilter] = useState('');
  const [enrollingFor, setEnrollingFor] = useState(null);

  const filteredOffers = useMemo(() => {
    if (!communeFilter) return offers;
    return offers.filter((o) => (o.commune ?? '') === communeFilter);
  }, [offers, communeFilter]);

  const activeOffer = useMemo(
    () => offers.find((o) => o.id === openId) ?? null,
    [offers, openId]
  );

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError('');
    const now = new Date();

    const { data, error: err } = await supabase
      .from('job_offers')
      .select(`
        id, title, workplace, description, responsibilities, qualifications,
        required_documents, application_instructions, deadline,
        max_enrollments, day_pay, commune,
        published_at, expires_at, capacity_reached_at, status
      `)
      .lte('published_at', now.toISOString())
      .eq('status', 'open')
      .order('published_at', { ascending: false })
      .limit(60);

    if (err) {
      setError('Could not load job offers. Please try again.');
      setLoading(false);
      return;
    }

    const list = (data ?? []).filter((o) => {
      const expires = o.expires_at ? new Date(o.expires_at) : null;
      const capAt = o.capacity_reached_at ? new Date(o.capacity_reached_at) : null;
      const beforeExpiry = !expires || expires.getTime() > now.getTime();
      const belowCapacity = !capAt;
      return beforeExpiry && belowCapacity;
    });

    setOffers(list);

    if (user && list.length > 0) {
      const ids = list.map((o) => o.id);
      const { data: enr } = await supabase
        .from('job_enrollments')
        .select('job_offer_id')
        .eq('user_id', user.id)
        .in('job_offer_id', ids);
      const m = {};
      for (const e of enr ?? []) m[e.job_offer_id] = true;
      setMyEnrollments(m);
    } else {
      setMyEnrollments({});
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { loadFeed(); }, [loadFeed]);

  return (
    <div className="page">
      <header className="feed-header">
        <div>
          <h1>Municipal job offers</h1>
          <p className="muted small">Employment opportunities published across Béjaïa </p>
        </div>

      </header>

      {loading && <SkeletonList />}
      {!loading && error && <div className="alert alert-error" role="alert">{error}</div>}
      <div className="commune-filter">
        <label htmlFor="jobs-commune-filter" className="xs muted">Filter by commune</label>
        <CommuneInput
          id="jobs-commune-filter"
          value={communeFilter}
          onChange={setCommuneFilter}
          placeholder="All communes — type to filter"
        />
        {communeFilter && (
          <button type="button" className="btn btn-ghost" onClick={() => setCommuneFilter('')}>Clear</button>
        )}
      </div>

      {!loading && !error && filteredOffers.length === 0 && (
        <div className="empty-state">
          <Briefcase size={28} aria-hidden="true" />
          <h3>No active job offers</h3>
          <p className="small">When a commune publishes an offer, it will appear here.</p>
        </div>
      )}

      {!loading && !error && filteredOffers.length > 0 && (
        <ul className="post-list">
          {filteredOffers.map((o, idx) => {
            const enrolled = !!myEnrollments[o.id];
            const state = deriveState(o);
            return (
              <li key={o.id}>
                <button
                  type="button"
                  className={'post-card' + (idx === 0 ? ' lead' : '')}
                  onClick={() => { setOpenId(o.id); setEnrollingFor(null); }}
                >
                  <div className="post-body">
                    <div className="post-meta">
                      <span className={'meta ' + state.badgeClass}>{state.label}</span>
                      <span className="meta">{formatDate(o.published_at)}</span>
                      {o.commune && <span className="meta">· {o.commune}</span>}
                      {enrolled && <span className="meta" style={{ color: 'var(--success)' }}>· Enrolled</span>}
                    </div>
                    <h2 className="post-title">{o.title}</h2>
                    <p className="post-desc">{trim(o.description, 200)}</p>
                    <div className="post-foot">
                      {o.workplace && (
                        <span className="post-foot-item"><MapPin size={12} aria-hidden="true" /> {o.workplace}</span>
                      )}
                      {o.day_pay != null && (
                        <span className="post-foot-item"><Banknote size={12} aria-hidden="true" /> {o.day_pay} DA / day</span>
                      )}
                      {o.deadline && (
                        <span className="post-foot-item"><Clock size={12} aria-hidden="true" /> Deadline {formatDay(o.deadline)}</span>
                      )}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!activeOffer} onClose={() => setOpenId(null)} title={activeOffer?.title ?? ''}>
        {activeOffer && (
          <JobDetail
            offer={activeOffer}
            enrolled={!!myEnrollments[activeOffer.id]}
            signedIn={!!session}
            onEnroll={() => session ? setEnrollingFor(activeOffer.id) : navigate('/auth')}
          />
        )}
      </Dialog>

      {activeOffer && (
        <EnrollDialog
          open={enrollingFor === activeOffer.id}
          offer={activeOffer}
          profile={profile}
          onClose={() => setEnrollingFor(null)}
          onEnrolled={async () => { setEnrollingFor(null); await loadFeed(); }}
        />
      )}

      <style>{`
        .feed-header { margin-bottom: 20px; }
        .feed-header h1 {
          font-family: var(--font-sans);
          font-size: 1.75rem;
          font-weight: 800;
          letter-spacing: -0.02em;
          color: var(--text);
        }
        .commune-filter {
          display: flex; align-items: center; gap: 12px;
          margin-bottom: 20px; flex-wrap: wrap;
        }
        .commune-filter > div { flex: 1; min-width: 200px; }
        .commune-filter > div input { width: 100%; }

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
        .post-title {
          font-family: var(--font-sans);
          font-size: 1.125rem;
          font-weight: 700;
          line-height: 1.3;
          color: var(--text);
          margin: 0 0 8px;
          letter-spacing: -0.01em;
        }
        .post-card.lead .post-title { font-size: 1.25rem; }
        .post-desc {
          font-size: var(--fs-sm);
          color: var(--text-muted);
          line-height: 1.55;
          margin: 0 0 12px;
        }
        .post-foot {
          display: flex; flex-wrap: wrap; gap: 14px;
          font-size: var(--fs-xs);
          color: var(--text-muted);
          font-weight: 500;
        }
        .post-foot-item { display: inline-flex; align-items: center; gap: 4px; }

        .skeleton {
          height: 120px; border-radius: 16px;
          background: linear-gradient(90deg, var(--surface-2) 25%, var(--border) 37%, var(--surface-2) 63%);
          background-size: 400% 100%;
          animation: skeleton 1.2s ease-in-out infinite;
        }
        @keyframes skeleton { 0%{background-position:100% 50%;} 100%{background-position:0 50%;} }

        .detail-section { display: flex; flex-direction: column; gap: 8px; }
        .detail-section h3 {
          font-family: var(--font-sans);
          font-size: var(--fs-sm);
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--accent);
          margin-bottom: 4px;
        }
        .detail-section p {
          font-size: var(--fs-sm);
          color: var(--text);
          line-height: 1.6;
        }
        .fact-box {
          display: flex; flex-wrap: wrap; gap: 10px;
          padding: 14px;
          background: var(--surface-2);
          border-radius: 12px;
        }
        .fact {
          display: flex; align-items: center; gap: 6px;
          font-size: var(--fs-sm);
          color: var(--text-muted);
          font-weight: 500;
        }
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .phone-display {
          display: flex; align-items: center; justify-content: space-between;
          gap: 8px;
          padding: 12px 14px;
          border: 1px solid var(--border);
          border-radius: 12px;
          font-size: var(--fs-md);
          font-weight: 600;
          background: var(--surface);
        }
      `}</style>
    </div>
  );
}

function JobDetail({ offer, enrolled, onEnroll, signedIn }) {
  const state = deriveState(offer);
  const canEnroll = state.enrollable && !enrolled;

  return (
    <div className="stack">
      <div className="fact-box">
        {offer.commune && <span className="fact"><MapPin size={14} aria-hidden="true" /> {offer.commune}</span>}
        {offer.workplace && <span className="fact"><MapPin size={14} aria-hidden="true" /> {offer.workplace}</span>}
        <span className="fact"><Calendar size={14} aria-hidden="true" /> Published {formatDate(offer.published_at)}</span>
        {offer.day_pay != null && (
          <span className="fact"><Banknote size={14} aria-hidden="true" /> {offer.day_pay} DA / day</span>
        )}
        {offer.deadline && (
          <span className="fact"><Clock size={14} aria-hidden="true" /> Deadline {formatDay(offer.deadline)}</span>
        )}
        <span className={'meta ' + state.badgeClass}>{state.label}</span>
      </div>

      {offer.description && (
        <div className="detail-section">
          <h3>Description</h3>
          <p style={{ whiteSpace: 'pre-wrap' }}>{offer.description}</p>
        </div>
      )}
      {offer.required_documents && (
        <div className="detail-section">
          <h3>Required documents</h3>
          <p style={{ whiteSpace: 'pre-wrap' }}>{offer.required_documents}</p>
        </div>
      )}

      <div style={{ display: 'flex', gap: 'var(--s-2)', marginTop: 'var(--s-2)' }}>
        {enrolled ? (
          <span className="badge badge-success"><CheckCircle2 size={14} style={{ marginRight: 4 }} /> You are enrolled</span>
        ) : canEnroll ? (
          <button type="button" className="btn btn-primary" onClick={onEnroll}>
            {signedIn ? 'Enroll in this offer' : 'Sign in to enroll'}
          </button>
        ) : (
          <span className="badge badge-warning">Enrollment closed</span>
        )}
      </div>
    </div>
  );
}

function EnrollDialog({ open, offer, onClose, onEnrolled, profile }) {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) { setError(''); setBusy(false); }
  }, [open]);

  const phone = profile?.phone_number ?? '';

  async function submit() {
    setError('');
    if (!phone) { setError('Add a phone number in your profile before enrolling.'); return; }
    setBusy(true);
    try {
      const { data, error: err } = await supabase.rpc('enroll_in_job', { p_job_id: offer.id });
      if (err) throw err;
      if (data && data.ok === false) { setError(reasonMessage(data.reason)); return; }
      await onEnrolled();
    } catch (e) {
      console.error('[BLADI] enrollment failed', e);
      setError(e.message ?? 'Enrollment failed. Please try again.');
    } finally { setBusy(false); }
  }

  return (
    <Dialog
      open={open}
      onClose={busy ? () => { } : onClose}
      title={`Enroll — ${offer.title}`}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={submit} disabled={busy || !phone}>
            {busy ? <Loader2 size={16} className="spin" /> : null}
            {busy ? 'Enrolling…' : 'Confirm enrollment'}
          </button>
        </>
      }
    >
      <p className="small muted">Enrollment registers your interest. The commune will contact you at your saved phone number.</p>
      <div className="field">
        <label>Contact phone number</label>
        {phone ? (
          <div className="phone-display">
            <span>{phone}</span>
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/app/profile')}>Change</button>
          </div>
        ) : (
          <div className="alert alert-info">
            <span>No phone number in your profile. </span>
            <button type="button" className="btn btn-ghost" style={{ padding: 0, minHeight: 0, textDecoration: 'underline' }} onClick={() => navigate('/app/profile')}>Add it now</button>
          </div>
        )}
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
    </Dialog>
  );
}

function deriveState(offer) {
  const now = Date.now();
  const capAt = offer.capacity_reached_at ? new Date(offer.capacity_reached_at).getTime() : null;
  const deadline = offer.deadline ? new Date(offer.deadline).getTime() : null;
  const expires = offer.expires_at ? new Date(offer.expires_at).getTime() : null;
  if (expires != null && expires < now) return { label: 'Expired', badgeClass: 'badge-danger', enrollable: false };
  if (capAt != null || (deadline != null && deadline < now)) return { label: 'Enrollment closed', badgeClass: 'badge-warning', enrollable: false };
  return { label: 'Enrollment open', badgeClass: 'badge-success', enrollable: true };
}

function reasonMessage(reason) {
  switch (reason) {
    case 'closed': return 'This offer is no longer accepting enrollments.';
    case 'capacity': return 'Enrollment is full.';
    case 'duplicate': return 'You are already enrolled in this offer.';
    case 'expired': return 'This offer has expired.';
    case 'no_phone': return 'Add a phone number to your profile before enrolling.';
    case 'unauthenticated': return 'Please sign in first.';
    default: return 'Enrollment could not be completed.';
  }
}

function formatDate(iso) { if (!iso) return '—'; try { return DATE_FMT.format(new Date(iso)); } catch { return iso; } }
function formatDay(iso) { if (!iso) return '—'; try { return DAY_FMT.format(new Date(iso)); } catch { return iso; } }
function trim(text, max) { if (!text) return ''; return text.length <= max ? text : text.slice(0, max).trimEnd() + '…'; }
function SkeletonList() { return (<div className="post-list" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="skeleton" />)}</div>); }