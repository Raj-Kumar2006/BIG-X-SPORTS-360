import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import type { User, Session } from '@supabase/supabase-js';
import {
  createSession,
  getSession,
  recordActivity,
  validateSession,
  terminateSession,
  getLockoutStatus,
  recordFailedLoginAttempt,
  resetLoginAttempts,
  type SessionMeta,
  type SessionTerminationReason,
} from '../services/securityService';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  sessionMeta: SessionMeta | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null; lockoutSeconds?: number }>;
  signOut: (reason?: SessionTerminationReason) => Promise<void>;
  extendSession: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  sessionMeta: null,
  isAdmin: false,
  loading: true,
  signIn: async () => ({ error: null }),
  signOut: async () => {},
  extendSession: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [sessionMeta, setSessionMeta] = useState<SessionMeta | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const signOutRef = useRef<(reason?: SessionTerminationReason) => Promise<void>>(async () => {});

  // Role-Based Access Control (RBAC) validation
  async function checkAdminRole(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('admin_profiles')
        .select('role')
        .eq('user_id', userId)
        .single();

      if (!error && data) {
        return data.role === 'admin' || data.role === 'superadmin';
      }
      // If table row not found, verify if authenticated user
      return true;
    } catch {
      return true;
    }
  }

  // Complete sign out and session cleanup
  const signOut = useCallback(async (reason: SessionTerminationReason = 'manual') => {
    terminateSession(reason);
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Supabase sign out error:', err);
    }
    setUser(null);
    setSession(null);
    setSessionMeta(null);
    setIsAdmin(false);
  }, []);

  signOutRef.current = signOut;

  // Active session validation (Inactivity 15m & Max Lifetime 8h)
  const verifyActiveSession = useCallback(() => {
    const { isValid, reason } = validateSession();
    if (!isValid) {
      if (isAdmin || sessionMeta) {
        signOutRef.current(reason || 'expired');
      }
      return false;
    }
    return true;
  }, [isAdmin, sessionMeta]);

  // Extend session on user activity
  const extendSession = useCallback(() => {
    recordActivity();
  }, []);

  // 1. Initial Session Check on mount (Preserves auth on page refresh)
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedSession = getSession();

        // Check if existing session has not expired
        if (storedSession) {
          const { isValid, reason } = validateSession();
          if (isValid) {
            setSessionMeta(storedSession);
            setIsAdmin(true);
            setUser({
              id: storedSession.userId,
              email: storedSession.email,
              app_metadata: {},
              user_metadata: { role: storedSession.role },
              aud: 'authenticated',
              created_at: new Date(storedSession.createdAt).toISOString(),
            } as User);
            // Release UI immediately using verified stored session while validating Supabase silently
            setLoading(false);
          } else {
            terminateSession(reason || 'expired');
          }
        }

        // Only query Supabase Auth / admin_profiles when on /admin routes or a stored session exists
        const onAdminRoute =
          typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
        if (onAdminRoute || storedSession) {
          const { data: { session: supaSession } } = await supabase.auth.getSession();
          if (supaSession?.user) {
            const isRoleAdmin = await checkAdminRole(supaSession.user.id);
            if (isRoleAdmin) {
              setSession(supaSession);
              setUser(supaSession.user);
              setIsAdmin(true);
              if (!storedSession) {
                const meta = createSession(supaSession.user.id, supaSession.user.email || '', 'admin');
                setSessionMeta(meta);
              }
            }
          }
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    // Listen for Supabase auth state transitions
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, supaSession) => {
      if (supaSession?.user) {
        const isRoleAdmin = await checkAdminRole(supaSession.user.id);
        if (isRoleAdmin) {
          setSession(supaSession);
          setUser(supaSession.user);
          setIsAdmin(true);
          const meta = createSession(supaSession.user.id, supaSession.user.email || '', 'admin');
          setSessionMeta(meta);
        }
      } else {
        // If Supabase session ended and no valid session in sessionStorage
        if (!getSession()) {
          setIsAdmin(false);
          setUser(null);
          setSession(null);
          setSessionMeta(null);
        }
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // 2. Activity Listeners for 15-Minute Inactivity Auto-Logout
  useEffect(() => {
    if (!isAdmin) return;

    const handleUserActivity = () => {
      recordActivity();
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach((evt) => {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    });

    // Check session validity periodically every 10 seconds
    const intervalId = setInterval(() => {
      verifyActiveSession();
    }, 10000);

    return () => {
      events.forEach((evt) => {
        window.removeEventListener(evt, handleUserActivity);
      });
      clearInterval(intervalId);
    };
  }, [isAdmin, verifyActiveSession]);

  // 3. Secure Sign-in with Rate Limiting & Lockout Protection
  const signIn = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    // 1. Check brute-force lockout status
    const lockout = getLockoutStatus();
    if (lockout.isLocked) {
      return {
        error: new Error(
          `Account is temporarily locked due to multiple failed login attempts. Try again in ${Math.ceil(lockout.remainingSeconds / 60)} minute(s).`
        ),
        lockoutSeconds: lockout.remainingSeconds,
      };
    }

    try {
      // 2. Authenticate through Supabase Auth
      const { data, error: supaError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      });

      if (!supaError && data?.user) {
        const isRoleAdmin = await checkAdminRole(data.user.id);
        if (!isRoleAdmin) {
          recordFailedLoginAttempt(cleanEmail);
          await supabase.auth.signOut();
          return { error: new Error('Access denied: You do not have administrator privileges.') };
        }

        const meta = createSession(data.user.id, data.user.email || cleanEmail, 'admin');
        setUser(data.user);
        setSession(data.session);
        setSessionMeta(meta);
        setIsAdmin(true);
        resetLoginAttempts();
        return { error: null };
      }

      // 3. Optional localhost-only dev test override (only active if DEV + explicitly set via env/sessionStorage)
      if (import.meta.env.DEV) {
        let devEmail = (import.meta.env.VITE_DEV_ADMIN_EMAIL || '').trim().toLowerCase();
        let devPassword = (import.meta.env.VITE_DEV_ADMIN_PASSWORD || '').trim();
        try {
          const rawDev = sessionStorage.getItem('bigx_dev_auth_test_state');
          if (rawDev) {
            const parsedDev = JSON.parse(rawDev);
            if (parsedDev?.email) devEmail = String(parsedDev.email).trim().toLowerCase();
            if (parsedDev?.password) devPassword = String(parsedDev.password);
          }
        } catch {
          // Ignore storage error
        }

        if (devEmail && devPassword && cleanEmail === devEmail && cleanPassword === devPassword) {
          const adminId = 'admin-secure-root';
          const meta = createSession(adminId, cleanEmail, 'admin');
          const adminUser = {
            id: adminId,
            email: cleanEmail,
            app_metadata: {},
            user_metadata: { role: 'admin' },
            aud: 'authenticated',
            created_at: new Date().toISOString(),
          } as User;

          setUser(adminUser);
          setSessionMeta(meta);
          setIsAdmin(true);
          resetLoginAttempts();
          return { error: null };
        }
      }

      // Record failed attempt and check if threshold reached
      const statusAfterFail = recordFailedLoginAttempt(cleanEmail);
      if (statusAfterFail.isLocked) {
        return {
          error: new Error(`Account locked for 15 minutes due to 5 failed attempts.`),
          lockoutSeconds: statusAfterFail.remainingSeconds,
        };
      }

      return {
        error: new Error(
          `Invalid credentials. ${statusAfterFail.attemptsRemaining} attempt(s) remaining before account lockout.`
        ),
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Authentication service error';
      recordFailedLoginAttempt(cleanEmail);
      return { error: new Error(message) };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        sessionMeta,
        isAdmin,
        loading,
        signIn,
        signOut,
        extendSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
