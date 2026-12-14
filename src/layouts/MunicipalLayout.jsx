import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Newspaper, Flag, Briefcase, Users, Settings, LogOut
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';

const NAV = [
  { to: '/municipal', label: 'Dashboard', Icon: LayoutDashboard, end: true },
  { to: '/municipal/news', label: 'News', Icon: Newspaper },
  { to: '/municipal/reports', label: 'Reports', Icon: Flag },
  { to: '/municipal/jobs', label: 'Job offers', Icon: Briefcase },
  { to: '/municipal/enrollments', label: 'Enrollments', Icon: Users },
];

export default function MunicipalLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/auth', { replace: true });
  }

  return (
    <div className="mun-shell">
      <aside className="mun-sidebar" aria-label="Municipal navigation">
        <div className="mun-brand">
          <div className="mun-brand-title">BLADI</div>
          <div className="mun-brand-sub">Municipal console</div>
        </div>

        <nav className="mun-nav">
          {NAV.map(({ to, label, Icon, end, disabled }) => (
            disabled ? (
              <span key={to} className="mun-link disabled" title="Available later" aria-disabled="true">
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </span>
            ) : (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => 'mun-link' + (isActive ? ' active' : '')}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            )
          ))}
        </nav>

        <div className="mun-sidebar-footer">
          <span className="mun-user" title={user?.email ?? ''}>{user?.email ?? 'Signed in'}</span>
          <button type="button" className="btn btn-secondary mun-signout" onClick={handleSignOut}>
            <LogOut size={14} /> <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="mun-main">
        <header className="mun-header">
          <div>
            <h1 className="mun-header-title">Municipal console</h1>
            <p className="mun-header-sub">Béjaïa Municipality · Prototype</p>
          </div>
          <span className="badge">Municipal</span>
        </header>
        <div className="mun-content">
          <Outlet />
        </div>
      </main>

      <style>{`
        .mun-shell {
          min-height: 100vh;
          display: grid;
          grid-template-columns: 260px 1fr;
          background: var(--bg);
        }

        /* ===== Apple-style sidebar ===== */
        .mun-sidebar {
          background: rgba(255,255,255,0.7);
          backdrop-filter: saturate(180%) blur(20px);
          -webkit-backdrop-filter: saturate(180%) blur(20px);
          border-right: 1px solid var(--border);
          padding: 24px 16px;
          display: flex; flex-direction: column; gap: 24px;
          position: sticky; top: 0; height: 100vh;
        }
        .mun-brand { display:flex; flex-direction:column; gap: 2px; padding-left: 8px; }
        .mun-brand-title {
          font-family: var(--font-sans);
          font-weight: 800;
          font-size: 1.35rem;
          letter-spacing: 0.18em;
          color: var(--accent);
          line-height: 1;
        }
        .mun-brand-sub {
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: var(--text-muted);
          font-weight: 600;
        }

        .mun-nav { display: flex; flex-direction: column; gap: 4px; }
        .mun-link {
          display: flex; align-items: center; gap: 12px;
          padding: 12px 14px;
          border-radius: 12px;
          color: var(--text);
          font-size: var(--fs-sm);
          font-weight: 500;
          text-decoration: none;
          cursor: pointer;
          transition: background-color 0.15s ease, color 0.15s ease;
        }
        .mun-link:hover { background: var(--surface-2); color: var(--text); text-decoration: none; }
        .mun-link.active {
          background: var(--accent-soft);
          color: var(--accent);
          font-weight: 700;
        }
        .mun-link.disabled { opacity: 0.45; cursor: not-allowed; }
        .mun-link.disabled:hover { background: transparent; color: var(--text-muted); }

        .mun-sidebar-footer {
          margin-top: auto;
          display: flex; flex-direction: column; gap: 10px;
          padding: 14px 8px 0;
          border-top: 1px solid var(--border);
        }
        .mun-user {
          font-size: var(--fs-xs);
          color: var(--text-muted);
          overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .mun-signout {
          justify-content: center;
          min-height: 40px;
        }

        /* ===== Content area ===== */
        .mun-main { display: flex; flex-direction: column; min-width: 0; }
        .mun-header {
          padding: 24px 32px;
          border-bottom: 1px solid var(--border);
          display: flex; align-items: center; justify-content: space-between; gap: 12px;
          background: rgba(245,243,238,0.82);
          backdrop-filter: saturate(180%) blur(20px);
          -webkit-backdrop-filter: saturate(180%) blur(20px);
          position: sticky; top: 0; z-index: 10;
        }
        .mun-header-title {
          font-family: var(--font-sans);
          font-size: 1.4rem;
          font-weight: 700;
          line-height: 1.2;
          color: var(--text);
          letter-spacing: -0.01em;
        }
        .mun-header-sub {
          font-size: var(--fs-xs);
          color: var(--text-muted);
          margin-top: 2px;
          font-weight: 500;
        }
        .mun-content {
          padding: 32px;
          max-width: 1100px;
          width: 100%;
          margin: 0 auto;
        }

        @media (max-width: 860px) {
          .mun-shell { grid-template-columns: 1fr; }
          .mun-sidebar {
            position: static; height: auto;
            border-right: none;
            border-bottom: 1px solid var(--border);
            padding: 16px;
          }
          .mun-nav { flex-direction: row; flex-wrap: wrap; gap: 4px; }
          .mun-sidebar-footer { flex-direction: row; align-items: center; justify-content: space-between; }
          .mun-header { padding: 16px; }
          .mun-content { padding: 16px; }
        }
      `}</style>
    </div>
  );
}