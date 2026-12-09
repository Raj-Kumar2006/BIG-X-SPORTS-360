// Supabase Edge Function: admin-otp
// Production server-side security for BIG X SPORTS 360 Admin Auth:
// - Server-side brute-force rate limiting (IP + action scoped)
// - One-time OTP challenge nonce replay protection
// - Constant-time HMAC-SHA256 verification for admin code, login OTP, and password reset OTP

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { LOGO_BASE64 } from './logoData.ts';

const cachedLogoBase64: string = LOGO_BASE64;

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type OtpAction =
  | 'config'
  | 'verify-admin-code'
  | 'send-login-otp'
  | 'verify-login-otp'
  | 'send-reset-otp'
  | 'reset-password';

interface OtpRequest {
  action: OtpAction;
  code?: string;
  codeToken?: string;
  email?: string;
  password?: string;
  otp?: string;
  challengeToken?: string;
  newPassword?: string;
  useSandboxSender?: boolean;
}

interface CodeGatePayload {
  purpose: 'code-gate';
  exp: number;
}

interface ChallengePayload {
  nonce: string;
  email: string;
  purpose: 'login' | 'reset';
  exp: number;
  otpHash: string;
}

interface RateLimitEntry {
  failures: number;
  resetAt: number;
}

const encoder = new TextEncoder();
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES_PER_WINDOW = 6;
const rateLimitStore = new Map<string, RateLimitEntry>();
const consumedNonces = new Map<string, number>();

function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('cf-connecting-ip') ?? 'unknown';
}

function pruneSecurityMaps(now: number): void {
  if (rateLimitStore.size > 500) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (v.resetAt <= now) rateLimitStore.delete(k);
    }
  }
  if (consumedNonces.size > 500) {
    for (const [nonce, exp] of consumedNonces.entries()) {
      if (exp <= now) consumedNonces.delete(nonce);
    }
  }
}

function checkRateLimit(key: string): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  pruneSecurityMaps(now);
  const entry = rateLimitStore.get(key);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true };
  }
  if (entry.failures >= MAX_FAILURES_PER_WINDOW) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true };
}

function recordRateFailure(key: string): void {
  const now = Date.now();
  const entry = rateLimitStore.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(key, { failures: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    entry.failures += 1;
  }
}

function clearRateFailure(key: string): void {
  rateLimitStore.delete(key);
}

function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json', ...extraHeaders },
  });
}

function toBase64Url(bytes: Uint8Array): string {
  const bin = String.fromCharCode(...bytes);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSixDigitOtp(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + (buf[0] % 900000));
}

async function signPayload(secret: string, payload: unknown): Promise<string> {
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = await hmacHex(secret, payloadB64);
  return `${payloadB64}.${signature}`;
}

async function verifySignedPayload<T>(secret: string, token: string): Promise<T | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, providedSig] = parts;
  const expectedSig = await hmacHex(secret, payloadB64);
  if (!constantTimeEqual(providedSig, expectedSig)) return null;

  try {
    return JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64))) as T;
  } catch {
    return null;
  }
}

async function verifyCodeGateToken(
  secret: string,
  codeToken?: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!codeToken) {
    return { ok: false, message: 'Admin security code verification is required first.' };
  }
  const payload = await verifySignedPayload<CodeGatePayload>(secret, codeToken);
  if (!payload || payload.purpose !== 'code-gate') {
    return { ok: false, message: 'Invalid admin code session. Please re-enter the admin code.' };
  }
  if (Date.now() > payload.exp) {
    return { ok: false, message: 'Admin code session expired. Please re-enter the admin code.' };
  }
  return { ok: true };
}

async function createChallengeToken(
  secret: string,
  email: string,
  purpose: 'login' | 'reset',
  otp: string,
  ttlMs: number
): Promise<string> {
  const exp = Date.now() + ttlMs;
  const nonce = crypto.randomUUID();
  const otpHash = await hmacHex(secret, `${otp}:${nonce}:${email}:${purpose}:${exp}`);
  const payload: ChallengePayload = { nonce, email, purpose, exp, otpHash };
  return signPayload(secret, payload);
}

async function verifyAndConsumeChallengeToken(
  secret: string,
  token: string,
  expectedEmail: string,
  expectedPurpose: 'login' | 'reset',
  submittedOtp: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const payload = await verifySignedPayload<ChallengePayload>(secret, token);
  if (!payload) {
    return { ok: false, message: 'Invalid or tampered OTP session. Please request a new OTP.' };
  }

  if (payload.email !== expectedEmail || payload.purpose !== expectedPurpose) {
    return { ok: false, message: 'OTP session does not match this action.' };
  }

  const now = Date.now();
  if (now > payload.exp) {
    return { ok: false, message: 'OTP has expired. Please request a new code.' };
  }

  if (consumedNonces.has(payload.nonce)) {
    return { ok: false, message: 'This OTP has already been used. Request a new code.' };
  }

  const cleanOtp = submittedOtp.replace(/\D/g, '');
  if (cleanOtp.length !== 6) {
    return { ok: false, message: 'Enter all 6 digits of the OTP.' };
  }

  const candidateHash = await hmacHex(
    secret,
    `${cleanOtp}:${payload.nonce}:${payload.email}:${payload.purpose}:${payload.exp}`
  );
  if (!constantTimeEqual(candidateHash, payload.otpHash)) {
    return { ok: false, message: 'Incorrect OTP code. Please check your email and try again.' };
  }

  // Mark OTP challenge as single-use
  consumedNonces.set(payload.nonce, payload.exp);
  return { ok: true };
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendOtpEmail(params: {
  resendApiKey: string;
  from: string;
  to: string;
  otp: string;
  purpose: 'login' | 'reset';
  expiresMinutes: number;
}): Promise<{ id: string }> {
  const isReset = params.purpose === 'reset';
  const subject = isReset
    ? 'Password Reset OTP — BIG X SPORTS 360'
    : 'Login Verification OTP — BIG X SPORTS 360';
  const title = isReset ? 'Reset Your Admin Password' : 'Admin Verification Code';
  const note = isReset
    ? 'Enter the 6-digit verification code below to reset your BIG X SPORTS 360 Admin password.'
    : 'Enter the 6-digit verification code below to complete your sign in to BIG X SPORTS 360 Admin.';

  const logoHtml = cachedLogoBase64
    ? `<img src="cid:bigx-logo" alt="BIG X SPORTS 360" height="36" style="display:block;height:36px;width:auto;border:0;" />`
    : `<span style="font-size:16px;font-weight:800;letter-spacing:0.04em;color:#ffffff;">BIG X <span style="color:#e11d48;">SPORTS 360</span></span>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:500px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
          <tr>
            <td style="padding:22px 28px;background-color:#0f172b;border-bottom:3px solid #e11d48;">
              ${logoHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 10px;font-size:20px;line-height:1.3;font-weight:700;color:#0f172b;">
                ${title}
              </h1>
              <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#475569;">
                ${note}
              </p>
              <div style="margin:0 0 22px;padding:18px;background-color:#0f172b;border-radius:10px;text-align:center;">
                <span style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#ffffff;">
                  ${params.otp}
                </span>
              </div>
              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                This code expires in ${params.expiresMinutes} minutes. If you did not request this code, you can ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;line-height:1.6;color:#64748b;">
              &copy; 2026 BIG X SPORTS 360 &bull; <a href="mailto:support@bigxsports360.com" style="color:#e11d48;text-decoration:none;">support@bigxsports360.com</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `BIG X SPORTS 360\n\n${title}\n\n${note}\n\nVerification Code: ${params.otp}\n\nThis code expires in ${params.expiresMinutes} minutes.\nQuestions? Contact support@bigxsports360.com`;

  const body: Record<string, unknown> = {
    from: params.from,
    to: [params.to],
    reply_to: ['support@bigxsports360.com'],
    subject,
    html,
    text,
  };

  if (cachedLogoBase64) {
    body.attachments = [
      {
        filename: 'logo.png',
        content: cachedLogoBase64,
        content_id: 'bigx-logo',
      },
    ];
  }

  const sendWithFrom = async (sender: string): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> => {
    const payload = { ...body, from: sender };
    for (let attempt = 0; attempt <= 2; attempt++) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${params.resendApiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': `otp-${params.purpose}-${crypto.randomUUID()}`,
        },
        body: JSON.stringify(payload),
      });

      if ((res.status === 429 || res.status >= 500) && attempt < 2) {
        await sleep(500 * Math.pow(2, attempt));
        continue;
      }

      const data = await res.json();
      return { ok: res.ok, status: res.status, data };
    }
    throw new Error('Failed to dispatch OTP email.');
  };

  let response = await sendWithFrom(params.from);

  // If custom domain is not verified yet, fall back cleanly to onboarding@resend.dev
  if (!response.ok && response.status === 403 && !params.from.includes('onboarding@resend.dev')) {
    response = await sendWithFrom('BIGX SPORTS 360 <onboarding@resend.dev>');
  }

  if (!response.ok) {
    throw new Error(
      (response.data?.message as string) || `Resend returned ${response.status}`
    );
  }

  return { id: String(response.data.id) };
}

async function resolveExpectedAdminCode(supabaseUrl: string, serviceRoleKey: string): Promise<string> {
  try {
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await adminClient
      .from('website_settings')
      .select('setting_value')
      .eq('setting_key', 'admin_security_pin')
      .maybeSingle();

    const dbPin = data?.setting_value?.trim();
    if (!error && dbPin && /^\d{6}$/.test(dbPin)) {
      return dbPin;
    }
  } catch {
    // Fall back to environment secret if DB lookup fails
  }

  return (Deno.env.get('ADMIN_ACCESS_CODE') ?? '').trim();
}

function maskEmailAddress(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return 'admin@bigxsports360.com';
  const visible = local.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(4, local.length - 2))}@${domain}`;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const fixedAdminEmail = (Deno.env.get('ADMIN_LOGIN_EMAIL') ?? '')
    .trim()
    .toLowerCase();
  if (!fixedAdminEmail) {
    return jsonResponse({ error: 'ADMIN_LOGIN_EMAIL secret is not configured.' }, 500);
  }
  const maskedEmail = maskEmailAddress(fixedAdminEmail);

  let body: OtpRequest;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  if (body.action === 'config') {
    return jsonResponse({ ok: true, maskedEmail });
  }

  const clientIp = getClientIp(req);
  const rateKey = `${clientIp}:${body.action}`;
  const rateCheck = checkRateLimit(rateKey);
  if (!rateCheck.allowed) {
    return jsonResponse(
      {
        error: `Too many failed attempts. Please wait ${Math.ceil(rateCheck.retryAfterSec / 60)} minute(s) before trying again.`,
      },
      429,
      { 'Retry-After': String(rateCheck.retryAfterSec) }
    );
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  const otpSecret =
    Deno.env.get('ADMIN_OTP_SECRET') || serviceRoleKey || resendApiKey;

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey || !resendApiKey || !otpSecret) {
    return jsonResponse(
      { error: 'Required Supabase or Resend environment secrets are not configured.' },
      500
    );
  }

  // Step 1: Server-side Admin Security Code verification
  if (body.action === 'verify-admin-code') {
    const cleanCode = (body.code ?? '').replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      return jsonResponse({ error: 'Please enter all 6 digits of the admin code.' }, 400);
    }

    const expectedCode = await resolveExpectedAdminCode(supabaseUrl, serviceRoleKey);
    if (!constantTimeEqual(cleanCode, expectedCode)) {
      recordRateFailure(rateKey);
      return jsonResponse({ error: 'Incorrect admin security code.' }, 401);
    }

    clearRateFailure(rateKey);
    const codeToken = await signPayload(otpSecret, {
      purpose: 'code-gate',
      exp: Date.now() + 15 * 60 * 1000,
    } satisfies CodeGatePayload);

    return jsonResponse({
      ok: true,
      codeToken,
      maskedEmail,
    });
  }

  // Require valid signed codeToken on all subsequent endpoints
  const codeGate = await verifyCodeGateToken(otpSecret, body.codeToken);
  if (!codeGate.ok) {
    return jsonResponse({ error: codeGate.message }, 401);
  }

  const rawSubmitted = (body.email ?? '').trim().toLowerCase();
  if (rawSubmitted && rawSubmitted !== fixedAdminEmail && rawSubmitted !== maskedEmail.toLowerCase()) {
    return jsonResponse(
      { error: 'Unauthorized email address for admin login.' },
      403
    );
  }

  const fromAddress = body.useSandboxSender
    ? 'BIGX SPORTS 360 <onboarding@resend.dev>'
    : Deno.env.get('RESEND_DEFAULT_FROM') ??
      'BIGX SPORTS 360 <updates@mail.bigxsports360.com>';

  try {
    if (body.action === 'send-login-otp') {
      const password = body.password ?? '';
      if (!password) {
        return jsonResponse({ error: 'Password is required.' }, 400);
      }

      const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: authData, error: authError } = await anonClient.auth.signInWithPassword({
        email: fixedAdminEmail,
        password,
      });

      if (authError || !authData.user) {
        recordRateFailure(rateKey);
        return jsonResponse({ error: 'Incorrect password for admin account.' }, 401);
      }

      clearRateFailure(rateKey);
      const otp = generateSixDigitOtp();
      const challengeToken = await createChallengeToken(
        otpSecret,
        fixedAdminEmail,
        'login',
        otp,
        5 * 60 * 1000
      );

      await sendOtpEmail({
        resendApiKey,
        from: fromAddress,
        to: fixedAdminEmail,
        otp,
        purpose: 'login',
        expiresMinutes: 5,
      });

      return jsonResponse({
        ok: true,
        email: maskedEmail,
        challengeToken,
        expiresInSeconds: 300,
      });
    }

    if (body.action === 'verify-login-otp') {
      if (!body.challengeToken || !body.otp) {
        return jsonResponse({ error: 'OTP and verification session are required.' }, 400);
      }

      const check = await verifyAndConsumeChallengeToken(
        otpSecret,
        body.challengeToken,
        fixedAdminEmail,
        'login',
        body.otp
      );
      if (!check.ok) {
        recordRateFailure(rateKey);
        return jsonResponse({ error: check.message }, 401);
      }

      clearRateFailure(rateKey);
      return jsonResponse({ ok: true, verified: true, email: fixedAdminEmail });
    }

    if (body.action === 'send-reset-otp') {
      const otp = generateSixDigitOtp();
      const challengeToken = await createChallengeToken(
        otpSecret,
        fixedAdminEmail,
        'reset',
        otp,
        10 * 60 * 1000
      );

      await sendOtpEmail({
        resendApiKey,
        from: fromAddress,
        to: fixedAdminEmail,
        otp,
        purpose: 'reset',
        expiresMinutes: 10,
      });

      return jsonResponse({
        ok: true,
        email: maskedEmail,
        challengeToken,
        expiresInSeconds: 600,
      });
    }

    if (body.action === 'reset-password') {
      if (!body.challengeToken || !body.otp || !body.newPassword) {
        return jsonResponse(
          { error: 'OTP, verification session, and new password are required.' },
          400
        );
      }

      if (body.newPassword.length < 8) {
        return jsonResponse(
          { error: 'New password must be at least 8 characters long.' },
          400
        );
      }

      const check = await verifyAndConsumeChallengeToken(
        otpSecret,
        body.challengeToken,
        fixedAdminEmail,
        'reset',
        body.otp
      );
      if (!check.ok) {
        recordRateFailure(rateKey);
        return jsonResponse({ error: check.message }, 401);
      }

      clearRateFailure(rateKey);
      const adminClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const { data: usersPage, error: listErr } = await adminClient.auth.admin.listUsers({
        page: 1,
        perPage: 200,
      });
      if (listErr) {
        return jsonResponse({ error: 'Unable to look up admin user.' }, 500);
      }

      const existingUser = usersPage.users.find(
        (u) => (u.email ?? '').toLowerCase() === fixedAdminEmail
      );

      if (existingUser) {
        const { error: updateErr } = await adminClient.auth.admin.updateUserById(existingUser.id, {
          password: body.newPassword,
          email_confirm: true,
        });
        if (updateErr) {
          return jsonResponse({ error: updateErr.message }, 500);
        }
      } else {
        const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
          email: fixedAdminEmail,
          password: body.newPassword,
          email_confirm: true,
        });
        if (createErr || !created.user) {
          return jsonResponse(
            { error: createErr?.message || 'Failed to provision admin user.' },
            500
          );
        }
        await adminClient.from('admin_profiles').upsert(
          { user_id: created.user.id, role: 'superadmin' },
          { onConflict: 'user_id' }
        );
      }

      return jsonResponse({ ok: true, updated: true });
    }

    return jsonResponse({ error: 'Unsupported action.' }, 400);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return jsonResponse({ error: message }, 500);
  }
});
