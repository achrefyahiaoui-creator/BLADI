import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut, Trash2, Save, ShieldCheck, AlertTriangle, Loader2,
  CheckCircle2, Camera, X
} from 'lucide-react';
import Dialog from '../../components/common/Dialog.jsx';
import { supabase } from '../../services/supabase.js';
import { generateUUID } from '../../utils/uuid.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { BUCKET_IDENTITY_DOCS, ALGERIAN_PHONE_REGEX } from '../../config.js';

const AVATAR_BUCKET = 'avatars';
const AVATAR_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const AVATAR_MAX = 3 * 1024 * 1024;
const ID_MIME = ['image/jpeg', 'image/png'];
const ID_MAX = 5 * 1024 * 1024;

const ID_TYPES = [
  { value: 'national_id', label: 'National identity card' },
  { value: 'passport', label: 'Passport' },
  { value: 'drivers_license', label: "Driver's license" }
];

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile, signOut } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
  const [idType, setIdType] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [idPhotoPath, setIdPhotoPath] = useState('');
  const [avatarPath, setAvatarPath] = useState('');

  const [loadingId, setLoadingId] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [avatarPreview, setAvatarPreview] = useState(null);

  const [idPhotoUploading, setIdPhotoUploading] = useState(false);
  const [idPhotoError, setIdPhotoError] = useState('');
  const [idPhotoPreview, setIdPhotoPreview] = useState(null);

  const avatarInputRef = useRef(null);
  const idInputRef = useRef(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!user) return;
    setFirstName(profile?.first_name ?? '');
    setLastName(profile?.last_name ?? '');
    setDob(profile?.date_of_birth ?? '');
    setPhone(profile?.phone_number ?? '');
    setAvatarPath(profile?.avatar_path ?? '');
    let cancelled = false;
    (async () => {
      const { data, error: err } = await supabase
        .from('private_identities')
        .select('identity_document_type, identity_document_number, identity_document_photo_path')
        .eq('user_id', user.id)
        .maybeSingle();
      if (cancelled) return;
      if (err) console.error('[BLADI] identity load', err);
      setIdType(data?.identity_document_type ?? '');
      setIdNumber(data?.identity_document_number ?? '');
      setIdPhotoPath(data?.identity_document_photo_path ?? '');
      setLoadingId(false);
    })();
    return () => { cancelled = true; };
  }, [user, profile]);

  useEffect(() => {
    let cancelled = false;
    setAvatarPreview(null);
    if (!avatarPath) return;
    (async () => {
      const { data } = await supabase.storage.from(AVATAR_BUCKET).createSignedUrl(avatarPath, 600);
      if (!cancelled && data) { const raw = data.signedUrl ?? data.signedURL; setAvatarPreview(raw?.startsWith('http') ? raw : ('https://zoyktfpvuqhkjruaelac.supabase.co/storage/v1' + raw)); }
    })();
    return () => { cancelled = true; };
  }, [avatarPath]);

  useEffect(() => {
    let cancelled = false;
    setIdPhotoPreview(null);
    if (!idPhotoPath) return;
    (async () => {
      const { data } = await supabase.storage.from(BUCKET_IDENTITY_DOCS).createSignedUrl(idPhotoPath, 600);
      if (!cancelled && data) { const raw = data.signedUrl ?? data.signedURL; setIdPhotoPreview(raw?.startsWith('http') ? raw : ('https://zoyktfpvuqhkjruaelac.supabase.co/storage/v1' + raw)); }
    })();
    return () => { cancelled = true; };
  }, [idPhotoPath]);

  async function uploadAvatar(file) {
    setAvatarError('');
    if (!AVATAR_MIME.includes(file.type)) { setAvatarError('JPEG, PNG or WebP only.'); return; }
    if (file.size > AVATAR_MAX) { setAvatarError('Max 3 MB.'); return; }
    setAvatarUploading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
      const path = `${user.id}/${generateUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from(AVATAR_BUCKET).upload(path, file, { contentType: file.type });
      if (upErr) throw upErr;
      const { error: pErr } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', user.id);
      if (pErr) throw pErr;
      if (avatarPath && avatarPath !== path) await supabase.storage.from(AVATAR_BUCKET).remove([avatarPath]);
      setAvatarPath(path);
      await refreshProfile();
    } catch (e) {
      setAvatarError(e.message ?? 'Upload failed.');
    } finally { setAvatarUploading(false); }
  }

  async function uploadIdPhoto(file) {
    setIdPhotoError('');
    if (!ID_MIME.includes(file.type)) { setIdPhotoError('JPEG or PNG only.'); return; }
    if (file.size > ID_MAX) { setIdPhotoError('Max 5 MB.'); return; }
    setIdPhotoUploading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
      const path = `${user.id}/${generateUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from(BUCKET_IDENTITY_DOCS).upload(path, file, { contentType: file.type });
      if (upErr) throw upErr;
      const { error: iErr } = await supabase.from('private_identities').upsert({
        user_id: user.id,
        identity_document_type: idType || null,
        identity_document_number: idNumber || null,
        identity_document_photo_path: path
      }, { onConflict: 'user_id' });
      if (iErr) throw iErr;
      if (idPhotoPath && idPhotoPath !== path) await supabase.storage.from(BUCKET_IDENTITY_DOCS).remove([idPhotoPath]);
      setIdPhotoPath(path);
      await supabase.rpc('recompute_profile_completed');
      await refreshProfile();
    } catch (e) {
      setIdPhotoError(e.message ?? 'Upload failed.');
    } finally { setIdPhotoUploading(false); }
  }

  function onAvatarPicked(e) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (f) uploadAvatar(f);
  }
  function onIdPicked(e) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (f) uploadIdPhoto(f);
  }

  async function save() {
    setError(''); setSuccess('');
    if (!firstName.trim() || !lastName.trim()) { setError('First and last name are required.'); return; }
    if (!dob) { setError('Date of birth is required.'); return; }
    if (!phone.trim()) { setError('Phone number is required to enroll in job offers.'); return; }
    if (!ALGERIAN_PHONE_REGEX.test(phone.trim())) {
      setError('Enter a valid Algerian mobile number (+213 or 0, then 5/6/7 and 8 digits).');
      return;
    }
    if (!idType || !idNumber.trim()) { setError('Identity document type and number are required.'); return; }
    if (!idPhotoPath) { setError('Please upload a photo of your identity document.'); return; }

    setSaving(true);
    try {
      const { error: pErr } = await supabase.from('profiles').upsert({
        id: user.id,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        date_of_birth: dob,
        phone_number: phone.trim()
      }, { onConflict: 'id' });
      if (pErr) throw pErr;

      const { error: iErr } = await supabase.from('private_identities').upsert({
        user_id: user.id,
        identity_document_type: idType,
        identity_document_number: idNumber.trim(),
        identity_document_photo_path: idPhotoPath
      }, { onConflict: 'user_id' });
      if (iErr) throw iErr;

      await supabase.rpc('recompute_profile_completed');
      await refreshProfile();
      setSuccess('Profile saved.');
    } catch (e) {
      setError(e.message ?? 'Could not save your profile.');
    } finally { setSaving(false); }
  }

  async function handleSignOut() {
    await signOut();
    navigate('/app/news', { replace: true });
  }

  async function confirmDelete() {
    setDeleteError('');
    if (deleteConfirmText !== 'DELETE') { setDeleteError('Type DELETE exactly.'); return; }
    setDeleting(true);
    try {
      const { data, error: err } = await supabase.rpc('request_account_deletion');
      if (err) throw err;
      if (data && data.ok === false) { setDeleteError(data.reason ?? 'Failed.'); return; }
      await signOut();
      navigate('/app/news', { replace: true });
    } catch (e) {
      setDeleteError(e.message ?? 'Deletion failed.');
    } finally { setDeleting(false); }
  }

  const completed = !!profile?.profile_completed;

  return (
    <div className="page">
      <header className="feed-header">
        <div>
          <h1>My profile</h1>
          <p className="muted small">
            {user?.email} ·{' '}
            {completed ? (
              <span style={{ color: 'var(--success)' }}>
                <CheckCircle2 size={12} style={{ verticalAlign: -1, marginRight: 2 }} />
                Profile complete
              </span>
            ) : (
              <span style={{ color: 'var(--warning)' }}>
                <AlertTriangle size={12} style={{ verticalAlign: -1, marginRight: 2 }} />
                Profile incomplete
              </span>
            )}
          </p>
        </div>
      </header>

      <section className="card stack" aria-labelledby="avatar-title">
        <h2 id="avatar-title" className="section-title">Profile picture</h2>
        <div className="avatar-row">
          <div className="avatar-big">
            {avatarPreview ? (
              <img src={avatarPreview} alt="Avatar" />
            ) : (
              <span className="avatar-initials">{initials(firstName, lastName) || '?'}</span>
            )}
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={() => avatarInputRef.current?.click()} disabled={avatarUploading}>
              {avatarUploading ? <Loader2 size={14} className="spin" /> : <Camera size={14} />}
              {avatarUploading ? 'Uploading…' : 'Change picture'}
            </button>
            <span className="hint">JPEG, PNG, or WebP · max 3 MB.</span>
            {avatarError && <span className="error-text">{avatarError}</span>}
          </div>
          <input ref={avatarInputRef} type="file" accept={AVATAR_MIME.join(',')} hidden onChange={onAvatarPicked} />
        </div>
      </section>

      <section className="card stack" aria-labelledby="personal-info">
        <h2 id="personal-info" className="section-title">Personal information</h2>
        <div className="two-col">
          <div className="field">
            <label htmlFor="firstName">First name *</label>
            <input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} disabled={saving} autoComplete="given-name" />
          </div>
          <div className="field">
            <label htmlFor="lastName">Last name *</label>
            <input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} disabled={saving} autoComplete="family-name" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="dob">Date of birth *</label>
          <input id="dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} disabled={saving} max={new Date().toISOString().slice(0, 10)} />
        </div>
        <div className="field">
          <label htmlFor="phone">Mobile phone number *</label>
          <input id="phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value.trim())} disabled={saving} placeholder="+213... or 0..." />
          <span className="hint">Used to contact you about job enrollment. Not shown publicly.</span>
        </div>
      </section>

      <section className="card stack" aria-labelledby="identity-section">
        <div className="between">
          <h2 id="identity-section" className="section-title">Identity document *</h2>
          <span className="badge"><ShieldCheck size={12} style={{ marginRight: 4 }} />Private</span>
        </div>
        <p className="muted xs">
          Identity information is stored privately. For this prototype, use fictional test data — do not upload a real identity document.
        </p>
        <div className="two-col">
          <div className="field">
            <label htmlFor="idType">Document type</label>
            <select id="idType" value={idType} onChange={(e) => setIdType(e.target.value)} disabled={saving || loadingId}>
              <option value="">— Select —</option>
              {ID_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="idNumber">Document number</label>
            <input id="idNumber" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} disabled={saving || loadingId} placeholder="e.g. TEST-0000000" />
          </div>
        </div>
        <div className="field">
          <label>Document photo *</label>
          <div className="id-photo-row">
            {idPhotoPreview ? (
              <div className="id-photo-preview">
                <img src={idPhotoPreview} alt="Identity document" />
                <button type="button" className="btn btn-ghost id-photo-remove" onClick={() => { setIdPhotoPath(''); setIdPhotoPreview(null); }} aria-label="Remove">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button type="button" className="id-photo-placeholder" onClick={() => idInputRef.current?.click()} disabled={idPhotoUploading}>
                {idPhotoUploading ? <Loader2 size={18} className="spin" /> : <Camera size={18} />}
                <span>{idPhotoUploading ? 'Uploading…' : 'Upload photo'}</span>
              </button>
            )}
            <input ref={idInputRef} type="file" accept={ID_MIME.join(',')} hidden onChange={onIdPicked} />
          </div>
          <span className="hint">JPEG or PNG · max 5 MB.</span>
          {idPhotoError && <span className="error-text">{idPhotoError}</span>}
        </div>
      </section>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {success && <div className="alert alert-success" role="status">{success}</div>}

      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn btn-primary" onClick={save} disabled={saving || loadingId}>
          {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </div>

      <hr className="divider" />

      <section className="stack">
        <button className="btn btn-secondary" onClick={handleSignOut}><LogOut size={16} /> Sign out</button>
        <button className="btn btn-danger" onClick={() => setDeleteOpen(true)}><Trash2 size={16} /> Delete my account</button>
      </section>

      <Dialog
        open={deleteOpen}
        onClose={deleting ? () => {} : () => { setDeleteOpen(false); setDeleteConfirmText(''); setDeleteError(''); }}
        title="Delete account"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => { setDeleteOpen(false); setDeleteConfirmText(''); setDeleteError(''); }} disabled={deleting}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={confirmDelete} disabled={deleting || deleteConfirmText !== 'DELETE'}>
              {deleting ? <Loader2 size={16} className="spin" /> : null}
              {deleting ? 'Deleting…' : 'Delete my account'}
            </button>
          </>
        }
      >
        <div className="alert alert-error">
          <strong>This action cannot be undone.</strong> Your account will be anonymized. Reports and enrollments are retained.
        </div>
        <p className="small">Type <code>DELETE</code> to confirm.</p>
        <div className="field">
          <input value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} disabled={deleting} placeholder="DELETE" aria-label="Type DELETE" />
        </div>
        {deleteError && <div className="alert alert-error" role="alert">{deleteError}</div>}
      </Dialog>

      <style>{`
        .section-title { font-size: var(--fs-lg); }
        .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: var(--s-3); }
        @media (max-width: 640px) { .two-col { grid-template-columns: 1fr; } }
        .divider { border: none; border-top: 1px solid var(--border); margin: var(--s-5) 0; }
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .avatar-row { display: flex; align-items: center; gap: var(--s-4); flex-wrap: wrap; }
        .avatar-big { width: 72px; height: 72px; border-radius: 50%; overflow: hidden; background: var(--surface-2); display: grid; place-items: center; color: var(--text-muted); font-family: var(--font-serif); font-size: 22px; font-weight: 600; flex-shrink: 0; }
        .avatar-big img { width: 100%; height: 100%; object-fit: cover; }
        .avatar-initials { color: var(--accent); }
        .id-photo-row { display: flex; align-items: center; gap: var(--s-3); flex-wrap: wrap; }
        .id-photo-preview { position: relative; width: 120px; height: 76px; border-radius: var(--r-md); overflow: hidden; border: 1px solid var(--border); background: var(--surface-2); }
        .id-photo-preview img { width: 100%; height: 100%; object-fit: cover; }
        .id-photo-remove { position: absolute; top: 4px; right: 4px; background: rgba(255,255,255,0.9); border-radius: 50%; width: 24px; height: 24px; padding: 0; display: grid; place-items: center; color: var(--danger); }
        .id-photo-placeholder { width: 120px; height: 76px; border: 1px dashed var(--border-strong); border-radius: var(--r-md); background: transparent; color: var(--text-muted); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; font-size: var(--fs-xs); cursor: pointer; }
        .id-photo-placeholder:hover { color: var(--text); border-color: var(--text); }
      `}</style>
    </div>
  );
}

function initials(first, last) {
  const f = (first ?? '').trim();
  const l = (last ?? '').trim();
  const a = f ? f[0].toUpperCase() : '';
  const b = l ? l[0].toUpperCase() : '';
  return a + b;
}