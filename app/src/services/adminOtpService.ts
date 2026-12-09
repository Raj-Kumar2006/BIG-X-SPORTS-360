// Client helper for calling the `admin-otp` Supabase Edge Function
import { supabase } from '../lib/supabase';

export const DEFAULT_MASKED_ADMIN_EMAIL = 'ra•••••••••••••@gmail.com';

interface CodeVerifyResponse {
  ok: boolean;
  codeToken: string;
  maskedEmail?: string;
  isDevTestMode?: boolean;
}

interface OtpChallengeResponse {
  ok: boolean;
  email: string;
  challengeToken: string;
  expiresInSeconds: number;
  devTestOtp?: string;
  isDevTestMode?: boolean;
}

interface OtpVerifyResponse {
  ok: boolean;
  verified?: boolean;
  updated?: boolean;
  email?: string;
  maskedEmail?: string;
}

class EdgeFunctionUnreachableError extends Error {}

// Localhost-only test state used ONLY when `import.meta.env.DEV` AND `admin-otp` Edge Function is not deployed yet
const DEV_TEST_KEY = 'bigx_dev_auth_test_state';

function getDevAuthState(): { pin: string; password: string; activeOtp?: string; purpose?: 'login' | 'reset' } {
  const localPin =
    localStorage.getItem('bigx_security_pin')?.trim() ||
    (import.meta.env.VITE_DEV_ADMIN_PIN || '').trim();
  const envPw = (import.meta.env.VITE_DEV_ADMIN_PASSWORD || '').trim();
  try {
    const raw = sessionStorage.getItem(DEV_TEST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        pin: localPin,
        password: parsed.password || envPw,
        activeOtp: parsed.activeOtp,
        purpose: parsed.purpose,
      };
    }
  } catch {
    // Ignore storage read error
  }
  return { pin: localPin, password: envPw };
}

function saveDevAuthState(state: { password: string; activeOtp?: string; purpose?: 'login' | 'reset' }): void {
  try {
    sessionStorage.setItem(DEV_TEST_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write error
  }
}

async function invokeOtpFunction<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T & { error?: string }>('admin-otp', {
    body,
  });

  if (error) {
    let detailedMessage = error.message;
    const context = (error as { context?: Response }).context;
    if (context && typeof context.json === 'function') {
      try {
        const parsed = await context.clone().json();
        if (parsed?.error) {
          detailedMessage = String(parsed.error);
        }
      } catch {
        // Ignore JSON parse error
      }
    }

    if (
      detailedMessage.includes('Failed to send a request to the Edge Function') ||
      detailedMessage.includes('Requested function was not found') ||
      detailedMessage.includes('404')
    ) {
      throw new EdgeFunctionUnreachableError(
        'Server verification requires the `admin-otp` Supabase Edge Function to be deployed.'
      );
    }

    throw new Error(detailedMessage || 'Verification request failed.');
  }

  if (!data || (data as { ok?: boolean }).ok === false) {
    throw new Error((data as { error?: string })?.error || 'Unexpected verification response.');
  }

  return data;
}

export async function fetchMaskedAdminEmail(): Promise<string> {
  try {
    const res = await invokeOtpFunction<OtpVerifyResponse>({ action: 'config' });
    return res.maskedEmail || DEFAULT_MASKED_ADMIN_EMAIL;
  } catch {
    return DEFAULT_MASKED_ADMIN_EMAIL;
  }
}

export async function verifyAdminAccessCode(code: string): Promise<CodeVerifyResponse> {
  const cleanCode = code.replace(/\D/g, '');
  try {
    return await invokeOtpFunction<CodeVerifyResponse>({
      action: 'verify-admin-code',
      code: cleanCode,
    });
  } catch (err) {
    if (import.meta.env.DEV && err instanceof EdgeFunctionUnreachableError) {
      const state = getDevAuthState();
      if (cleanCode !== state.pin) {
        throw new Error('Incorrect admin access code.');
      }
      return {
        ok: true,
        codeToken: 'dev-local-code-token',
        maskedEmail: DEFAULT_MASKED_ADMIN_EMAIL,
        isDevTestMode: true,
      };
    }
    throw err;
  }
}

export async function requestLoginOtp(params: {
  codeToken: string;
  email: string;
  password: string;
  useSandboxSender?: boolean;
}): Promise<OtpChallengeResponse> {
  try {
    return await invokeOtpFunction<OtpChallengeResponse>({
      action: 'send-login-otp',
      codeToken: params.codeToken,
      email: params.email,
      password: params.password,
      useSandboxSender: params.useSandboxSender ?? false,
    });
  } catch (err) {
    if (import.meta.env.DEV && err instanceof EdgeFunctionUnreachableError) {
      const state = getDevAuthState();
      if (params.password !== state.password) {
        throw new Error('Incorrect password for admin account.');
      }
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      saveDevAuthState({ password: state.password, activeOtp: otp, purpose: 'login' });
      return {
        ok: true,
        email: DEFAULT_MASKED_ADMIN_EMAIL,
        challengeToken: 'dev-local-login-challenge',
        expiresInSeconds: 300,
        devTestOtp: otp,
        isDevTestMode: true,
      };
    }
    throw err;
  }
}

export async function verifyLoginOtp(params: {
  codeToken: string;
  email: string;
  otp: string;
  challengeToken: string;
}): Promise<OtpVerifyResponse> {
  try {
    return await invokeOtpFunction<OtpVerifyResponse>({
      action: 'verify-login-otp',
      codeToken: params.codeToken,
      email: params.email,
      otp: params.otp,
      challengeToken: params.challengeToken,
    });
  } catch (err) {
    if (import.meta.env.DEV && err instanceof EdgeFunctionUnreachableError) {
      const state = getDevAuthState();
      if (params.challengeToken !== 'dev-local-login-challenge' || state.purpose !== 'login') {
        throw new Error('Verification session expired. Request a new OTP.');
      }
      if (params.otp.replace(/\D/g, '') !== state.activeOtp) {
        throw new Error('Incorrect test OTP code.');
      }
      saveDevAuthState({ password: state.password });
      return {
        ok: true,
        verified: true,
        email: 'admin@bigxsports360.com',
      };
    }
    throw err;
  }
}

export async function requestPasswordResetOtp(params: {
  codeToken: string;
  email: string;
  useSandboxSender?: boolean;
}): Promise<OtpChallengeResponse> {
  try {
    return await invokeOtpFunction<OtpChallengeResponse>({
      action: 'send-reset-otp',
      codeToken: params.codeToken,
      email: params.email,
      useSandboxSender: params.useSandboxSender ?? false,
    });
  } catch (err) {
    if (import.meta.env.DEV && err instanceof EdgeFunctionUnreachableError) {
      const state = getDevAuthState();
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      saveDevAuthState({ password: state.password, activeOtp: otp, purpose: 'reset' });
      return {
        ok: true,
        email: DEFAULT_MASKED_ADMIN_EMAIL,
        challengeToken: 'dev-local-reset-challenge',
        expiresInSeconds: 600,
        devTestOtp: otp,
        isDevTestMode: true,
      };
    }
    throw err;
  }
}

export async function confirmPasswordResetWithOtp(params: {
  codeToken: string;
  email: string;
  otp: string;
  challengeToken: string;
  newPassword: string;
}): Promise<OtpVerifyResponse> {
  try {
    return await invokeOtpFunction<OtpVerifyResponse>({
      action: 'reset-password',
      codeToken: params.codeToken,
      email: params.email,
      otp: params.otp,
      challengeToken: params.challengeToken,
      newPassword: params.newPassword,
    });
  } catch (err) {
    if (import.meta.env.DEV && err instanceof EdgeFunctionUnreachableError) {
      const state = getDevAuthState();
      if (params.challengeToken !== 'dev-local-reset-challenge' || state.purpose !== 'reset') {
        throw new Error('Reset session expired. Request a new OTP.');
      }
      if (params.otp.replace(/\D/g, '') !== state.activeOtp) {
        throw new Error('Incorrect test OTP code.');
      }
      saveDevAuthState({ password: params.newPassword });
      return { ok: true, updated: true };
    }
    throw err;
  }
}
