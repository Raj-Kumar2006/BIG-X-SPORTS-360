import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  DEFAULT_MASKED_ADMIN_EMAIL,
  fetchMaskedAdminEmail,
  verifyAdminAccessCode,
  requestLoginOtp,
  verifyLoginOtp,
  requestPasswordResetOtp,
  confirmPasswordResetWithOtp,
} from '../../services/adminOtpService';
import {
  getLockoutStatus,
  recordFailedLoginAttempt,
  getLogoutReason,
  type LockoutStatus,
} from '../../services/securityService';
import {
  Eye,
  EyeOff,
  AlertCircle,
  AlertTriangle,
  Loader2,
  Clock,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Lock,
  Mail,
  RotateCcw,
} from 'lucide-react';
import { cn } from '../../lib/utils';

type LoginStep = 'code' | 'credentials' | 'login-otp' | 'reset-request' | 'reset-verify';

const EMPTY_SIX = ['', '', '', '', '', ''];

interface SequentialCodeInputProps {
  digits: string[];
  onChange: (next: string[]) => void;
  onComplete?: (code: string) => void;
  disabled?: boolean;
  masked?: boolean;
  hasError?: boolean;
  labelPrefix: string;
  autoFocus?: boolean;
}

/**
 * Strictly sequential 6-digit input grid:
 * Slot N+1 remains locked until slots 0..N contain digits.
 */
function SequentialCodeInput({
  digits,
  onChange,
  onComplete,
  disabled = false,
  masked = false,
  hasError = false,
  labelPrefix,
  autoFocus = false,
}: SequentialCodeInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const firstEmptyIndex = digits.findIndex((d) => d === '');
  const activeSlot = firstEmptyIndex === -1 ? 5 : firstEmptyIndex;

  useEffect(() => {
    if (autoFocus && !disabled) {
      const timer = setTimeout(() => refs.current[activeSlot]?.focus(), 80);
      return () => clearTimeout(timer);
    }
  }, [autoFocus, disabled, activeSlot]);

  const focusSlot = (index: number) => {
    requestAnimationFrame(() => refs.current[index]?.focus());
  };

  const handleInput = (index: number, raw: string) => {
    if (disabled || index > activeSlot) return;

    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned && raw !== '') return;

    const next = [...digits];

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6 - index).split('');
      chars.forEach((char, offset) => {
        next[index + offset] = char;
      });
      onChange(next);
      const nextEmpty = next.findIndex((d) => d === '');
      focusSlot(nextEmpty === -1 ? 5 : nextEmpty);
      if (next.every(Boolean)) onComplete?.(next.join(''));
      return;
    }

    if (!cleaned) {
      for (let i = index; i < 6; i++) next[i] = '';
      onChange(next);
      focusSlot(Math.max(0, index));
      return;
    }

    next[index] = cleaned;
    onChange(next);

    if (index < 5) {
      focusSlot(index + 1);
    }
    if (next.every(Boolean)) {
      onComplete?.(next.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      if (next[index]) {
        for (let i = index; i < 6; i++) next[i] = '';
        onChange(next);
        focusSlot(index);
      } else if (index > 0) {
        for (let i = index - 1; i < 6; i++) next[i] = '';
        onChange(next);
        focusSlot(index - 1);
      }
      return;
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusSlot(index - 1);
    } else if (e.key === 'ArrowRight' && index < activeSlot) {
      e.preventDefault();
      focusSlot(index + 1);
    }
  };

  const handlePaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (disabled || index > activeSlot) return;

    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6 - index);
    if (!pasted) return;

    const next = [...digits];
    pasted.split('').forEach((char, offset) => {
      next[index + offset] = char;
    });
    onChange(next);
    const nextEmpty = next.findIndex((d) => d === '');
    focusSlot(nextEmpty === -1 ? 5 : nextEmpty);
    if (next.every(Boolean)) onComplete?.(next.join(''));
  };

  return (
    <div
      className="grid grid-cols-6 gap-2 sm:gap-2.5"
      onClick={(e) => {
        if (disabled) return;
        const target = e.target as HTMLElement;
        if (target.dataset?.locked === 'true') {
          focusSlot(activeSlot);
        }
      }}
    >
      {digits.map((digit, index) => {
        const isLocked = disabled || index > activeSlot;
        const isCurrent = !disabled && index === activeSlot;

        return (
          <div key={index} data-locked={isLocked ? 'true' : 'false'}>
            <input
              ref={(el) => {
                refs.current[index] = el;
              }}
              type={masked ? 'password' : 'text'}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={1}
              value={digit}
              tabIndex={isLocked ? -1 : 0}
              aria-label={`${labelPrefix} digit ${index + 1}`}
              onChange={(e) => handleInput(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={(e) => handlePaste(index, e)}
              disabled={isLocked}
              className={cn(
                'h-[52px] w-full rounded-xl border text-center font-mono text-lg font-bold outline-none transition-all duration-200 ease-out backdrop-blur-sm',
                digit && 'animate-digit-pop',
                hasError
                  ? 'border-rose-500/80 bg-rose-950/35 text-rose-300'
                  : isCurrent
                  ? 'scale-[1.03] border-[#e11d48] bg-white/[0.08] text-white shadow-[0_0_0_3px_rgba(225,29,72,0.2),0_10px_24px_-8px_rgba(225,29,72,0.4)]'
                  : digit
                  ? 'border-white/30 bg-white/[0.09] text-white hover:border-white/45'
                  : 'border-white/[0.08] bg-white/[0.02] text-slate-600 cursor-not-allowed'
              )}
            />
          </div>
        );
      })}
    </div>
  );
}

function getPasswordStrength(pw: string): { label: string; score: number; color: string } {
  if (!pw) return { label: '', score: 0, color: 'bg-white/10' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Weak', score: 1, color: 'bg-rose-500' };
  if (score === 2) return { label: 'Fair', score: 2, color: 'bg-amber-400' };
  return { label: 'Strong', score: 3, color: 'bg-emerald-400' };
}

export default function AdminLoginPage() {
  const { signIn, isAdmin, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState<LoginStep>('code');
  const [maskedAdminEmail, setMaskedAdminEmail] = useState(DEFAULT_MASKED_ADMIN_EMAIL);

  const [lockout, setLockout] = useState<LockoutStatus>(getLockoutStatus());
  const [logoutNotice, setLogoutNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);

  const [codeToken, setCodeToken] = useState<string | null>(null);
  const [codeDigits, setCodeDigits] = useState<string[]>([...EMPTY_SIX]);
  const [maskCode, setMaskCode] = useState(false);

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otpDigits, setOtpDigits] = useState<string[]>([...EMPTY_SIX]);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [devTestOtp, setDevTestOtp] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [loading, isAdmin, navigate]);

  useEffect(() => {
    const storedReason = getLogoutReason();
    if (storedReason) {
      setLogoutNotice(storedReason);
    } else if (location.state?.reason === 'inactivity') {
      setLogoutNotice('Session ended after 15 minutes of inactivity.');
    } else if (location.state?.reason === 'expired') {
      setLogoutNotice('Maximum 8-hour session lifetime reached. Please sign in again.');
    }
  }, [location]);

  useEffect(() => {
    fetchMaskedAdminEmail().then((masked) => {
      if (masked) setMaskedAdminEmail(masked);
    });
  }, []);

  useEffect(() => {
    if (!lockout.isLocked) return;
    const timer = setInterval(() => {
      const nextStatus = getLockoutStatus();
      setLockout(nextStatus);
      if (!nextStatus.isLocked) {
        clearInterval(timer);
        toast.info('Lockout Expired', 'You can try signing in again.');
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [lockout.isLocked, toast]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const triggerError = (msg: string) => {
    setError(msg);
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 450);
  };

  const formatSeconds = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Step 1: Server-side (or localhost dev fallback) Admin Code verification
  const handleVerifyAdminCode = async (submittedCode?: string) => {
    if (lockout.isLocked || submitting) return;

    const cleanCode = (submittedCode ?? codeDigits.join('')).replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      triggerError('Enter all 6 digits in sequence.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const res = await verifyAdminAccessCode(cleanCode);
      setCodeToken(res.codeToken);
      if (res.maskedEmail) setMaskedAdminEmail(res.maskedEmail);
      setStep('credentials');
    } catch (err: unknown) {
      const status = recordFailedLoginAttempt('admin_code');
      setLockout(status);
      setCodeDigits([...EMPTY_SIX]);
      const msg = err instanceof Error ? err.message : 'Incorrect access code.';
      triggerError(
        status.isLocked
          ? 'Too many failed attempts. Access locked for 15 minutes.'
          : msg
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Step 2: Verify Password & Trigger Login OTP
  const handleSendLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockout.isLocked || submitting) return;

    if (!codeToken) {
      setStep('code');
      triggerError('Please verify your access code first.');
      return;
    }
    if (!password.trim()) {
      triggerError('Password is required.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const res = await requestLoginOtp({
        codeToken,
        email: maskedAdminEmail,
        password,
      });
      setChallengeToken(res.challengeToken);
      setDevTestOtp(res.devTestOtp ?? null);
      setOtpDigits([...EMPTY_SIX]);
      setResendCooldown(30);
      setStep('login-otp');
      toast.success(
        res.isDevTestMode ? 'Test OTP Generated' : 'OTP Sent',
        res.isDevTestMode
          ? `Local test OTP: ${res.devTestOtp}`
          : `Login code sent to ${maskedAdminEmail}`
      );
    } catch (err: unknown) {
      const status = recordFailedLoginAttempt('admin_login');
      setLockout(status);
      const msg = err instanceof Error ? err.message : 'Unable to verify credentials.';
      if (msg.toLowerCase().includes('admin code')) {
        setCodeToken(null);
        setCodeDigits([...EMPTY_SIX]);
        setStep('code');
      }
      triggerError(
        status.isLocked
          ? 'Too many failed attempts. Access locked for 15 minutes.'
          : msg
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Step 3: Verify Login OTP & Open Admin Dashboard
  const handleVerifyLoginOtp = async (otpCode?: string) => {
    if (lockout.isLocked || submitting) return;

    const code = (otpCode ?? otpDigits.join('')).replace(/\D/g, '');
    if (code.length !== 6) {
      triggerError('Enter all 6 digits in sequence.');
      return;
    }
    if (!codeToken || !challengeToken) {
      triggerError('Verification session expired. Request a new OTP.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const verifyRes = await verifyLoginOtp({
        codeToken,
        email: maskedAdminEmail,
        otp: code,
        challengeToken,
      });

      const resolvedEmail = verifyRes.email || 'admin@bigxsports360.com';
      const { error: signInError } = await signIn(resolvedEmail, password);
      if (signInError) {
        triggerError(signInError.message);
        return;
      }

      setDevTestOtp(null);
      toast.success('Signed In', 'Welcome back to BIG X SPORTS 360.');
      navigate('/admin', { replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Incorrect OTP code.';
      setOtpDigits([...EMPTY_SIX]);
      triggerError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendLoginOtp = async () => {
    if (resendCooldown > 0 || submitting || !codeToken) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await requestLoginOtp({
        codeToken,
        email: maskedAdminEmail,
        password,
      });
      setChallengeToken(res.challengeToken);
      setDevTestOtp(res.devTestOtp ?? null);
      setOtpDigits([...EMPTY_SIX]);
      setResendCooldown(30);
      toast.info(
        res.isDevTestMode ? 'New Test OTP' : 'OTP Resent',
        res.isDevTestMode
          ? `Test OTP: ${res.devTestOtp}`
          : `Sent a fresh code to ${maskedAdminEmail}`
      );
    } catch (err: unknown) {
      triggerError(err instanceof Error ? err.message : 'Could not resend OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  // Reset Password: Request Email OTP
  const handleSendResetOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (lockout.isLocked || submitting || resendCooldown > 0) return;

    if (!codeToken) {
      setStep('code');
      triggerError('Please verify your access code first.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await requestPasswordResetOtp({
        codeToken,
        email: maskedAdminEmail,
      });
      setChallengeToken(res.challengeToken);
      setDevTestOtp(res.devTestOtp ?? null);
      setOtpDigits([...EMPTY_SIX]);
      setResendCooldown(30);
      setStep('reset-verify');
      toast.success(
        res.isDevTestMode ? 'Test Reset OTP' : 'Reset OTP Sent',
        res.isDevTestMode
          ? `Test Reset OTP: ${res.devTestOtp}`
          : `Code sent to ${maskedAdminEmail}`
      );
    } catch (err: unknown) {
      triggerError(err instanceof Error ? err.message : 'Failed to send reset OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  // Reset Password: Verify OTP & Update Password
  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const code = otpDigits.join('').replace(/\D/g, '');
    if (code.length !== 6) {
      triggerError('Enter all 6 digits in sequence.');
      return;
    }
    if (!codeToken || !challengeToken) {
      triggerError('Reset session expired. Request a new OTP.');
      return;
    }
    if (newPassword.length < 8) {
      triggerError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      triggerError('Passwords do not match.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await confirmPasswordResetWithOtp({
        codeToken,
        email: maskedAdminEmail,
        otp: code,
        challengeToken,
        newPassword,
      });

      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setOtpDigits([...EMPTY_SIX]);
      setChallengeToken(null);
      setDevTestOtp(null);
      setStep('credentials');
      toast.success('Password Updated', 'Sign in now with your new password.');
    } catch (err: unknown) {
      triggerError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070b14]">
        <Loader2 className="w-7 h-7 text-[#e11d48] animate-spin" />
      </div>
    );
  }

  const isResetFlow = step === 'reset-request' || step === 'reset-verify';
  const stepOrder = ['code', 'credentials', 'login-otp'] as const;
  const activeStepIndex = stepOrder.findIndex((s) => s === step);
  const strength = getPasswordStrength(newPassword);

  const stageLabel =
    step === 'code'
      ? 'Step 01 · Access Passcode'
      : step === 'credentials'
      ? 'Step 02 · Password'
      : step === 'login-otp'
      ? 'Step 03 · Email OTP'
      : 'Password Recovery';

  const stepLabels = [
    { id: 'code', short: 'Passcode' },
    { id: 'credentials', short: 'Sign In' },
    { id: 'login-otp', short: 'Verify OTP' },
  ] as const;

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between text-white antialiased"
      style={{
        background:
          'linear-gradient(152deg, #060913 0%, #0b1222 48%, #101b36 100%)',
      }}
    >
      {/* Unified Animated Theme Glows Across Entire Screen */}
      <div
        aria-hidden="true"
        className="animate-ambient-float pointer-events-none fixed -top-32 right-[-6%] h-[480px] w-[480px] rounded-full bg-[#2563eb]/20 blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="animate-ambient-float pointer-events-none fixed -bottom-32 left-[-6%] h-[460px] w-[460px] rounded-full bg-[#e11d48]/20 blur-[140px]"
        style={{ animationDelay: '-7s' }}
      />

      {/* Masked Architectural Dot-Grid Texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-25"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.2) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(circle at 38% 50%, black 18%, transparent 76%)',
          WebkitMaskImage: 'radial-gradient(circle at 38% 50%, black 18%, transparent 76%)',
        }}
      />

      {/* Animated Precision Stadium Radar Rings */}
      <svg
        aria-hidden="true"
        viewBox="0 0 720 720"
        fill="none"
        className="pointer-events-none fixed left-[10%] -bottom-40 h-[650px] w-[650px] opacity-25"
      >
        <defs>
          <linearGradient id="radarArc" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e11d48" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle cx="360" cy="360" r="320" stroke="white" strokeOpacity="0.1" strokeWidth="1" />
        <circle
          cx="360"
          cy="360"
          r="255"
          stroke="white"
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeDasharray="4 10"
          className="animate-radar-cw"
        />
        <circle
          cx="360"
          cy="360"
          r="190"
          stroke="url(#radarArc)"
          strokeWidth="1.6"
          className="animate-radar-ccw"
        />
        <circle cx="360" cy="360" r="120" stroke="white" strokeOpacity="0.12" strokeWidth="1" />
        <line x1="360" y1="24" x2="360" y2="56" stroke="white" strokeOpacity="0.2" strokeWidth="1" />
        <line x1="360" y1="664" x2="360" y2="696" stroke="white" strokeOpacity="0.2" strokeWidth="1" />
        <line x1="24" y1="360" x2="56" y2="360" stroke="white" strokeOpacity="0.2" strokeWidth="1" />
        <line x1="664" y1="360" x2="696" y2="360" stroke="white" strokeOpacity="0.2" strokeWidth="1" />
      </svg>

      {/* Top Navigation Header */}
      <header className="animate-header-in relative z-10 w-full max-w-[1200px] mx-auto px-5 sm:px-8 pt-6 flex items-center justify-between">
        <Link to="/" className="inline-block hover:opacity-90 transition-opacity">
          <img
            src="/logo.png"
            alt="BIG X SPORTS 360"
            className="h-9 sm:h-10 w-auto object-contain"
          />
        </Link>

        <Link
          to="/"
          className="group inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.1] text-xs font-medium text-slate-200 transition-all backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform duration-200" />
          Back to website
        </Link>
      </header>

      {/* Main Unified Workspace */}
      <main className="relative z-10 w-full max-w-[1120px] mx-auto px-5 sm:px-8 py-8 my-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* ================================================= */}
        {/* LEFT EDITORIAL SHOWCASE                           */}
        {/* ================================================= */}
        <div className="hidden lg:block lg:col-span-6 space-y-7 pr-4">
          <div
            className="animate-reveal-up inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.09] backdrop-blur-md text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            style={{ animationDelay: '60ms' }}
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#e11d48] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#e11d48]" />
            </span>
            BIG X SPORTS 360 &bull; ADMIN DESK
          </div>

          <h1
            className="animate-reveal-up text-4xl xl:text-[52px] font-extrabold tracking-[-0.03em] leading-[1.06]"
            style={{ animationDelay: '140ms' }}
          >
            <span className="text-white">Sports Media</span>
            <br />
            <span className="bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              Command Desk
            </span>
            <span className="text-[#e11d48]">.</span>
          </h1>

          <p
            className="animate-reveal-up text-[15px] text-slate-300/90 leading-relaxed max-w-md border-l-2 border-[#e11d48]/70 pl-4"
            style={{ animationDelay: '220ms' }}
          >
            Central publishing portal for BIG X SPORTS 360. Manage live cricket coverage, news stories, banners, and video playlists in real time.
          </p>

          <div
            className="animate-reveal-up pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-400 max-w-md"
            style={{ animationDelay: '300ms' }}
          >
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e11d48]" />
              Live Cricket Feed
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
              Editorial Desk
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Video Highlights
            </span>
          </div>
        </div>

        {/* ================================================= */}
        {/* RIGHT OPEN CARDLESS FORM COLUMN                   */}
        {/* ================================================= */}
        <div
          className="animate-reveal-up lg:col-span-6 w-full max-w-[400px] lg:max-w-none mx-auto lg:border-l lg:border-white/[0.08] lg:pl-14 xl:pl-16"
          style={{ animationDelay: '180ms' }}
        >
          <div className={cn('w-full max-w-[380px]', isShaking && 'animate-shake')}>
            {/* Clean Interactive Stepper */}
            <div className="mb-7">
              {isResetFlow ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-rose-400">
                    {stageLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setDevTestOtp(null);
                      setOtpDigits([...EMPTY_SIX]);
                      setStep('credentials');
                    }}
                    className="text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    Back to sign in
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-2">
                    {stepOrder.map((id, idx) => (
                      <div
                        key={id}
                        className={cn(
                          'h-[3px] rounded-full transition-all duration-300',
                          idx < activeStepIndex
                            ? 'bg-emerald-400'
                            : idx === activeStepIndex
                            ? 'bg-[#e11d48]'
                            : 'bg-white/[0.1]'
                        )}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold tracking-wide">
                    {stepLabels.map((item, idx) => (
                      <span
                        key={item.id}
                        className={cn(
                          'transition-colors',
                          idx < activeStepIndex
                            ? 'text-emerald-400'
                            : idx === activeStepIndex
                            ? 'text-white'
                            : 'text-slate-500'
                        )}
                      >
                        {item.short}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

              {/* Session Timeout Notice */}
              {logoutNotice && (
                <div className="mb-5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span className="flex-1 leading-relaxed">{logoutNotice}</span>
                  <button
                    type="button"
                    onClick={() => setLogoutNotice(null)}
                    aria-label="Dismiss notice"
                    className="text-amber-300 hover:text-white font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Lockout Banner */}
              {lockout.isLocked && (
                <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-semibold">
                    <span>Login temporarily locked</span>
                    <span className="inline-flex items-center gap-1 font-mono font-bold text-rose-300">
                      <Clock className="w-3.5 h-3.5" />
                      {formatSeconds(lockout.remainingSeconds)}
                    </span>
                  </div>
                  <p className="text-rose-200/80 leading-relaxed">
                    Too many failed attempts. Wait until the timer ends to retry.
                  </p>
                </div>
              )}

              {/* Inline Error Banner */}
              {error && (
                <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}

              {/* Animated Step Content */}
              <div key={step} className="animate-step-in">
                {/* ================================================= */}
                {/* STEP 1: SEQUENTIAL PASSCODE                       */}
                {/* ================================================= */}
                {step === 'code' && (
                  <div>
                    <h2 className="text-2xl font-extrabold text-white tracking-tight">
                      Unlock Admin Login
                    </h2>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      Enter your 6-digit security passcode from left to right.
                    </p>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleVerifyAdminCode();
                      }}
                      className="mt-6 space-y-5"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-slate-300">
                            Security passcode
                          </span>
                          <div className="flex items-center gap-3">
                            {codeDigits.some(Boolean) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCodeDigits([...EMPTY_SIX]);
                                  setError(null);
                                }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" /> Clear
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setMaskCode((prev) => !prev)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
                            >
                              {maskCode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              {maskCode ? 'Show' : 'Hide'}
                            </button>
                          </div>
                        </div>

                        <SequentialCodeInput
                          digits={codeDigits}
                          onChange={(next) => {
                            setCodeDigits(next);
                            setError(null);
                          }}
                          onComplete={(code) => handleVerifyAdminCode(code)}
                          disabled={lockout.isLocked || submitting}
                          masked={maskCode}
                          hasError={Boolean(error)}
                          labelPrefix="Security passcode"
                          autoFocus
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={codeDigits.some((d) => !d) || lockout.isLocked || submitting}
                          className="group w-full py-3 rounded-xl bg-gradient-to-b from-[#f43f5e] to-[#e11d48] hover:from-[#fb7185] hover:to-[#e11d48] active:scale-[0.99] disabled:from-[#e11d48]/35 disabled:to-[#be123c]/35 disabled:text-white/70 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_28px_-6px_rgba(225,29,72,0.48)] disabled:shadow-none"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Verifying...
                          </>
                        ) : (
                          <>
                            Unlock Sign In
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                )}

                {/* ================================================= */}
                {/* STEP 2: MASKED FIXED ACCOUNT + PASSWORD           */}
                {/* ================================================= */}
                {step === 'credentials' && (
                  <div>
                    <h2 className="text-2xl font-extrabold text-white tracking-tight">
                      Sign in
                    </h2>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      Confirm your password to receive a one-time login OTP.
                    </p>

                    <form onSubmit={handleSendLoginOtp} className="mt-6 space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Admin account
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={maskedAdminEmail}
                            readOnly
                            tabIndex={-1}
                            className="w-full h-11 pl-10 pr-10 rounded-xl border border-white/[0.08] bg-white/[0.04] text-sm font-medium text-slate-300 outline-none cursor-default"
                          />
                          <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="admin-password" className="text-xs font-semibold text-slate-300">
                            Password
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setError(null);
                              setStep('reset-request');
                            }}
                            className="text-xs font-semibold text-rose-400 hover:text-rose-300 hover:underline underline-offset-4 cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="admin-password"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setError(null);
                            }}
                            required
                            autoFocus
                            disabled={submitting || lockout.isLocked}
                            placeholder="Enter password"
                            className="w-full h-11 pl-10 pr-10 rounded-xl border border-white/[0.12] bg-[#070b14]/80 focus:border-[#e11d48] focus:ring-[3px] focus:ring-[#e11d48]/20 text-sm font-medium text-white placeholder-slate-500 outline-none transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer p-0.5"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2.5 pt-2">
                        <button
                          type="submit"
                          disabled={submitting || lockout.isLocked || !password}
                            className="group w-full py-3 rounded-xl bg-gradient-to-b from-[#f43f5e] to-[#e11d48] hover:from-[#fb7185] hover:to-[#e11d48] active:scale-[0.99] disabled:from-[#e11d48]/35 disabled:to-[#be123c]/35 disabled:text-white/70 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_28px_-6px_rgba(225,29,72,0.48)] disabled:shadow-none"
                        >
                          {submitting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" /> Sending OTP...
                            </>
                          ) : (
                            <>
                              Continue with OTP
                              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setCodeToken(null);
                            setCodeDigits([...EMPTY_SIX]);
                            setStep('code');
                          }}
                          className="w-full py-2.5 rounded-xl border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.07] text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Change passcode
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* ================================================= */}
                {/* STEP 3: SEQUENTIAL LOGIN OTP                      */}
                {/* ================================================= */}
                {step === 'login-otp' && (
                  <div>
                    <h2 className="text-2xl font-extrabold text-white tracking-tight">
                      Enter login OTP
                    </h2>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      Enter the 6-digit login code sent to{' '}
                      <span className="font-semibold text-slate-200">{maskedAdminEmail}</span>.
                    </p>

                    {devTestOtp && (
                      <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-between text-xs">
                        <span className="text-slate-300">
                          Test OTP: <strong className="font-mono text-white">{devTestOtp}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setOtpDigits(devTestOtp.split(''));
                            handleVerifyLoginOtp(devTestOtp);
                          }}
                          className="font-semibold text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
                        >
                          Fill &amp; Verify
                        </button>
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleVerifyLoginOtp();
                      }}
                      className="mt-6 space-y-5"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-slate-300">6-digit login OTP</span>
                          {otpDigits.some(Boolean) && (
                            <button
                              type="button"
                              onClick={() => {
                                setOtpDigits([...EMPTY_SIX]);
                                setError(null);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" /> Clear
                            </button>
                          )}
                        </div>

                        <SequentialCodeInput
                          digits={otpDigits}
                          onChange={(next) => {
                            setOtpDigits(next);
                            setError(null);
                          }}
                          onComplete={(code) => handleVerifyLoginOtp(code)}
                          disabled={submitting || lockout.isLocked}
                          hasError={Boolean(error)}
                          labelPrefix="Login OTP"
                          autoFocus
                        />
                      </div>

                      <div className="space-y-2.5">
                        <button
                          type="submit"
                          disabled={otpDigits.some((d) => !d) || submitting || lockout.isLocked}
                            className="group w-full py-3 rounded-xl bg-gradient-to-b from-[#f43f5e] to-[#e11d48] hover:from-[#fb7185] hover:to-[#e11d48] active:scale-[0.99] disabled:from-[#e11d48]/35 disabled:to-[#be123c]/35 disabled:text-white/70 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_28px_-6px_rgba(225,29,72,0.48)] disabled:shadow-none"
                        >
                          {submitting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" /> Signing In...
                            </>
                          ) : (
                            <>
                              Verify &amp; Sign In
                              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleResendLoginOtp}
                          disabled={resendCooldown > 0 || submitting}
                          className="w-full py-2.5 rounded-xl border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.07] disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                        </button>
                      </div>

                      <div className="text-center pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setDevTestOtp(null);
                            setOtpDigits([...EMPTY_SIX]);
                            setStep('credentials');
                          }}
                          className="text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
                        >
                          ← Back to password
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* ================================================= */}
                {/* STEP 4A: REQUEST PASSWORD RESET OTP               */}
                {/* ================================================= */}
                {step === 'reset-request' && (
                  <div>
                    <h2 className="text-2xl font-extrabold text-white tracking-tight">
                      Reset password
                    </h2>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      We will send a 6-digit recovery OTP to your registered admin account.
                    </p>

                    <form onSubmit={handleSendResetOtp} className="mt-6 space-y-5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Admin account
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={maskedAdminEmail}
                            readOnly
                            className="w-full h-11 pl-10 pr-10 rounded-xl border border-white/[0.08] bg-white/[0.04] text-sm font-medium text-slate-300 outline-none cursor-default"
                          />
                          <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || lockout.isLocked}
                          className="group w-full py-3 rounded-xl bg-gradient-to-b from-[#f43f5e] to-[#e11d48] hover:from-[#fb7185] hover:to-[#e11d48] active:scale-[0.99] disabled:from-[#e11d48]/35 disabled:to-[#be123c]/35 disabled:text-white/70 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_28px_-6px_rgba(225,29,72,0.48)] disabled:shadow-none"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Sending Reset OTP...
                          </>
                        ) : (
                          <>
                            Send Reset OTP
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                )}

                {/* ================================================= */}
                {/* STEP 4B: SEQUENTIAL RESET OTP + NEW PASSWORD      */}
                {/* ================================================= */}
                {step === 'reset-verify' && (
                  <div>
                    <h2 className="text-2xl font-extrabold text-white tracking-tight">
                      Set new password
                    </h2>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      Enter the OTP sent to{' '}
                      <span className="font-semibold text-slate-200">{maskedAdminEmail}</span> and choose a new password.
                    </p>

                    {devTestOtp && (
                      <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-between text-xs">
                        <span className="text-slate-300">
                          Test OTP: <strong className="font-mono text-white">{devTestOtp}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setOtpDigits(devTestOtp.split(''))}
                          className="font-semibold text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
                        >
                          Auto-fill OTP
                        </button>
                      </div>
                    )}

                    <form onSubmit={handleConfirmResetPassword} className="mt-5 space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-slate-300">6-digit reset OTP</span>
                          <button
                            type="button"
                            onClick={() => handleSendResetOtp()}
                            disabled={resendCooldown > 0 || submitting}
                            className="text-xs font-medium text-rose-400 hover:underline disabled:opacity-50 cursor-pointer"
                          >
                            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                          </button>
                        </div>

                        <SequentialCodeInput
                          digits={otpDigits}
                          onChange={(next) => {
                            setOtpDigits(next);
                            setError(null);
                          }}
                          disabled={submitting}
                          hasError={Boolean(error)}
                          labelPrefix="Reset OTP"
                          autoFocus
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-slate-300">
                            New password
                          </label>
                          {strength.label && (
                            <span className="text-[11px] font-semibold text-slate-400">
                              {strength.label}
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type={showNewPassword ? 'text' : 'password'}
                            value={newPassword}
                            onChange={(e) => {
                              setNewPassword(e.target.value);
                              setError(null);
                            }}
                            required
                            minLength={8}
                            disabled={submitting}
                            placeholder="Minimum 8 characters"
                            className="w-full h-11 pl-10 pr-10 rounded-xl border border-white/[0.12] bg-[#070b14]/80 focus:border-[#e11d48] focus:ring-[3px] focus:ring-[#e11d48]/20 text-sm font-medium text-white placeholder-slate-500 outline-none transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword((prev) => !prev)}
                            aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer p-0.5"
                          >
                            {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {newPassword && (
                          <div className="mt-2 grid grid-cols-3 gap-1">
                            {[1, 2, 3].map((bar) => (
                              <span
                                key={bar}
                                className={cn(
                                  'h-1 rounded-full transition-colors',
                                  bar <= strength.score ? strength.color : 'bg-white/10'
                                )}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Confirm password
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type={showNewPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => {
                              setConfirmPassword(e.target.value);
                              setError(null);
                            }}
                            required
                            minLength={8}
                            disabled={submitting}
                            placeholder="Re-enter new password"
                            className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-white/[0.12] bg-[#070b14]/80 focus:border-[#e11d48] focus:ring-[3px] focus:ring-[#e11d48]/20 text-sm font-medium text-white placeholder-slate-500 outline-none transition-all"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || otpDigits.some((d) => !d) || !newPassword || !confirmPassword}
                        className="w-full py-3 rounded-xl bg-gradient-to-b from-[#f43f5e] to-[#e11d48] hover:from-[#fb7185] hover:to-[#e11d48] active:scale-[0.99] disabled:from-[#e11d48]/35 disabled:to-[#be123c]/35 disabled:text-white/70 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_28px_-6px_rgba(225,29,72,0.48)] disabled:shadow-none"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Updating Password...
                          </>
                        ) : (
                          'Update Password'
                        )}
                      </button>
                    </form>
                  </div>
                )}
              </div>
          </div>
        </div>
      </main>

      {/* Subtle Bottom Footer */}
      <footer className="relative z-10 w-full max-w-[1200px] mx-auto px-5 sm:px-8 pb-6 flex items-center justify-between text-xs text-slate-400">
        <span>© 2026 BIG X SPORTS 360. All rights reserved.</span>
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-slate-300 hover:text-white transition-colors"
        >
          bigxsports360.com <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </footer>
    </div>
  );
}
