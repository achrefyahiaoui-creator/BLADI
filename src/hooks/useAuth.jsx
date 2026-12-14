import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../services/supabase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  // 1. Subscribe to auth session changes.
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s ?? null);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // 2. When session changes, load the profile and role.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!session?.user) {
        setProfile(null);
        setRole(null);
        setLoading(false);
        return;
      }

      setLoading(true);

      const [{ data: prof, error: profErr }, { data: roleRow, error: roleErr }] =
        await Promise.all([
          supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle(),
          supabase.from('user_roles').select('role').eq('user_id', session.user.id).maybeSingle()
        ]);

      if (cancelled) return;

      if (profErr) console.error('[BLADI] profile load failed', profErr);
      if (roleErr) console.error('[BLADI] role load failed', roleErr);

      setProfile(prof ?? null);
      setRole(roleRow?.role ?? 'citizen');
      setLoading(false);
    }

    load();
    return () => { cancelled = true; };
  }, [session]);

  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    profile,
    role,
    loading,
    isMunicipal: role === 'municipal',
    refreshProfile: async () => {
      if (!session?.user) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();
      if (error) { console.error(error); return null; }
      setProfile(data ?? null);
      return data;
    },
    signOut: () => supabase.auth.signOut()
  }), [session, profile, role, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
