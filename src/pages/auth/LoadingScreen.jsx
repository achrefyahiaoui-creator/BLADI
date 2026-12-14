import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../../hooks/useAuth.jsx';
import { APP_NAME, APP_SUBTITLE } from '../../config.js';

export default function LoadingScreen({ redirect = false }) {
  const { session, loading, isMunicipal, role } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!redirect) return;
    if (window.location.pathname === '/') {
      window.location.replace('/BLADI_Rapport_Technique.html');
      return;
    }
    if (loading) return;
    if (session && role === null) return; // wait for role
    if (!session) {
      navigate('/app/news', { replace: true });
      return;
    }
    navigate(isMunicipal ? '/municipal' : '/app/news', { replace: true });
  }, [redirect, loading, session, isMunicipal, navigate]);

  return (
    <div className="loading-wrap" role="status" aria-live="polite">
      <motion.div
        className="loading-brand"
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div className="loading-title">{APP_NAME}</div>
        <p className="muted small">{APP_SUBTITLE} · Municipality services</p>
      </motion.div>

      <style>{`
        .loading-wrap {
          min-height: 100vh;
          display: grid;
          place-items: center;
          background: var(--color-bg);
          padding: var(--space-5);
          text-align: center;
        }
        .loading-title {
          font-size: 2rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          color: var(--color-primary);
        }
      `}</style>
    </div>
  );
}
