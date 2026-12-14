import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, Newspaper, Camera, Trash2, Loader2, ImageIcon, X } from 'lucide-react';
import Dialog from '../../components/common/Dialog.jsx';
import CommuneInput from '../../components/common/CommuneInput.jsx';
import { supabase } from '../../services/supabase.js';
import { generateUUID } from '../../utils/uuid.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { BUCKET_REPORT_PHOTOS, NEWS_LIFETIME_DAYS, REPORT_PHOTO_MIME, REPORT_PHOTO_MAX_BYTES } from '../../config.js';

const DATE_FMT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function MunicipalNews() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [composing, setComposing] = useState(false);
  const [openId, setOpenId] = useState(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    const { data, error: err } = await supabase
      .from('news_posts')
      .select('id, title, description, commune, published_at, expires_at, created_by, news_post_photos(id, storage_path, position)')
      .order('published_at', { ascending: false });
    if (err) { setError('Could not load posts.'); setLoading(false); return; }
    setPosts(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { loadPosts(); }, [loadPosts]);

  const openPost = posts.find((p) => p.id === openId) ?? null;

  return (
    <div className="page">
      <header className="feed-header">
        <div>
          <h1>Municipal news</h1>
          <p className="muted small">Shared by all communes · visible to all citizens</p>
        </div>
        <div className="row">
          
          <button type="button" className="btn btn-primary" onClick={() => setComposing(true)}>
            <Plus size={16} /><span>New post</span>
          </button>
        </div>
      </header>

      {loading && <div className="post-list">{[0,1,2].map(i => <div key={i} className="skeleton" style={{height: 90}} />)}</div>}
      {!loading && error && <div className="alert alert-error" role="alert">{error}</div>}
      {!loading && !error && posts.length === 0 && (
        <div className="empty-state">
          <Newspaper size={28} aria-hidden="true" />
          <h3>No announcements yet</h3>
          <p className="small">Publish an announcement to notify all citizens of the wilaya.</p>
        </div>
      )}

      {!loading && !error && posts.length > 0 && (
        <ul className="post-list">
          {posts.map((p, idx) => (
            <li key={p.id}>
              <button
                type="button"
                className={'post-card' + (idx === 0 ? ' lead' : '')}
                onClick={() => setOpenId(p.id)}
              >
                <div className="post-body">
                  <div className="post-meta">
                    <span className="meta">{formatDate(p.published_at)}</span>
                    {p.commune && <span className="meta">· {p.commune}</span>}
                    <span className="meta">· expires {formatDate(p.expires_at)}</span>
                  </div>
                  <h2 className="post-title">{p.title}</h2>
                  <p className="post-desc">{(p.description ?? '').slice(0, 200)}</p>
                  <div className="post-foot">
                    <span className="post-foot-item">{p.news_post_photos?.length ?? 0} photo(s)</span>
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!openPost} onClose={() => setOpenId(null)} title={openPost?.title ?? ''}>
        {openPost && <PostDetail post={openPost} currentUserId={user.id} onDeleted={async () => { setOpenId(null); await loadPosts(); }} />}
      </Dialog>

      <ComposeDialog
        open={composing}
        userId={user.id}
        onClose={() => setComposing(false)}
        onCreated={async () => { setComposing(false); await loadPosts(); }}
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

function PostDetail({ post, currentUserId, onDeleted }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canDelete = post.created_by === currentUserId;

  async function handleDelete() {
    setBusy(true);
    setError('');
    try {
      const paths = (post.news_post_photos ?? []).map((p) => p.storage_path).filter(Boolean);
      if (paths.length > 0) {
        await supabase.storage.from(BUCKET_REPORT_PHOTOS).remove(paths);
      }
      const { error: err } = await supabase.from('news_posts').delete().eq('id', post.id);
      if (err) throw err;
      onDeleted && onDeleted();
    } catch (e) {
      console.error('[BLADI] delete post failed', e);
      setError(e.message ?? 'Could not delete.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="post-meta">
        <span className="meta">{formatDate(post.published_at)}</span>
        {post.commune && <span className="meta">· {post.commune}</span>}
      </div>
      <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{post.description}</p>
      {post.news_post_photos?.length > 0 && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(140px, 1fr))', gap:'8px' }}>
          {post.news_post_photos.map((p) => (
            <div key={p.id} style={{ aspectRatio:'1/1', borderRadius:'8px', overflow:'hidden', background:'var(--surface-2)' }}>
              <Photo path={p.storage_path} />
            </div>
          ))}
        </div>
      )}

      {canDelete && (
        <>
          <hr style={{ border:'none', borderTop:'1px solid var(--border)', margin:'var(--s-4) 0' }} />
          {!confirm ? (
            <button type="button" className="btn btn-secondary" onClick={() => setConfirm(true)} disabled={busy}>
              Delete this post
            </button>
          ) : (
            <div className="stack" style={{ gap:'var(--s-2)' }}>
              <p className="small">Delete this announcement permanently?</p>
              <div className="row" style={{ justifyContent:'flex-end', gap:'var(--s-2)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setConfirm(false)} disabled={busy}>Cancel</button>
                <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={busy}>
                  {busy ? <Loader2 size={14} className="spin" /> : null} Delete
                </button>
              </div>
            </div>
          )}
          {error && <div className="alert alert-error" role="alert">{error}</div>}
        </>
      )}
    </div>
  );
}

function ComposeDialog({ open, userId, onClose, onCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [commune, setCommune] = useState('');
  const [photos, setPhotos] = useState([]); // { file, previewUrl }
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [fileInput, setFileInput] = useState(null);

  useEffect(() => {
    if (!open) {
      setTitle(''); setDescription(''); setCommune('');
      setPhotos((prev) => { prev.forEach((p) => URL.revokeObjectURL(p.previewUrl)); return []; });
      setError(''); setBusy(false);
    }
  }, [open]);

  function pickPhotos(e) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    setError('');
    const next = [...photos];
    for (const file of files) {
      if (!REPORT_PHOTO_MIME.includes(file.type)) { setError('Only JPEG/PNG/WebP allowed.'); continue; }
      if (file.size > REPORT_PHOTO_MAX_BYTES) { setError('Each photo must be ≤ 5 MB.'); continue; }
      next.push({ file, previewUrl: URL.createObjectURL(file) });
    }
    setPhotos(next);
  }

  function removePhoto(i) {
    setPhotos((prev) => {
      const copy = [...prev];
      URL.revokeObjectURL(copy[i].previewUrl);
      copy.splice(i, 1);
      return copy;
    });
  }

  async function submit() {
    setError('');
    if (!title.trim()) { setError('Title is required.'); return; }
    if (!description.trim() || description.trim().length < 10) { setError('Description must be at least 10 characters.'); return; }

    setBusy(true);
    const uploadedPaths = [];
    try {
      const now = new Date();
      const expires = new Date(now.getTime() + NEWS_LIFETIME_DAYS * 24 * 60 * 60 * 1000);
      const { data: postData, error: postErr } = await supabase
        .from('news_posts')
        .insert({
          title: title.trim(),
          description: description.trim(),
          commune: commune.trim() || null,
          published_at: now.toISOString(),
          expires_at: expires.toISOString(),
          created_by: userId
        })
        .select('id')
        .single();
      if (postErr) throw postErr;

      const postId = postData.id;

      for (const p of photos) {
        const ext = p.file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
        const path = userId + '/' + generateUUID() + '.' + ext;
        const { error: upErr } = await supabase.storage
          .from(BUCKET_REPORT_PHOTOS)
          .upload(path, p.file, { contentType: p.file.type });
        if (upErr) throw upErr;
        uploadedPaths.push(path);
      }

      for (let i = 0; i < uploadedPaths.length; i++) {
        const { error: linkErr } = await supabase
          .from('news_post_photos')
          .insert({ news_post_id: postId, storage_path: uploadedPaths[i], position: i });
        if (linkErr) throw linkErr;
      }

      await onCreated();
    } catch (e) {
      console.error('[BLADI] publish failed', e);
      setError(e.message ?? 'Could not publish.');
      if (uploadedPaths.length > 0) {
        await supabase.storage.from(BUCKET_REPORT_PHOTOS).remove(uploadedPaths);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={busy ? () => {} : onClose}
      title="New announcement"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={submit} disabled={busy}>
            {busy ? <Loader2 size={16} className="spin" /> : null}
            {busy ? 'Publishing…' : 'Publish'}
          </button>
        </>
      }
    >
      <div className="field">
        <label htmlFor="post-title">Title *</label>
        <input id="post-title" value={title} onChange={(e) => setTitle(e.target.value)} disabled={busy} />
      </div>
      <div className="field">
        <label htmlFor="post-desc">Description *</label>
        <textarea id="post-desc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} disabled={busy} />
      </div>
      <div className="field">
        <label htmlFor="post-commune">Commune (optional)</label>
        <CommuneInput id="post-commune" value={commune} onChange={setCommune} placeholder="Leave empty for wilaya-wide" disabled={busy} />
      </div>
      <div className="field">
        <label>Photos</label>
        <div className="photo-grid">
          {photos.map((p, i) => (
            <div key={p.previewUrl} style={{ position:'relative', aspectRatio:'1/1', borderRadius:'8px', overflow:'hidden', background:'var(--surface-2)' }}>
              <img src={p.previewUrl} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
              <button type="button" className="photo-tile-remove" onClick={() => removePhoto(i)} disabled={busy}><X size={12} /></button>
            </div>
          ))}
          <button type="button" className="photo-upload" onClick={() => fileInput?.click()} disabled={busy}>
            <Camera size={20} /><span>Add</span>
          </button>
        </div>
        <input ref={setFileInput} type="file" accept={REPORT_PHOTO_MIME.join(',')} multiple hidden onChange={pickPhotos} />
        <span className="hint">JPEG/PNG/WebP · max 5 MB each</span>
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
    </Dialog>
  );
}

function Photo({ path }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.storage.from(BUCKET_REPORT_PHOTOS).createSignedUrl(path, 300);
      if (cancelled || !data) return;
      const raw = data.signedUrl ?? data.signedURL;
      if (!raw) return;
      setUrl(raw.startsWith('http') ? raw : 'https://zoyktfpvuqhkjruaelac.supabase.co/storage/v1' + raw);
    })();
    return () => { cancelled = true; };
  }, [path]);
  if (!url) return <div style={{width:'100%',height:'100%',background:'var(--surface-2)'}} />;
  return <img src={url} alt="" />;
}

function formatDate(iso) {
  if (!iso) return '—';
  try { return DATE_FMT.format(new Date(iso)); } catch { return iso; }
}