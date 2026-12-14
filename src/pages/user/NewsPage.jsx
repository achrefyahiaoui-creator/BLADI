import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Newspaper, MapPin, CalendarDays, ThumbsUp, ThumbsDown, ImageIcon } from 'lucide-react';
import Dialog from '../../components/common/Dialog.jsx';
import CommuneInput from '../../components/common/CommuneInput.jsx';
import { supabase } from '../../services/supabase.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { BUCKET_REPORT_PHOTOS } from '../../config.js';

const DATE_FMT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const NEWS_BUCKET = 'report-photos';

export default function NewsPage() {
  const { user, session } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('municipal');
  const [posts, setPosts] = useState([]);
  const [reactions, setReactions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [openReportId, setOpenReportId] = useState(null);
  const [reportLightbox, setReportLightbox] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [commune, setCommune] = useState('');
  const [citizenCommune, setCitizenCommune] = useState('');
  const [reactionBusy, setReactionBusy] = useState(false);
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState('');

  // Read ?report=<uuid> from URL into openReportId on mount / URL change
  useEffect(() => {
    const rid = searchParams.get('report');
    if (rid) setOpenReportId(rid);
  }, [searchParams]);

  // Sync openReportId into ?report= so reload restores the dialog
  useEffect(() => {
    const current = searchParams.get('report');
    if (openReportId && current !== openReportId) {
      const next = new URLSearchParams(searchParams);
      next.set('report', openReportId);
      setSearchParams(next, { replace: true });
    } else if (!openReportId && current) {
      const next = new URLSearchParams(searchParams);
      next.delete('report');
      setSearchParams(next, { replace: true });
    }
  }, [openReportId, searchParams, setSearchParams]);

  const filteredCitizenReports = useMemo(() => {
    if (!citizenCommune) return reports;
    return reports.filter((r) => (r.commune ?? '') === citizenCommune);
  }, [reports, citizenCommune]);

  const activePost = useMemo(() => posts.find((p) => p.id === openId) ?? null, [posts, openId]);
  const visiblePosts = useMemo(() => {
    if (!commune) return posts;
    return posts.filter((p) => (p.commune ?? '') === commune);
  }, [posts, commune]);

  const loadNews = useCallback(async () => {
    setLoading(true);
    setError('');
    const { data, error: err } = await supabase.rpc('get_active_news');
    if (err) { setError('Could not load announcements.'); setLoading(false); return; }
    const list = data ?? [];
    setPosts(list);
    if (list.length === 0) { setReactions({}); setLoading(false); return; }
    const ids = list.map((p) => p.id);
    const { data: rx } = await supabase
      .from('news_reactions')
      .select('news_post_id, user_id, reaction_type')
      .in('news_post_id', ids);
    const map = {};
    for (const p of list) map[p.id] = { like: 0, dislike: 0, myReaction: null };
    for (const r of rx ?? []) {
      const entry = map[r.news_post_id];
      if (!entry) continue;
      if (r.reaction_type === 'like') entry.like += 1;
      if (r.reaction_type === 'dislike') entry.dislike += 1;
      if (user && r.user_id === user.id) entry.myReaction = r.reaction_type;
    }
    setReactions(map);
    setLoading(false);
  }, [user]);

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    setReportsError('');
    const { data, error: err } = await supabase.rpc('get_public_reports');
    if (err) { setReportsError('Could not load reports.'); setReportsLoading(false); return; }
    setReports(data ?? []);
    setReportsLoading(false);
  }, []);

  useEffect(() => { loadNews(); }, [loadNews]);
  useEffect(() => {
    if (tab === 'citizen' && reports.length === 0) loadReports();
  }, [tab, reports.length, loadReports]);

  async function applyReaction(postId, nextType) {
    if (!user || reactionBusy) return;
    const current = reactions[postId] ?? { like: 0, dislike: 0, myReaction: null };
    const was = current.myReaction;
    const optimistic = {
      like: current.like - (was === 'like' ? 1 : 0) + (nextType === 'like' ? 1 : 0),
      dislike: current.dislike - (was === 'dislike' ? 1 : 0) + (nextType === 'dislike' ? 1 : 0),
      myReaction: nextType
    };
    setReactions((prev) => ({ ...prev, [postId]: optimistic }));
    setReactionBusy(true);
    try {
      if (was === nextType) {
        const { error: err } = await supabase.from('news_reactions').delete()
          .eq('news_post_id', postId).eq('user_id', user.id);
        if (err) throw err;
        setReactions((prev) => ({
          ...prev,
          [postId]: {
            like: current.like - (was === 'like' ? 1 : 0),
            dislike: current.dislike - (was === 'dislike' ? 1 : 0),
            myReaction: null
          }
        }));
      } else {
        const { error: err } = await supabase.from('news_reactions').upsert(
          { news_post_id: postId, user_id: user.id, reaction_type: nextType },
          { onConflict: 'news_post_id,user_id' }
        );
        if (err) throw err;
        setReactions((prev) => ({ ...prev, [postId]: optimistic }));
      }
    } catch (e) {
      console.error('[BLADI] reaction failed', e);
      setReactions((prev) => ({ ...prev, [postId]: current }));
    } finally {
      setReactionBusy(false);
    }
  }

  return (
    <div className="page">
      <header className="feed-header">
        <h1>Béjaïa news</h1>
        <p className="muted small">Announcements and citizen reports</p>
      </header>

      <nav className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'municipal'} className={'tab' + (tab === 'municipal' ? ' active' : '')} onClick={() => setTab('municipal')}>
          announcements
        </button>
        <button role="tab" aria-selected={tab === 'citizen'} className={'tab' + (tab === 'citizen' ? ' active' : '')} onClick={() => setTab('citizen')}>
          reports
        </button>
      </nav>

      {tab === 'municipal' && (
        <>
          <div className="commune-filter">
            <label htmlFor="commune-filter" className="xs muted">Filter by commune</label>
            <CommuneInput id="commune-filter" value={commune} onChange={setCommune} placeholder="All communes — type to filter" />
            {commune && <button type="button" className="btn btn-ghost" onClick={() => setCommune('')}>Clear</button>}
          </div>

          {loading && <SkeletonList />}
          {!loading && error && <div className="alert alert-error" role="alert">{error}</div>}
          {!loading && !error && visiblePosts.length === 0 && (
            <div className="empty-state">
              <Newspaper size={28} aria-hidden="true" />
              <h3>No active announcements</h3>
            </div>
          )}
          {!loading && !error && visiblePosts.length > 0 && (
            <ul className="news-feed">
              {visiblePosts.map((post) => {
                const rx = reactions[post.id] ?? { like: 0, dislike: 0 };
                return (
                  <li key={post.id} className="news-card-item">
                    <button type="button" className="news-card" onClick={() => setOpenId(post.id)}>
                      {post.cover_photo_path ? (
                        <NewsPhoto path={post.cover_photo_path} alt="" className="news-card-img" />
                      ) : (
                        <div className="news-card-img news-card-img-placeholder" aria-hidden="true"><ImageIcon size={32} /></div>
                      )}
                      <div className="news-card-body">
                        <div className="news-card-meta">
                          {post.category && <span className="news-label">{post.category}</span>}
                          <span className="news-date">{formatDate(post.published_at)}</span>
                        </div>
                        <h2 className="news-card-title">{post.title}</h2>
                        <p className="news-card-desc">{trim(post.description, 180)}</p>
                        <div className="news-card-foot">
                          {post.affected_area && <span className="news-foot-item"><MapPin size={12} /> {post.affected_area}</span>}
                          <span className="news-foot-item"><ThumbsUp size={12} /> {rx.like}</span>
                          <span className="news-foot-item"><ThumbsDown size={12} /> {rx.dislike}</span>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {tab === 'citizen' && (
        <>
          <div className="commune-filter">
            <label htmlFor="citizen-commune-filter" className="xs muted">Filter by commune</label>
            <CommuneInput id="citizen-commune-filter" value={citizenCommune} onChange={setCitizenCommune} placeholder="All communes — type to filter" />
            {citizenCommune && <button type="button" className="btn btn-ghost" onClick={() => setCitizenCommune('')}>Clear</button>}
          </div>
          {reportsLoading && <SkeletonList />}
          {!reportsLoading && reportsError && <div className="alert alert-error" role="alert">{reportsError}</div>}
          {!reportsLoading && !reportsError && filteredCitizenReports.length === 0 && (
            <div className="empty-state">
              <Newspaper size={28} aria-hidden="true" />
              <h3>No citizen reports yet</h3>
            </div>
          )}
          {!reportsLoading && !reportsError && filteredCitizenReports.length > 0 && (
            <ul className="post-list">
              {filteredCitizenReports.map((r) => (
                <li key={r.id}>
                  <button type="button" className="post-card" onClick={() => setOpenReportId(r.id)}>
                    {Array.isArray(r.photos) && r.photos[0]?.storage_path ? (
                      <NewsPhoto path={r.photos[0].storage_path} alt="" className="post-cover" bucket={BUCKET_REPORT_PHOTOS} />
                    ) : (
                      <div className="post-cover post-cover-placeholder" aria-hidden="true"><ImageIcon size={28} /></div>
                    )}
                    <div className="post-body">
                      <div className="post-meta">
                        <span className="meta">{session && r.is_mine ? 'Your report' : (r.commune || 'Citizen report')}</span>
                        <span className="meta">{formatDate(r.submitted_at)}</span>
                        {r.status && <span className="meta">· {r.status}</span>}
                      </div>
                      <p className="post-desc">{trim(r.description, 240)}</p>
                      <div className="post-foot">
                        <span className="post-foot-item"><MapPin size={12} /> {r.latitude.toFixed(4)}, {r.longitude.toFixed(4)}</span>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Dialog open={!!activePost} onClose={() => setOpenId(null)} title={activePost?.title ?? ''}>
        {activePost && <NewsDetail kind="news" post={activePost} reactions={reactions[activePost.id]} reactionBusy={reactionBusy} onLike={() => user ? applyReaction(activePost.id, 'like') : navigate('/auth')} onDislike={() => user ? applyReaction(activePost.id, 'dislike') : navigate('/auth')} signedIn={!!user} />}
      </Dialog>

      <Dialog open={!!openReportId} onClose={() => setOpenReportId(null)} title="Report details">
        {openReportId && (() => {
          const r = reports.find((x) => x.id === openReportId);
          if (!r) return null;
          return (
            <div className="stack">
              <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{r.description}</p>
              <div className="fact-box">
                <div className="fact"><MapPin size={16} /><span>{r.latitude.toFixed(5)}, {r.longitude.toFixed(5)}</span></div>
                {r.commune && <div className="fact"><span>Commune: {r.commune}</span></div>}
                <div className="fact"><CalendarDays size={16} /><span>Submitted {formatDate(r.submitted_at)}</span></div>
                {r.status && <span className="badge">{r.status}</span>}
              </div>
              {Array.isArray(r.photos) && r.photos.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: '8px' }}>
                  {r.photos.map((p, i) => (
                    <button key={p.id ?? i} type="button" onClick={() => setReportLightbox(p.storage_path)} style={{ aspectRatio: '1 / 1', borderRadius: '8px', overflow: 'hidden', background: 'var(--surface-2)', padding: 0, border: 'none', cursor: 'zoom-in' }}>
                      <ReportPhoto path={p.storage_path} alt="Report photo" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </Dialog>

      {reportLightbox && (
        <div className="lightbox" onClick={() => setReportLightbox(null)} role="dialog" aria-label="Photo">
          <ReportPhoto path={reportLightbox} alt="Report photo" large />
          <button type="button" className="lightbox-close" onClick={() => setReportLightbox(null)} aria-label="Close">✕</button>
        </div>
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
        .feed-header .muted { font-weight: 500; }

        /* ===== Apple-style tabs ===== */
        .tabs {
          display: flex; gap: 8px;
          margin-bottom: 20px;
          padding: 4px;
          background: var(--surface-2);
          border-radius: 12px;
          width: fit-content;
        }
        .tab {
          background: transparent; border: none; cursor: pointer;
          font-family: var(--font-sans); font-size: var(--fs-sm);
          font-weight: 600; color: var(--text-muted);
          padding: 10px 18px;
          border-radius: 10px;
          transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
        }
        .tab:hover { color: var(--text); }
        .tab.active {
          background: var(--surface);
          color: var(--text);
          box-shadow: 0 1px 3px rgba(0,0,0,0.08);
        }

        /* ===== Filter ===== */
        .commune-filter {
          display: flex; align-items: center; gap: 12px;
          margin-bottom: 20px; flex-wrap: wrap;
        }
        .commune-filter > div { flex: 1; min-width: 200px; }
        .commune-filter > div input { width: 100%; }

        /* ===== News feed — One UI cards ===== */
        .news-feed {
          list-style: none; margin: 0; padding: 0;
          display: flex; flex-direction: column; gap: 16px;
        }
        .news-card-item { margin: 0; }
        .news-card {
          display: block; width: 100%; text-align: left;
          background: var(--surface);
          border: none;
          border-radius: 16px;
          overflow: hidden;
          cursor: pointer;
          font-family: inherit; color: inherit;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.03);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .news-card:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.06), 0 12px 32px rgba(0,0,0,0.05);
        }
        .news-card-img {
          width: 100%; display: block; height: auto; max-height: 60vh;
          object-fit: cover; background: var(--surface-2);
        }
        .news-card-img-placeholder {
          display: grid; place-items: center;
          color: var(--text-subtle); min-height: 200px;
          background: var(--surface-2);
        }
        .news-card-body { padding: 18px 20px 20px; }
        .news-card-meta {
          display: flex; align-items: center; gap: 10px;
          margin-bottom: 8px;
        }
        .news-label {
          font-size: 10px; font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--accent);
          background: var(--accent-soft);
          padding: 3px 8px;
          border-radius: 999px;
        }
        .news-date {
          font-size: 11px; color: var(--text-muted);
          text-transform: uppercase; letter-spacing: 0.04em;
          font-weight: 600;
        }
        .news-card-title {
          font-family: var(--font-sans);
          font-weight: 700;
          font-size: 1.125rem;
          line-height: 1.3;
          margin: 0 0 8px;
          color: var(--text);
          letter-spacing: -0.01em;
        }
        .news-card-desc {
          font-size: var(--fs-sm);
          color: var(--text-muted);
          line-height: 1.55;
          margin: 0 0 14px;
        }
        .news-card-foot {
          display: flex; gap: 16px;
          font-size: var(--fs-xs);
          color: var(--text-muted);
          font-weight: 500;
        }
        .news-foot-item { display: inline-flex; align-items: center; gap: 4px; }

        /* ===== Citizen reports (post-list) ===== */
        .post-list {
          list-style: none; margin: 0; padding: 0;
          display: flex; flex-direction: column; gap: 12px;
        }
        .post-card {
          display: block; width: 100%; text-align: left;
          background: var(--surface);
          border: none;
          border-radius: 16px;
          padding: 16px;
          cursor: pointer;
          font-family: inherit; color: inherit;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.03);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .post-card:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.06), 0 12px 32px rgba(0,0,0,0.05);
        }
        .post-cover {
          width: 100%; display: block;
          border-radius: 12px;
          height: auto; max-height: 60vh;
          object-fit: cover;
          margin-bottom: 14px;
          background: var(--surface-2);
        }
        .post-cover-placeholder {
          display: grid; place-items: center;
          color: var(--text-subtle); min-height: 180px;
        }
        .post-meta {
          display: flex; flex-wrap: wrap; gap: 10px;
          margin-bottom: 8px;
        }
        .post-desc {
          font-size: var(--fs-sm);
          color: var(--text);
          line-height: 1.5;
          margin: 0 0 10px;
        }
        .post-foot {
          display: flex; flex-wrap: wrap; gap: 14px;
          font-size: var(--fs-xs);
          color: var(--text-muted);
          font-weight: 500;
        }
        .post-foot-item { display: inline-flex; align-items: center; gap: 4px; }

        /* ===== Skeleton ===== */
        .skeleton {
          height: 180px; border-radius: 16px;
          background: linear-gradient(90deg, var(--surface-2) 25%, var(--border) 37%, var(--surface-2) 63%);
          background-size: 400% 100%;
          animation: skeleton 1.2s ease-in-out infinite;
        }
        @keyframes skeleton { 0%{background-position:100% 50%;} 100%{background-position:0 50%;} }

        /* ===== Dialog content ===== */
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
        .reaction-bar {
          display: flex; gap: 8px;
          padding-top: 14px;
          border-top: 1px solid var(--border);
        }

        /* ===== Carousel ===== */
        .carousel { position: relative; }
        .carousel-img {
          width: 100%; display: block;
          border-radius: 12px;
          height: auto; max-height: 70vh;
          object-fit: contain;
          background: var(--surface-2);
        }
        .carousel-nav {
          position: absolute; top: 50%; transform: translateY(-50%);
          background: rgba(255,255,255,0.95);
          color: var(--text);
          border: none;
          border-radius: 50%;
          width: 40px; height: 40px;
          display: grid; place-items: center;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(0,0,0,0.12);
          transition: background-color 0.15s ease;
        }
        .carousel-nav:hover { background: #fff; }
        .carousel-prev { left: 12px; }
        .carousel-next { right: 12px; }
        .carousel-dots {
          display: flex; justify-content: center; gap: 8px;
          margin-top: 12px;
        }
        .carousel-dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: var(--border);
          border: none; padding: 0; cursor: pointer;
          transition: background-color 0.15s ease;
        }
        .carousel-dot.active { background: var(--accent); }

        /* ===== Lightbox ===== */
        .lightbox {
          position: fixed; inset: 0;
          background: rgba(0,0,0,0.9);
          display: grid; place-items: center;
          z-index: 100; padding: 20px;
          cursor: zoom-out;
        }
        .lightbox-close {
          position: absolute; top: 20px; right: 20px;
          background: rgba(255,255,255,0.95);
          border: none;
          width: 44px; height: 44px;
          border-radius: 50%;
          cursor: pointer; font-size: 18px;
          color: var(--text);
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        }
        .dialog-description {
          white-space: pre-wrap;
          line-height: 1.6;
          font-size: var(--fs-md);
        }
      `}</style>
    </div>
  );
}

function NewsPhoto({ path, alt, className, bucket = NEWS_BUCKET }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    if (data?.publicUrl) setUrl(data.publicUrl);
    else setFailed(true);
  }, [path, bucket]);
  if (failed) return <div className={className + ' post-cover-placeholder'}><ImageIcon size={24} /></div>;
  if (!url) return <div className={className} style={{ background: 'var(--surface-2)' }} />;
  return <img src={url} alt={alt} className={className} />;
}

function NewsDetail({ kind, post, reactions, reactionBusy, onLike, onDislike, signedIn }) {
  const [newsLightbox, setNewsLightbox] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [idx, setIdx] = useState(0);
  const [loadingPhotos, setLoadingPhotos] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingPhotos(true);
      const { data } = await supabase.from('news_post_photos')
        .select('id, storage_path, position')
        .eq('news_post_id', post.id)
        .order('position', { ascending: true });
      if (cancelled) return;
      setPhotos(data ?? []);
      setIdx(0);
      setLoadingPhotos(false);
    })();
    return () => { cancelled = true; };
  }, [post.id]);

  const rx = reactions ?? { like: 0, dislike: 0, myReaction: null };

  return (
    <div className="stack">
      {loadingPhotos ? (
        <div className="skeleton" style={{ height: 200 }} />
      ) : photos.length > 0 ? (
        <div className="carousel">
          <button type="button" onClick={() => setNewsLightbox(photos[idx].storage_path)} style={{ padding: 0, border: 'none', cursor: 'zoom-in', display: 'block', width: '100%' }}>
            <NewsPhoto path={photos[idx].storage_path} alt={`Photo ${idx + 1}`} className="carousel-img" />
          </button>
          {photos.length > 1 && (
            <>
              <button type="button" className="carousel-nav carousel-prev" onClick={() => setIdx((i) => (i - 1 + photos.length) % photos.length)} aria-label="Previous">‹</button>
              <button type="button" className="carousel-nav carousel-next" onClick={() => setIdx((i) => (i + 1) % photos.length)} aria-label="Next">›</button>
            </>
          )}
        </div>
      ) : null}

      {newsLightbox && (
        <div className="lightbox" onClick={() => setNewsLightbox(null)} role="dialog" aria-label="Photo">
          <NewsPhoto path={newsLightbox} alt="Photo" className="carousel-img" />
          <button type="button" className="lightbox-close" onClick={() => setNewsLightbox(null)} aria-label="Close">✕</button>
        </div>
      )}

      <div className="post-meta">
        {post.category && <span className="meta">{post.category}</span>}
        <span className="meta">Published {formatDate(post.published_at)}</span>
      </div>
      <p className="dialog-description">{post.description}</p>
      <div className="fact-box">
        {post.affected_area && <div className="fact"><MapPin size={14} /><span>{post.affected_area}</span></div>}
      </div>
      {signedIn ? (
        <div className="reaction-bar">
          <button type="button" className={'btn ' + (rx.myReaction === 'like' ? 'btn-primary' : 'btn-secondary')} onClick={onLike} disabled={reactionBusy} aria-pressed={rx.myReaction === 'like'}>
            <ThumbsUp size={16} /> <span>{rx.like}</span>
          </button>
          <button type="button" className={'btn ' + (rx.myReaction === 'dislike' ? 'btn-primary' : 'btn-secondary')} onClick={onDislike} disabled={reactionBusy} aria-pressed={rx.myReaction === 'dislike'}>
            <ThumbsDown size={16} /> <span>{rx.dislike}</span>
          </button>
        </div>
      ) : (
        <div className="reaction-bar">
          <button type="button" className="btn btn-secondary" onClick={onLike}>
            <ThumbsUp size={16} /> <span>{rx.like}</span> · Sign in to react
          </button>
        </div>
      )}
    </div>
  );
}

function ReportPhoto({ path, alt, large }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    const { data } = supabase.storage.from(BUCKET_REPORT_PHOTOS).getPublicUrl(path);
    if (data?.publicUrl) setUrl(data.publicUrl);
  }, [path]);
  const style = large
    ? { maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain', borderRadius: 'var(--r-md)' }
    : { width: '100%', height: '100%', objectFit: 'cover' };
  if (!url) return <div style={large ? { width: 200, height: 200, background: 'var(--surface-2)' } : { width: '100%', height: '100%', background: 'var(--surface-2)' }} />;
  return <img src={url} alt={alt} style={style} />;
}

function SkeletonList() {
  return <div className="post-list" aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="skeleton" />)}</div>;
}

function formatDate(iso) {
  if (!iso) return '—';
  try { return DATE_FMT.format(new Date(iso)); } catch { return iso; }
}

function trim(text, max) {
  if (!text) return '';
  return text.length <= max ? text : text.slice(0, max).trimEnd() + '…';
}