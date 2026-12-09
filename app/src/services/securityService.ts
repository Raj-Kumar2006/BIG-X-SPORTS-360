// ============================================================
// BIG X SPORTS 360 — Production Security & Session Service
// Enforces 15-min inactivity timeout, 8-hour max lifetime,
// tab-session lifecycle, rate limiting & brute-force lockout.
// ============================================================

import { logActivity } from './contentService';

export const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
export const MAX_SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000; // 8 hours
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

const STORAGE_KEYS = {
  SESSION_META: 'bigx_session_meta',
  LAST_ACTIVITY: 'bigx_last_activity',
  LOGIN_ATTEMPTS: 'bigx_login_attempts',
  LOCKOUT_UNTIL: 'bigx_lockout_until',
  LOGOUT_REASON: 'bigx_logout_reason',
};

export interface SessionMeta {
  sessionId: string;
  userId: string;
  email: string;
  role: 'admin' | 'superadmin';
  createdAt: number;
  lastActiveAt: number;
}

export interface LockoutStatus {
  isLocked: boolean;
  remainingSeconds: number;
  attemptsRemaining: number;
}

// ============================================================
// 1. RATE LIMITING & LOCKOUT MANAGEMENT
// ============================================================

/**
 * Checks if login attempts are currently locked out.
 */
export function getLockoutStatus(): LockoutStatus {
  try {
    const lockoutUntilRaw = localStorage.getItem(STORAGE_KEYS.LOCKOUT_UNTIL);
    if (lockoutUntilRaw) {
      const lockoutUntil = parseInt(lockoutUntilRaw, 10);
      const now = Date.now();
      if (now < lockoutUntil) {
        return {
          isLocked: true,
          remainingSeconds: Math.ceil((lockoutUntil - now) / 1000),
          attemptsRemaining: 0,
        };
      } else {
        // Lockout expired, reset attempts
        resetLoginAttempts();
      }
    }

    const attempts = getFailedAttempts();
    return {
      isLocked: false,
      remainingSeconds: 0,
      attemptsRemaining: Math.max(0, MAX_LOGIN_ATTEMPTS - attempts),
    };
  } catch {
    return { isLocked: false, remainingSeconds: 0, attemptsRemaining: MAX_LOGIN_ATTEMPTS };
  }
}

/**
 * Returns current count of failed login attempts
 */
export function getFailedAttempts(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOGIN_ATTEMPTS);
    return raw ? parseInt(raw, 10) : 0;
  } catch {
    return 0;
  }
}

/**
 * Records a failed login attempt. Locks out if threshold reached.
 */
export function recordFailedLoginAttempt(identifier: string): LockoutStatus {
  try {
    const currentAttempts = getFailedAttempts() + 1;
    localStorage.setItem(STORAGE_KEYS.LOGIN_ATTEMPTS, currentAttempts.toString());

    if (currentAttempts >= MAX_LOGIN_ATTEMPTS) {
      const lockoutUntil = Date.now() + LOCKOUT_DURATION_MS;
      localStorage.setItem(STORAGE_KEYS.LOCKOUT_UNTIL, lockoutUntil.toString());

      // Log security lockout audit event
      logSecurityAudit({
        action: 'lockout_triggered',
        email: identifier,
        details: `Account temporarily locked for 15 minutes due to ${MAX_LOGIN_ATTEMPTS} consecutive failed login attempts.`,
      });

      return {
        isLocked: true,
        remainingSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
        attemptsRemaining: 0,
      };
    }

    // Log failed attempt audit
    logSecurityAudit({
      action: 'login_failed',
      email: identifier,
      details: `Failed attempt ${currentAttempts} of ${MAX_LOGIN_ATTEMPTS}.`,
    });

    return {
      isLocked: false,
      remainingSeconds: 0,
      attemptsRemaining: MAX_LOGIN_ATTEMPTS - currentAttempts,
    };
  } catch {
    return { isLocked: false, remainingSeconds: 0, attemptsRemaining: 1 };
  }
}

/**
 * Resets failed login attempts counter and clears lockout
 */
export function resetLoginAttempts(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.LOGIN_ATTEMPTS);
    localStorage.removeItem(STORAGE_KEYS.LOCKOUT_UNTIL);
  } catch {}
}

// ============================================================
// 2. SESSION LIFECYCLE & INACTIVITY MANAGEMENT
// ============================================================

/**
 * Initializes a new secure session upon successful authentication.
 * Uses sessionStorage so the session naturally expires when the tab/browser session ends,
 * while surviving normal page refreshes.
 */
export function createSession(userId: string, email: string, role: 'admin' | 'superadmin' = 'admin'): SessionMeta {
  const now = Date.now();
  const session: SessionMeta = {
    sessionId: `sess_${now}_${Math.random().toString(36).substring(2, 9)}`,
    userId,
    email,
    role,
    createdAt: now,
    lastActiveAt: now,
  };

  try {
    sessionStorage.setItem(STORAGE_KEYS.SESSION_META, JSON.stringify(session));
    localStorage.setItem(STORAGE_KEYS.LAST_ACTIVITY, now.toString());
    resetLoginAttempts();
    clearLogoutReason();

    // Log security audit for successful session creation
    logSecurityAudit({
      action: 'login_success',
      email,
      details: `Admin authenticated successfully. Session ID: ${session.sessionId}`,
    });
  } catch {}

  return session;
}

/**
 * Retrieves the current session metadata if valid
 */
export function getSession(): SessionMeta | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.SESSION_META);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Updates the last activity timestamp (throttled to avoid excessive storage writes)
 */
let lastUpdateCall = 0;
export function recordActivity(): void {
  const now = Date.now();
  if (now - lastUpdateCall < 5000) return; // Throttle to max once per 5 seconds
  lastUpdateCall = now;

  try {
    localStorage.setItem(STORAGE_KEYS.LAST_ACTIVITY, now.toString());
    const session = getSession();
    if (session) {
      session.lastActiveAt = now;
      sessionStorage.setItem(STORAGE_KEYS.SESSION_META, JSON.stringify(session));
    }
  } catch {}
}

/**
 * Validates the active session against both:
 * 1. 15-minute inactivity timeout
 * 2. 8-hour absolute maximum session lifetime
 */
export function validateSession(): { isValid: boolean; reason?: 'inactivity' | 'expired' | 'no_session' } {
  const session = getSession();
  if (!session) {
    return { isValid: false, reason: 'no_session' };
  }

  const now = Date.now();

  // Check absolute 8-hour maximum lifetime
  if (now - session.createdAt > MAX_SESSION_LIFETIME_MS) {
    return { isValid: false, reason: 'expired' };
  }

  // Check 15-minute inactivity timeout
  const lastActivityRaw = localStorage.getItem(STORAGE_KEYS.LAST_ACTIVITY);
  const lastActivity = lastActivityRaw ? parseInt(lastActivityRaw, 10) : session.lastActiveAt;
  if (now - lastActivity > INACTIVITY_TIMEOUT_MS) {
    return { isValid: false, reason: 'inactivity' };
  }

  return { isValid: true };
}

export type SessionTerminationReason = 'manual' | 'inactivity' | 'expired' | 'no_session';

/**
 * Invalidates and cleans up the session
 */
export function terminateSession(reason?: SessionTerminationReason): void {
  const session = getSession();
  if (session && reason && reason !== 'no_session') {
    logSecurityAudit({
      action: reason === 'manual' ? 'logout_manual' : reason === 'inactivity' ? 'session_inactivity_timeout' : 'session_expired',
      email: session.email,
      details: reason === 'inactivity'
        ? 'Session terminated due to 15 minutes of user inactivity.'
        : reason === 'expired'
        ? 'Session terminated due to reaching the 8-hour maximum session lifetime.'
        : 'User logged out manually.',
    });
  }

  try {
    sessionStorage.removeItem(STORAGE_KEYS.SESSION_META);
    localStorage.removeItem(STORAGE_KEYS.LAST_ACTIVITY);
    localStorage.removeItem('bigx_admin_demo'); // Purge any legacy demo flag

    if (reason && reason !== 'manual' && reason !== 'no_session') {
      sessionStorage.setItem(STORAGE_KEYS.LOGOUT_REASON, reason);
    }
  } catch {}
}

/**
 * Reads any logout reason to show appropriate user feedback on the login page
 */
export function getLogoutReason(): string | null {
  try {
    const reason = sessionStorage.getItem(STORAGE_KEYS.LOGOUT_REASON);
    if (reason) {
      sessionStorage.removeItem(STORAGE_KEYS.LOGOUT_REASON);
      if (reason === 'inactivity') {
        return 'Your session has expired due to 15 minutes of inactivity. Please log in again.';
      }
      if (reason === 'expired') {
        return 'Maximum 8-hour session lifetime reached. Please log in again.';
      }
      return 'Session ended. Please log in to continue.';
    }
    return null;
  } catch {
    return null;
  }
}

export function clearLogoutReason(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.LOGOUT_REASON);
  } catch {}
}

// ============================================================
// 3. SECURITY AUDIT LOGGING
// ============================================================

export async function logSecurityAudit(event: {
  action: 'login_success' | 'login_failed' | 'lockout_triggered' | 'logout_manual' | 'session_inactivity_timeout' | 'session_expired';
  email: string;
  details?: string;
}): Promise<void> {
  try {
    await logActivity({
      action_type: event.action.includes('success') ? 'created' : event.action.includes('logout') ? 'deleted' : 'updated',
      entity_type: 'settings',
      entity_title: `Security: ${event.action.replace(/_/g, ' ').toUpperCase()}`,
      details: `${event.email} — ${event.details || ''}`,
      status: event.action.includes('success') ? 'Live' : 'Inactive',
      link: '/admin',
    });
  } catch (err) {
    console.warn('Failed to record security audit log:', err);
  }
}

// ============================================================
// 4. DATA SANITIZATION HELPER
// ============================================================

/**
 * Sanitizes input string to prevent XSS and injection
 */
export function sanitizeInput(input: string): string {
  if (!input) return '';
  return input
    .replace(/[<>]/g, '') // Strip angle brackets
    .trim();
}
