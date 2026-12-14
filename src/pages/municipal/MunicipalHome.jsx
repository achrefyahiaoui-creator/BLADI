import { useCallback, useEffect, useState } from 'react';
import { Flag, Briefcase, Newspaper, Users, Clock, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../../services/supabase.js';
import { useAuth } from '../../hooks/useAuth.jsx';

const DATE_FMT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function MunicipalHome() {
  const { user } = useAuth();
  const [commune, setCommune] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pendingReports: 0,
    totalReports: 0,
    activeOffers: 0,
    totalEnrollments: 0,
    recentReports: [],
    recentNews: []
  });

  const load = useCallback(async () => {
    setLoading(true);

    const { data: role } = await supabase.from('user_roles').select('commune').eq('user_id', user.id).maybeSingle();
    const c = role?.commune ?? null;
    setCommune(c);
    if (!c) { setLoading(false); return; }

    const [{ data: reports }, { data: offers }, { data: news }] = await Promise.all([
      supabase.from('reports').select('id, description, status, submitted_at, commune')
        .eq('commune', c).order('submitted_at', { ascending: false }).limit(50),
      supabase.from('job_offers').select('id, title, max_enrollments').eq('commune', c),
      supabase.from('news_posts').select('id, title, published_at, created_by')
        .order('published_at', { ascending: false }).limit(3)
    ]);

    const offerIds = (offers ?? []).map((o) => o.id);
    let enrollments = [];
    if (offerIds.length > 0) {
      const { data: enr } = await supabase.from('job_enrollments').select('id').in('job_offer_id', offerIds);
      enrollments = enr ?? [];
    }

    const pendingReports = (reports ?? []).filter(r => r.status === 'pending').length;

    setStats({
      pendingReports,
      totalReports: (reports ?? []).length,
      activeOffers: (offers ?? []).length,
      totalEnrollments: enrollments.length,
      recentReports: (reports ?? []).slice(0, 3),
      recentNews: news ?? []
    });
    setLoading(false);
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  if (!commune) {
    return <div className="page"><div className="empty-state"><h3>No commune assigned</h3></div></div>;
  }

  return (
    <div className="dashboard">
      <header className="dash-header">
        <h1>Dashboard — {commune}</h1>
        <p className="muted small">Overview of your commune's activity</p>
      </header>

      {loading ? (
        <div className="dash-grid">
          {[0, 1, 2, 3].map(i => <div key={i} className="dash-card skeleton" />)}
        </div>
      ) : (
        <>
          <div className="dash-grid">
            <Link to="/municipal/reports" className="dash-card">
              <Flag size={20} />
              <div className="dash-num">{stats.pendingReports}</div>
              <div className="dash-label">Pending reports</div>
              <div className="dash-sub">{stats.totalReports} total in {commune}</div>
            </Link>

            <Link to="/municipal/jobs" className="dash-card">
              <Briefcase size={20} />
              <div className="dash-num">{stats.activeOffers}</div>
              <div className="dash-label">Job offers</div>
              <div className="dash-sub">Active in your commune</div>
            </Link>

            <Link to="/municipal/enrollments" className="dash-card">
              <Users size={20} />
              <div className="dash-num">{stats.totalEnrollments}</div>
              <div className="dash-label">Enrollments</div>
              <div className="dash-sub">Across all your offers</div>
            </Link>

            <Link to="/municipal/news" className="dash-card">
              <Newspaper size={20} />
              <div className="dash-num">{stats.recentNews.length}</div>
              <div className="dash-label">Recent news</div>
              <div className="dash-sub">Last 3 posts</div>
            </Link>
          </div>

          <section className="dash-section">
            <div className="dash-section-head">
              <h2>Recent reports</h2>
              <Link to="/municipal/reports" className="dash-link">View all <ChevronRight size={14} /></Link>
            </div>
            {stats.recentReports.length === 0 ? (
              <p className="muted small">No reports yet in {commune}.</p>
            ) : (
              <ul className="dash-list">
                {stats.recentReports.map((r) => (
                  <li key={r.id} className="dash-item">
                    <div className="dash-item-title">{r.description?.slice(0, 100)}</div>
                    <div className="dash-item-meta">
                      <Clock size={12} /> {formatDate(r.submitted_at)} · {r.status}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="dash-section">
            <div className="dash-section-head">
              <h2>Recent announcements</h2>
              <Link to="/municipal/news" className="dash-link">View all <ChevronRight size={14} /></Link>
            </div>
            {stats.recentNews.length === 0 ? (
              <p className="muted small">No announcements yet.</p>
            ) : (
              <ul className="dash-list">
                {stats.recentNews.map((n) => (
                  <li key={n.id} className="dash-item">
                    <div className="dash-item-title">{n.title}</div>
                    <div className="dash-item-meta">
                      <Clock size={12} /> {formatDate(n.published_at)}
                      {n.created_by === user.id && <span className="dash-you">· you</span>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <style>{`
        .dashboard {
          max-width: 1100px;
          margin: 0 auto;
          padding: 32px 24px 64px;
          font-family: var(--font-sans);
        }
        .dash-header {
          margin-bottom: 32px;
        }
        .dash-header h1 {
          font-family: var(--font-serif);
          font-size: clamp(1.6rem, 3vw, 2.2rem);
          font-weight: 700;
          letter-spacing: -0.02em;
          color: var(--text);
          margin: 0 0 6px;
        }
        .dash-header .muted {
          color: var(--text-muted);
          font-size: 0.92rem;
        }
        .dash-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 40px;
        }
        @media (max-width: 900px) {
          .dash-grid { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 480px) {
          .dash-grid { grid-template-columns: 1fr; }
        }
        .dash-card {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 22px 22px 20px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 16px;
          text-decoration: none;
          color: var(--text);
          transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04);
        }
        .dash-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.06);
          border-color: var(--accent);
        }
        .dash-card svg {
          color: var(--accent);
          margin-bottom: 4px;
        }
        .dash-num {
          font-family: var(--font-serif);
          font-size: 2.2rem;
          font-weight: 700;
          line-height: 1;
          color: var(--text);
          letter-spacing: -0.02em;
        }
        .dash-label {
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: var(--text-muted);
        }
        .dash-sub {
          font-size: 0.8rem;
          color: var(--text-muted);
          margin-top: 4px;
        }
        .dash-section {
          margin-top: 32px;
        }
        .dash-section-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 16px;
          padding-bottom: 10px;
          border-bottom: 1px solid var(--border);
        }
        .dash-section-head h2 {
          font-family: var(--font-serif);
          font-size: 1.25rem;
          font-weight: 700;
          letter-spacing: -0.01em;
          color: var(--text);
          margin: 0;
        }
        .dash-link {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 0.82rem;
          font-weight: 600;
          color: var(--accent);
          text-decoration: none;
          transition: color 0.15s;
        }
        .dash-link:hover { color: var(--accent-hover); }
        .dash-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .dash-item {
          padding: 14px 16px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 12px;
          transition: border-color 0.15s;
        }
        .dash-item:hover { border-color: var(--accent); }
        .dash-item-title {
          font-family: var(--font-sans);
          font-size: 0.95rem;
          font-weight: 600;
          color: var(--text);
          margin-bottom: 6px;
          line-height: 1.4;
        }
        .dash-item-meta {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.78rem;
          color: var(--text-muted);
          font-weight: 500;
        }
        .dash-you {
          color: var(--accent);
          font-weight: 700;
        }
        @media (max-width: 640px) {
          .dashboard { padding: 20px 16px 48px; }
          .dash-num { font-size: 1.8rem; }
          .dash-card { padding: 18px; }
        }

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