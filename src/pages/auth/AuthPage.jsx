import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { supabase } from '../../services/supabase.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { APP_NAME } from '../../config.js';

export default function AuthPage() {
  const navigate = useNavigate();
  const { session, loading: authLoading, isMunicipal, role } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  // If already signed in, leave this page.
  useEffect(() => {
    if (authLoading) return;
    if (session && role === null) return; // wait for role to load
    if (session) {
      navigate(isMunicipal ? '/municipal' : '/app/news', { replace: true });
    }
  }, [authLoading, session, isMunicipal, navigate]);

  function switchMode(next) {
    setMode(next);
    setError('');
    setInfo('');
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        if (err) throw err;
        // onAuthStateChange handles navigation via the useEffect above.
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password
        });
        if (err) throw err;
        if (data?.session) {
          // Email confirmation disabled → signed in immediately.
          navigate('/app/news', { replace: true });
        } else {
          setInfo(
            'Account created. Check your email for a confirmation link, then sign in.'
          );
          setMode('login');
        }
      }
    } catch (err) {
      setError(humanizeAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <motion.div
        className="card auth-card"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div className="auth-brand">
          <div className="auth-title">{APP_NAME}</div>
          <p className="muted small">Connecting citizens with Béjaïa Municipality</p>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={'btn ' + (mode === 'login' ? 'btn-primary' : 'btn-secondary')}
            onClick={() => switchMode('login')}
            disabled={busy}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={'btn ' + (mode === 'signup' ? 'btn-primary' : 'btn-secondary')}
            onClick={() => switchMode('signup')}
            disabled={busy}
          >
            Create account
          </button>
        </div>

        <form className="stack" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={busy}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
              required
            />
            <span className="hint">Minimum 6 characters.</span>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}
          {info && (
            <div className="alert alert-info" role="status">
              {info}
            </div>
          )}

          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy
              ? 'Please wait…'
              : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 'var(--s-4)' }}>
          <Link to="/app/news" style={{ fontSize: "var(--fs-sm)", color: "var(--text-muted)", textDecoration: "underline", textUnderlineOffset: 3 }}>
            Continue as guest
          </Link>
        </div>

        {mode === 'signup' && (
          <p className="muted xs auth-note">
            After creating an account, complete your profile before submitting a
            report.
          </p>
        )}
      </motion.div>

      <style>{`
        .auth-wrap {
          min-height: 100vh;
          display: grid;
          place-items: center;
          padding: var(--space-5);
          background: var(--color-bg);
        }
        .auth-card {
          width: 100%;
          max-width: 420px;
        }
        .auth-brand { margin-bottom: var(--space-5); }
        .auth-title {
          font-size: 1.4rem;
          font-weight: 700;
          color: var(--color-primary);
          letter-spacing: 0.1em;
        }
        .auth-tabs {
          display: flex;
          gap: var(--space-2);
          margin-bottom: var(--space-5);
        }
        .auth-tabs .btn { flex: 1; }
        .auth-note { margin-top: var(--space-4); }
      `}</style>
    </div>
  );
}

function humanizeAuthError(err) {
  const msg = err?.message ?? 'Something went wrong. Please try again.';
  if (/invalid login credentials/i.test(msg)) return 'Incorrect email or password.';
  if (/user already registered/i.test(msg))
    return 'An account with this email already exists. Try signing in.';
  if (/email.*confirm/i.test(msg))
    return 'Check your email to confirm your account before signing in.';
  if (/rate limit/i.test(msg))
    return 'Too many attempts. Please wait a moment and try again.';
  if (/network|fetch/i.test(msg))
    return 'Network error. Check your connection and try again.';
  return msg;
}
