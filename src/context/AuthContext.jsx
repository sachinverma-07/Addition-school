import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setProfile(null);
      return null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data || !data.is_active) {
      await supabase.auth.signOut();
      setSession(null);
      setProfile(null);
      return null;
    }

    setProfile(data);
    return data;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data: { session: currentSession } }) => {
      if (!mounted) return;
      setSession(currentSession);
      if (currentSession?.user?.id) {
        await loadProfile(currentSession.user.id);
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession);
      if (newSession?.user?.id) {
        await loadProfile(newSession.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const loginAdmin = async (email, password) => {
    if (!supabase) throw new Error('Supabase is not configured. Check .env.local.');

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw error;

    const loaded = await loadProfile(data.user.id);
    if (!loaded || loaded.role !== 'admin') {
      await supabase.auth.signOut();
      setSession(null);
      setProfile(null);
      throw new Error('Access denied: this account does not have administrator privileges.');
    }

    return loaded;
  };

  const loginEmployee = async (employeeId, password) => {
    if (!supabase) throw new Error('Supabase is not configured. Check .env.local.');

    const { data, error } = await supabase.functions.invoke('employee-login', {
      body: { employee_id: employeeId.trim(), password },
    });

    if (error) {
      throw new Error(error.message || 'Employee login failed');
    }
    if (data?.error) {
      throw new Error(data.error);
    }
    if (!data?.session) {
      throw new Error('Invalid Employee ID or password.');
    }

    const { error: setSessionErr } = await supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
    if (setSessionErr) throw setSessionErr;

    const loaded = await loadProfile(data.session.user.id);
    if (!loaded || loaded.role !== 'employee') {
      await supabase.auth.signOut();
      throw new Error('Access denied: invalid employee account.');
    }

    return loaded;
  };

  const loginApplicant = async (email, password) => {
    if (!supabase) throw new Error('Supabase is not configured. Check .env.local.');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw error;
    return loadProfile(data.user.id);
  };

  const signupApplicant = async (fullName, email, password) => {
    if (!supabase) throw new Error('Supabase is not configured. Check .env.local.');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: { full_name: fullName.trim() },
      },
    });
    if (error) throw error;
    return data;
  };

  const loginWithGoogle = async () => {
    if (!supabase) throw new Error('Supabase is not configured. Check .env.local.');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/my-applications`,
      },
    });
    if (error) throw error;
  };

  const sendApplicantOtp = async (email) => {
    if (!supabase) throw new Error('Supabase is not configured. Check .env.local.');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: true },
    });
    if (error) throw error;
  };

  const verifyApplicantOtp = async (email, token) => {
    if (!supabase) throw new Error('Supabase is not configured. Check .env.local.');
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: token.trim(),
      type: 'email',
    });
    if (error) throw error;
    return loadProfile(data.user.id);
  };

  const logout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (session?.user?.id) {
      return loadProfile(session.user.id);
    }
    return null;
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        loginAdmin,
        loginEmployee,
        loginApplicant,
        signupApplicant,
        loginWithGoogle,
        sendApplicantOtp,
        verifyApplicantOtp,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
