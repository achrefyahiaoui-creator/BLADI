import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Newspaper, Flag, Briefcase, LogOut, User as UserIcon, Lock, Bell, Phone, AlertTriangle, Mail } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../services/supabase.js';
import { useAuth } from '../hooks/useAuth.jsx';

const NAV = [
  { to: '/app/news', label: 'News', Icon: Newspaper },
  { to: '/app/jobs', label: 'Jobs', Icon: Briefcase },
  { to: '/app/reports', label: 'Reports', Icon: Flag, locked: true }
];

const AVATAR_BUCKET = 'avatars';

export default function UserLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const signedIn = !!user;

  useEffect(() => {
    const saved = sessionStorage.getItem('scroll-' + location.pathname);
    if (saved) window.scrollTo(0, Number(saved));
    else window.scrollTo(0, 0);
    function onHide() {
      if (document.visibilityState === 'hidden') {
        sessionStorage.setItem('scroll-' + location.pathname, String(window.scrollY));
      }
    }
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [location.pathname]);

  useEffect(() => {
    let cancelled = false;
    setAvatarUrl(null);
    if (!profile?.avatar_path) return;
    (async () => {
      const { data } = await supabase.storage
        .from(AVATAR_BUCKET)
        .createSignedUrl(profile.avatar_path, 600);
      if (!cancelled && data) setAvatarUrl(data.signedUrl ?? data.signedURL);
    })();
    return () => { cancelled = true; };
  }, [profile?.avatar_path, profile?.updated_at]);

  useEffect(() => {
    if (!user) { setNotifications([]); return; }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from('notifications')
        .select('id, type, title, body, read, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);
      if (!cancelled) setNotifications(data ?? []);
    })();
    return () => { cancelled = true; };
  }, [user]);


  // Close notifications dropdown on outside click
  useEffect(() => {
    if (!notifOpen) return;
    function onKey(e) { if (e.key === 'Escape') setNotifOpen(false); }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, [notifOpen]);
  useEffect(() => {
    if (!menuOpen) return;
    function onKey(e) { if (e.key === 'Escape') setMenuOpen(false); }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  async function markNotificationsRead() {
    if (!user) return;
    const unread = notifications.filter(n => !n.read).map(n => n.id);
    if (unread.length === 0) return;
    await supabase.from('notifications').update({ read: true }).in('id', unread);
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }

  async function deleteNotification(id) {
    await supabase.from('notifications').delete().eq('id', id);
    setNotifications(prev => prev.filter(n => n.id !== id));
  }

  async function handleSignOut() {
    setMenuOpen(false);
    await signOut();
    navigate('/app/news', { replace: true });
  }

  const initials = getInitials(profile?.first_name, profile?.last_name);
  const displayName =
    (profile?.first_name && profile?.last_name
      ? `${profile.first_name} ${profile.last_name}`
      : null) ?? user?.email ?? 'Account';
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <>
      <div className="app-shell">
        <header className="masthead">
          <div className="masthead-inner">
            {(notifOpen || menuOpen) && (<div className="masthead-backdrop" onClick={() => { setNotifOpen(false); setMenuOpen(false); }} />)}
            <button
              type="button"
              className="masthead-brand masthead-brand-link"
              aria-label="BLADI — go to News"
              onClick={() => {
                if (window.location.pathname === '/app/news') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                  navigate('/app/news');
                }
              }}
            >
              <div className="masthead-logo">
                <div className="masthead-tifinagh">ⵜⴰⵎⵓⵔⵜ ⵉⵏⵓ</div>
                <div className="masthead-wordmark" style={{ color: '#a83232' }}>BLADI</div>
              </div>
              <div className="masthead-kicker">Ansuf yiswen ɣer vgayeth</div>
            </button>

            <div className="masthead-right">
              <a href="/BLADI_Rapport_Technique.html" target="_blank" rel="noopener" className="btn btn-primary masthead-project-btn">See the project</a>{signedIn && (
                <div className="masthead-notif" ref={notifRef}>
                  <button
                    type="button"
                    className="avatar-btn"
                    onClick={() => { setNotifOpen(o => !o); setMenuOpen(false); if (!notifOpen) markNotificationsRead(); }}
                    aria-label="Notifications"
                  >
                    <Bell size={16} />
                    {unreadCount > 0 && <span className="notif-dot" />}
                  </button>
                  {notifOpen && (
                    <div className="account-menu" style={{ right: 0, minWidth: 280 }}>
                      <div className="account-menu-head">
                        <div className="account-menu-name">Notifications</div>
                      </div>
                      {notifications.length === 0 ? (
                        <div style={{ padding: 'var(--s-3) var(--s-4)', fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>No notifications</div>
                      ) : notifications.map(n => (
                        <div key={n.id} style={{ padding: 'var(--s-3) var(--s-4)', borderTop: '1px solid var(--border)', fontSize: 'var(--fs-sm)', position: 'relative' }}>
                          <button type="button" onClick={() => deleteNotification(n.id)} aria-label="Delete notification" style={{ position: 'absolute', top: 6, right: 6, background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-subtle)', fontSize: 14, lineHeight: 1 }}>✕</button>
                          <div style={{ fontWeight: 600, paddingRight: 20 }}>{n.title}</div>
                          {n.body && <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{n.body}</div>}
                          <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-subtle)', marginTop: 4 }}>
                            {new Date(n.created_at).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="masthead-account" ref={menuRef}>
                {signedIn ? (
                  <>
                    <button
                      type="button"
                      className="avatar-btn"
                      onClick={() => setMenuOpen(o => !o)}
                      aria-haspopup="menu"
                      aria-expanded={menuOpen}
                      aria-label="Account menu"
                    >
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="" />
                      ) : (
                        <span className="avatar-initials">{initials || <UserIcon size={16} />}</span>
                      )}
                    </button>
                    <AnimatePresence>
                      {menuOpen && (
                        <motion.div
                          className="account-menu"
                          role="menu"
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.12 }}
                        >
                          <div className="account-menu-head">
                            <div className="account-menu-name">{displayName}</div>
                            <div className="account-menu-email">{user?.email}</div>
                          </div>
                          <button type="button" className="account-menu-item" role="menuitem"
                            onClick={() => { setMenuOpen(false); navigate('/app/profile'); }}>
                            <UserIcon size={16} /> Profile
                          </button>
                          <button type="button" className="account-menu-item danger" role="menuitem" onClick={handleSignOut}>
                            <LogOut size={16} /> Sign out
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                ) : (
                  <Link to="/auth" className="btn btn-primary">Sign in</Link>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="app-main">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
              className="app-page"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="app-footer" role="contentinfo">
          <div className="app-footer-inner">
            <span className="app-footer-brand">ⵜⴰⵎⵓⵔⵜ ⵉⵏⵓ BLADI · Citizen services managment</span>
            <span className="app-footer-meta">
              · Students project by abmamn squad · 2026 ·<br />
              GP university project . all rights reserved for the groupe<br />
            </span>
          </div>
        </footer>

        {quickOpen && <div className="quick-backdrop" onClick={() => setQuickOpen(null)} />}
        <div className="quick-actions" aria-label="Quick contacts">
          <div className="quick-group">
            <button
              type="button"
              className="quick-btn quick-emergency"
              onClick={() => setQuickOpen(q => q === 'emergency' ? null : 'emergency')}
              aria-label="Emergency numbers"
            >
              <AlertTriangle size={20} />
            </button>
            {quickOpen === 'emergency' && (
              <div className="quick-pop">
                <a href="tel:17" className="quick-row"><strong>Police</strong><span>17</span></a>
                <a href="tel:14" className="quick-row"><strong>Protection Civile</strong><span>14</span></a>
                <a href="tel:1055" className="quick-row"><strong>Gendarmerie</strong><span>1055</span></a>
              </div>
            )}
          </div>

          <div className="quick-group">
            <button
              type="button"
              className="quick-btn quick-support"
              onClick={() => setQuickOpen(q => q === 'support' ? null : 'support')}
              aria-label="Municipal support"
            >
              <Phone size={20} />
            </button>
            {quickOpen === 'support' && (
              <div className="quick-pop">
                <a href="tel:+213340000000" className="quick-row"><strong>Call support</strong><span>+213 34 00 00 00</span></a>
                <a href="mailto:support@bejaia.dz" className="quick-row"><strong>Email</strong><span>support@bejaia.dz</span></a>
              </div>
            )}
          </div>
        </div>

        <nav className="bottom-nav floating" aria-label="Primary navigation">
          {NAV.map(({ to, label, Icon, locked }) => (
            <NavLink key={to} to={to} className={({ isActive }) => 'bottom-nav-item' + (isActive ? ' active' : '')}>
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
              {locked && !signedIn && <Lock size={10} className="nav-lock" aria-label="Sign in required" />}
            </NavLink>
          ))}
        </nav>

        <style>{`
        .app-shell { display:flex; flex-direction:column; background:var(--bg); min-height:100vh; }

        /* ===== Apple-style masthead ===== */
        .masthead {
          position:sticky; top:0; z-index:40;
          background: rgba(245, 243, 238, 0.82);
          backdrop-filter: saturate(180%) blur(20px);
          -webkit-backdrop-filter: saturate(180%) blur(20px);
          border-bottom: 1px solid rgba(0,0,0,0.06);
        }
        .masthead-inner {
          max-width: var(--max-wide); margin: 0 auto;
          padding: 12px 24px;
          display:flex; align-items:center; justify-content:space-between;
          gap: 12px; flex-wrap: nowrap;
          min-height: 60px;
        }
        .masthead-brand { display:flex; flex-direction:column; gap:0; align-items:flex-start; text-align:left; background:transparent; border:none; padding:0; cursor:pointer; }
        .masthead-logo { display:flex; flex-direction:column; gap:0; line-height:1; }
        .masthead-tifinagh {
          font-family: var(--font-tifinagh);
          font-size: 1.4rem;
          font-weight: 500;
          color: var(--accent);
          letter-spacing: 0.02em;
          line-height: 1.1;
        }
        .masthead-wordmark {
          font-family: var(--font-sans);
          font-weight: 700;
          font-size: 0.7rem;
          letter-spacing: 0.28em;
          color: var(--danger);
          line-height: 1;
          margin-top: 2px;
        }
        .masthead-kicker {
          font-size: 11px;
          color: var(--text-muted);
          margin-top: 4px;
          font-weight: 500;
        }

        .masthead-right { display:flex; align-items:center; gap:8px; flex-shrink:0; }
        .masthead-project-btn {
          font-size: 13px;
          padding: 0.6rem 1.1rem;
          min-height: 40px;
          letter-spacing: 0.02em;
          font-weight: 700;
        }
        @media (max-width: 480px) { .masthead-project-btn { display:none; } }

        .masthead-notif { position:relative; }
        .masthead-account { position:relative; }

        .avatar-btn {
          position:relative;
          width:38px; height:38px;
          border-radius:50%;
          border: none;
          background: var(--accent-soft);
          color: var(--accent);
          display:grid; place-items:center;
          cursor:pointer; padding:0; overflow:hidden;
          font-family: var(--font-sans); font-weight:700; font-size:13px;
          transition: background-color 0.15s ease;
        }
        .avatar-btn:hover { background: var(--surface-2); }
        .avatar-btn img { width:100%; height:100%; object-fit:cover; display:block; }
        .avatar-initials { display:grid; place-items:center; width:100%; height:100%; }
        .notif-dot {
          position:absolute; top:-2px; right:-2px;
          width:9px; height:9px; border-radius:50%;
          background: var(--danger);
          border: 2px solid var(--bg);
        }

        /* Apple-style popover */
        .account-menu {
          position:absolute; top:calc(100% + 10px); right:0;
          min-width:240px; max-width: calc(100vw - 24px);
          background: var(--surface);
          border: none;
          border-radius: 14px;
          box-shadow: 0 8px 40px rgba(0,0,0,0.12), 0 2px 10px rgba(0,0,0,0.06);
          overflow:hidden; z-index:50;
        }
        .account-menu-head {
          padding: 14px 16px;
          border-bottom: 1px solid var(--border);
        }
        .account-menu-name { font-size: var(--fs-sm); font-weight: 700; color: var(--text); }
        .account-menu-email { font-size: var(--fs-xs); color: var(--text-muted); margin-top: 2px; word-break: break-all; }
        .account-menu-item {
          display:flex; align-items:center; gap:10px;
          width:100%; padding: 12px 16px;
          background: transparent; border: none; cursor: pointer;
          font-family: var(--font-sans); font-size: var(--fs-sm);
          color: var(--text); text-align: left;
        }
        .account-menu-item:hover { background: var(--surface-2); color: var(--accent); }
        .account-menu-item.danger { color: var(--danger); }

        .masthead-backdrop { position:fixed; inset:0; z-index:45; background:transparent; }

        /* ===== Main ===== */
        .app-main { flex:1 0 auto; min-width:0; display:flex; flex-direction:column; min-height: calc(100vh + 80px); }
        .app-page { flex:1 0 auto; display:flex; flex-direction:column; }

        /* ===== Footer ===== */
        .app-footer {
          flex-shrink:0;
          background: transparent;
          border-top: 1px solid var(--border);
          padding: 16px 20px;
          padding-bottom: calc(16px + 64px + 16px + var(--nav-safe-bottom));
          font-size: 12px; color: var(--text-muted);
        }
        .app-footer-inner {
          max-width: var(--max-wide); margin: 0 auto;
          display:flex; align-items:center; justify-content:space-between;
          gap: 12px; flex-wrap: wrap; line-height: 1.5;
        }
        .app-footer-brand { font-weight: 600; color: var(--text); }
        .app-footer-meta { color: var(--text-subtle); }
        @media (max-width: 640px) {
          .app-footer-inner { flex-direction: column; align-items: flex-start; gap: 4px; }
        }

        /* ===== One UI floating nav ===== */
        .bottom-nav {
          position:fixed; left:50%; bottom: calc(16px + var(--nav-safe-bottom));
          transform: translateX(-50%);
          width: auto;
          background: rgba(255,255,255,0.95);
          backdrop-filter: saturate(180%) blur(20px);
          -webkit-backdrop-filter: saturate(180%) blur(20px);
          border: none;
          border-radius: 999px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06);
          padding: 6px;
          display:flex; gap: 2px;
          z-index:30;
        }
        .bottom-nav-item {
          position:relative;
          display:flex; align-items:center; justify-content:center; gap:6px;
          font-size: 12px; color: var(--text-muted); text-decoration:none;
          font-weight: 600;
          padding: 8px 16px;
          border-radius: 999px;
          min-height: 42px;
          transition: background-color 0.15s ease, color 0.15s ease;
          white-space: nowrap;
        }
        .bottom-nav-item:hover { text-decoration: none; color: var(--text); }
        .bottom-nav-item.active {
          color: var(--accent);
          background: var(--accent-soft);
          font-weight: 700;
        }
        .nav-lock { color: var(--text-subtle); margin-left: -2px; }

        /* ===== Quick actions — One UI floating buttons ===== */
        .quick-actions {
          position:fixed; right:20px; top:50%; transform:translateY(-50%);
          z-index:35; display:flex; flex-direction:column; gap:12px;
        }
        .quick-group { position:relative; }
        .quick-btn {
          width:52px; height:52px;
          border-radius:50%;
          border:none; display:grid; place-items:center; cursor:pointer;
          box-shadow: 0 6px 24px rgba(0,0,0,0.15), 0 2px 6px rgba(0,0,0,0.06);
          color:#fff;
          transition: transform 0.15s ease;
        }
        .quick-btn:hover { transform: scale(1.05); }
        .quick-emergency { background: var(--danger); }
        .quick-emergency:hover { background: #c43f3b; }
        .quick-support { background: var(--accent); }
        .quick-support:hover { background: var(--accent-hover); }
        .quick-pop {
          position:absolute; right:64px; top:0;
          background: var(--surface);
          border:none;
          border-radius: 14px;
          box-shadow: 0 8px 40px rgba(0,0,0,0.12);
          min-width: 240px;
          overflow:hidden; z-index:60;
        }
        .quick-row {
          display:flex; justify-content:space-between; gap:12px;
          padding: 14px 16px;
          font-size: var(--fs-sm); color: var(--text);
          text-decoration:none;
          border-bottom: 1px solid var(--border);
        }
        .quick-row:last-child { border-bottom: none; }
        .quick-row:hover { background: var(--surface-2); text-decoration: none; }
        .quick-row span { color: var(--text-muted); }
        .quick-backdrop { position:fixed; inset:0; z-index:34; background:transparent; }

        @media (max-width: 480px) {
          .masthead-inner { padding: 10px 16px; }
          .bottom-nav { width: calc(100% - 32px); max-width: 400px; }
          .bottom-nav-item {
            flex:1; flex-direction: column; gap: 3px;
            font-size: 10px; padding: 6px 4px; min-height: 48px;
          }
          .quick-actions {
            right:16px; top:auto;
            bottom: calc(72px + 16px + var(--nav-safe-bottom));
            transform:none;
          }
          .quick-btn { width:46px; height:46px; }
          .quick-pop { right: 58px; top:auto; bottom: 0; }
        }
      `}</style>
      </div>
    </>
  );
}

function getInitials(first, last) {
  const f = (first ?? '').trim();
  const l = (last ?? '').trim();
  const a = f ? f[0].toUpperCase() : '';
  const b = l ? l[0].toUpperCase() : '';
  return a + b;
}
