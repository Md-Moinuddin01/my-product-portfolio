import React, { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { UserProfile } from '@/types';

const AUTH_STORAGE_KEY = 'promisetrace_auth_user_v1';

const DEFAULT_DEMO_USER: UserProfile = {
  id: 'user-demo-lead',
  email: 'arjun@promisetrace.ai',
  full_name: 'Arjun Mehta',
  role_title: 'Engineering & NLP Lead',
  preferred_language: 'auto',
  notification_preferences: {
    new_commitments: true,
    deadline_drift: true,
    human_review: true,
    cancellations: true,
  },
  privacy_settings: {
    preserve_original_text: true,
    mask_pii_exports: false,
    retention_days: 365,
  },
  model_preferences: {
    model_id: 'proposed',
    confidence_threshold: 0.72,
    auto_queue_ambiguous: true,
  },
};

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (fullName: string, email: string, password: string) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function init() {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (active && data.session?.user) {
          const u = data.session.user;
          setUser({
            ...DEFAULT_DEMO_USER,
            id: u.id,
            email: u.email || DEFAULT_DEMO_USER.email,
            full_name: (u.user_metadata?.full_name as string) || u.email?.split('@')[0] || 'User',
          });
          setLoading(false);
          return;
        }
      }
      try {
        const saved = localStorage.getItem(AUTH_STORAGE_KEY);
        if (saved && active) {
          setUser(JSON.parse(saved) as UserProfile);
        }
      } catch {
        // ignore parse errors
      }
      if (active) setLoading(false);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const persistLocalUser = (profile: UserProfile | null) => {
    setUser(profile);
    if (profile) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  const login = async (email: string, password: string) => {
    if (!email.trim() || !password.trim()) {
      throw new Error('Please enter both email and password.');
    }
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data.user) {
        persistLocalUser({
          ...DEFAULT_DEMO_USER,
          id: data.user.id,
          email: data.user.email || email,
          full_name: (data.user.user_metadata?.full_name as string) || email.split('@')[0],
        });
        return;
      }
    }
    const existingRaw = localStorage.getItem(`promisetrace_registered_${email.toLowerCase()}`);
    if (existingRaw) {
      const parsed = JSON.parse(existingRaw) as UserProfile;
      persistLocalUser(parsed);
      return;
    }
    persistLocalUser({
      ...DEFAULT_DEMO_USER,
      id: `user-${btoa(email).slice(0, 8)}`,
      email,
      full_name: email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    });
  };

  const signup = async (fullName: string, email: string, password: string) => {
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      throw new Error('Full name, valid email, and password (6+ chars) are required.');
    }
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });
      if (error) throw error;
      if (data.user) {
        const profile: UserProfile = { ...DEFAULT_DEMO_USER, id: data.user.id, email, full_name: fullName };
        persistLocalUser(profile);
        return;
      }
    }
    const profile: UserProfile = {
      ...DEFAULT_DEMO_USER,
      id: `user-${Date.now().toString(36)}`,
      email,
      full_name: fullName.trim(),
    };
    localStorage.setItem(`promisetrace_registered_${email.toLowerCase()}`, JSON.stringify(profile));
    persistLocalUser(profile);
  };

  const loginDemo = async () => {
    persistLocalUser(DEFAULT_DEMO_USER);
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    persistLocalUser(null);
  };

  const updateProfile = async (patch: Partial<UserProfile>) => {
    if (!user) return;
    const next = { ...user, ...patch };
    persistLocalUser(next);
    localStorage.setItem(`promisetrace_registered_${next.email.toLowerCase()}`, JSON.stringify(next));
  };

  const deleteAccount = async () => {
    if (user) {
      localStorage.removeItem(`promisetrace_registered_${user.email.toLowerCase()}`);
    }
    await logout();
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, loginDemo, logout, updateProfile, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
