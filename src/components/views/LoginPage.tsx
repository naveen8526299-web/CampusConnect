import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useCampus } from '../../context/CampusContext';
import { loginWithPhoneApi, requestOtpApi } from '../../lib/api';
import { sanitizeRedirectPath } from '../../lib/passwordRules';

export const LoginPage: React.FC = () => {
  const { loginSuccessApply, showToast, cloudStatus, isSignedOut } = useCampus();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const redirectTarget = sanitizeRedirectPath(searchParams.get('redirect'), '/feed');
  const resetCompleted = searchParams.get('reset') === 'success';
  const hadExplicitRedirect = Boolean(searchParams.get('redirect'));

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [useOtp2FA, setUseOtp2FA] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpHint, setOtpHint] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);

  // Clear password field/state whenever user leaves /login or logs out
  useEffect(() => {
    return () => {
      setPassword('');
      setShowPassword(false);
    };
  }, []);

  useEffect(() => {
    if (isSignedOut) {
      setPassword('');
      setShowPassword(false);
    }
  }, [isSignedOut]);

  const handleRequestOtp = async () => {
    const cleanId = identifier.trim();
    const digits = cleanId.replace(/\D/g, '');
    if (digits.length < 10) {
      setFieldErrors((prev) => ({
        ...prev,
        identifier: 'Enter a 10-digit mobile number to receive an SMS OTP preview.',
      }));
      return;
    }
    setOtpBusy(true);
    setFormError(null);
    const res = await requestOtpApi(digits);
    setOtpBusy(false);
    if (!res.sent) {
      setFormError(res.error || 'Could not generate OTP.');
      return;
    }
    setOtpToken(res.otpToken || null);
    setOtpHint(res.demoOtp || null);
    if (res.demoOtp) setOtp(res.demoOtp);
    showToast('6-digit OTP code generated.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedId = identifier.trim();
    const submittedPassword = password;

    // Immediately clear password from React state & DOM field on submit
    setPassword('');
    setShowPassword(false);
    setFormError(null);

    const errs: { identifier?: string; password?: string } = {};
    if (!trimmedId) {
      errs.identifier = 'Enter your student email address or 10-digit mobile number.';
    }
    if (!submittedPassword) {
      errs.password = 'Enter your account password.';
    }
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setBusy(true);

    try {
      const data = await loginWithPhoneApi(
        trimmedId,
        submittedPassword,
        useOtp2FA ? otp : undefined,
        useOtp2FA ? otpToken || undefined : undefined,
        rememberMe
      );
      loginSuccessApply({
        token: data.token,
        userId: data.user.userId,
        fullName: data.user.fullName,
        handle: data.user.handle,
        role: data.user.role,
        collegeId: data.user.collegeId,
        department: data.user.department,
        degree: data.user.degree,
        academicYear: data.user.academicYear,
        section: data.user.section,
        rollNumber: data.user.rollNumber,
        verificationStatus: data.user.verificationStatus,
      });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      // Ensure password remains cleared on failure
      setPassword('');
      setShowPassword(false);
      const msg = err instanceof Error ? err.message : 'Invalid credentials.';
      setFormError(
        msg.includes('Failed to fetch')
          ? 'Unable to reach CampusVerse authentication server. Check that npm run dev or Vercel API is active.'
          : msg
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-xl flex-col justify-center py-4 sm:py-8">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        aria-labelledby="login-heading"
        className="glass-3d space-y-5 rounded-3xl border border-cyan-400/20 p-6 sm:p-8"
      >
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            <Lock className="h-3 w-3" />
            HttpOnly Cookie Session • Zero Password Storage
          </span>
          <h2 id="login-heading" className="font-display text-2xl font-bold text-white sm:text-3xl">
            Sign in to Campus<span className="ig-gradient-text">Verse</span>
          </h2>
          <p className="text-xs leading-relaxed text-slate-300">
            Use your registered student email or 10-digit mobile number. CampusVerse never stores passwords in browser storage.
          </p>
        </div>

        {hadExplicitRedirect && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-2.5 text-xs text-cyan-200"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-300" />
            <span>
              Sign in to continue to <span className="font-mono font-semibold">{redirectTarget}</span>.
            </span>
          </div>
        )}

        {resetCompleted && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-medium text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>Password updated cleanly! Sign in with your new password below.</span>
          </div>
        )}

        {!cloudStatus.cloudPersistent && (
          <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2 text-[11px] text-amber-200">
            <strong>Storage Notice:</strong> Running with local server store ({cloudStatus.storage}).
          </div>
        )}

        {formError && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-identifier" className="mb-1.5 block text-xs font-semibold text-slate-200">
              Student Email or Mobile Number
            </label>
            <div
              className={`flex items-center gap-2.5 rounded-2xl border bg-slate-950/75 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-cyan-400 ${
                fieldErrors.identifier ? 'border-rose-400/70' : 'border-white/15'
              }`}
            >
              <User className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
              <input
                id="login-identifier"
                name="username"
                type="text"
                autoComplete="username"
                required
                aria-invalid={Boolean(fieldErrors.identifier)}
                aria-describedby={fieldErrors.identifier ? 'login-identifier-error' : undefined}
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (fieldErrors.identifier) setFieldErrors((p) => ({ ...p, identifier: undefined }));
                }}
                placeholder="aarav.menon@rathinam.edu or 9876543210"
                className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
              />
            </div>
            {fieldErrors.identifier && (
              <p id="login-identifier-error" role="alert" className="mt-1 text-[11px] text-rose-300">
                {fieldErrors.identifier}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="login-password" className="text-xs font-semibold text-slate-200">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
              >
                Forgot password?
              </Link>
            </div>
            <div
              className={`flex items-center gap-2.5 rounded-2xl border bg-slate-950/75 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-cyan-400 ${
                fieldErrors.password ? 'border-rose-400/70' : 'border-white/15'
              }`}
            >
              <KeyRound className="h-4 w-4 shrink-0 text-fuchsia-400" aria-hidden="true" />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                }}
                placeholder="Enter your password"
                className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="rounded-lg p-1 text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="login-password-error" role="alert" className="mt-1 text-[11px] text-rose-300">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs">
            <label className="flex cursor-pointer items-center gap-2.5 text-slate-200">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded accent-cyan-400"
              />
              <span>Remember me on this device (30-day HttpOnly session cookie; never saves password)</span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
              <label className="flex cursor-pointer items-center gap-2.5 text-slate-300">
                <input
                  type="checkbox"
                  checked={useOtp2FA}
                  onChange={(e) => setUseOtp2FA(e.target.checked)}
                  className="h-4 w-4 rounded accent-fuchsia-500"
                />
                <span>Use 2-Step Mobile OTP Verification</span>
              </label>
              {useOtp2FA && (
                <button
                  type="button"
                  disabled={otpBusy}
                  onClick={handleRequestOtp}
                  className="font-semibold text-cyan-300 hover:underline disabled:opacity-50"
                >
                  {otpBusy ? 'Sending OTP...' : 'Send OTP'}
                </button>
              )}
            </div>
          </div>

          {useOtp2FA && (
            <div className="space-y-1.5">
              <label htmlFor="login-otp" className="block text-xs font-semibold text-slate-300">
                6-Digit OTP Code
              </label>
              <input
                id="login-otp"
                type="text"
                inputMode="numeric"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit OTP"
                className="w-full rounded-2xl border border-white/15 bg-slate-950/75 px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
              {otpHint && (
                <p className="text-[11px] text-emerald-300">
                  Preview OTP: <strong className="font-mono tracking-widest">{otpHint}</strong>
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="ig-btn-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold text-white disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <LogIn className="h-4 w-4" />
            <span>{busy ? 'Signing In Securely...' : 'Sign In Securely'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-300">
          <span>
            New to CampusVerse?{' '}
            <Link
              to={hadExplicitRedirect ? `/signup?redirect=${encodeURIComponent(redirectTarget)}` : '/signup'}
              className="font-bold text-fuchsia-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
            >
              Create Student Account →
            </Link>
          </span>
          <Link
            to="/feed"
            className="inline-flex items-center gap-1 font-semibold text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Browse Campus Feed
          </Link>
        </div>
      </motion.section>
    </div>
  );
};

export default LoginPage;
