import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { completePasswordResetApi, validateResetTokenApi } from '../../lib/api';
import { evaluatePasswordStrength } from '../../lib/passwordRules';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = (searchParams.get('token') || '').trim();

  const [tokenState, setTokenState] = useState<'validating' | 'valid' | 'invalid' | 'expired' | 'used'>(
    token ? 'validating' : 'invalid'
  );
  const [tokenError, setTokenError] = useState<string | null>(
    token ? null : 'Reset link is missing a valid verification token.'
  );

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<{ newPassword?: string; confirmPassword?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Never keep password values in state when navigating away
  useEffect(() => {
    return () => {
      setNewPassword('');
      setConfirmPassword('');
      setShowNew(false);
      setShowConfirm(false);
    };
  }, []);

  useEffect(() => {
    if (!token) {
      setTokenState('invalid');
      setTokenError('This password reset link is missing its token.');
      return;
    }
    let active = true;
    setTokenState('validating');
    void validateResetTokenApi(token).then((res) => {
      if (!active) return;
      if (res.valid) {
        setTokenState('valid');
        setTokenError(null);
      } else {
        setTokenState(res.reason || 'invalid');
        setTokenError(res.error || 'This password reset link is invalid, expired, or already used.');
      }
    });
    return () => {
      active = false;
    };
  }, [token]);

  const strength = evaluatePasswordStrength(newPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const submittedNew = newPassword;
    const submittedConfirm = confirmPassword;

    // Immediately clear password state before async submit
    setNewPassword('');
    setConfirmPassword('');
    setShowNew(false);
    setShowConfirm(false);
    setSubmitError(null);

    const errs: { newPassword?: string; confirmPassword?: string } = {};
    const evalResult = evaluatePasswordStrength(submittedNew);
    if (!evalResult.valid) {
      errs.newPassword =
        'Password must be at least 8 characters and include uppercase, lowercase, and a number or symbol.';
    }
    if (submittedNew !== submittedConfirm) {
      errs.confirmPassword = 'Passwords do not match. Re-enter both fields identically.';
    }
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setBusy(true);
    const res = await completePasswordResetApi(token, submittedNew);
    setBusy(false);

    if (!res.ok) {
      if (res.reason) {
        setTokenState(res.reason);
        setTokenError(res.error || 'Reset link is no longer valid.');
      } else {
        setSubmitError(res.error || 'Unable to reset password.');
      }
      return;
    }

    setSuccessMsg(res.message || 'Password updated cleanly!');
    window.setTimeout(() => {
      navigate('/login?reset=success', { replace: true });
    }, 1200);
  };

  return (
    <div className="mx-auto flex max-w-lg flex-col justify-center py-6 sm:py-10">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        aria-labelledby="reset-heading"
        className="glass-3d space-y-5 rounded-3xl border border-cyan-400/20 p-6 sm:p-8"
      >
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/35 bg-fuchsia-500/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-fuchsia-200">
            <Lock className="h-3 w-3" />
            Set New Password
          </span>
          <h2 id="reset-heading" className="font-display text-2xl font-bold text-white">
            Reset your password
          </h2>
        </div>

        {tokenState === 'validating' && (
          <div role="status" className="space-y-3 py-4">
            <div className="skeleton-shimmer h-10 w-full rounded-2xl" />
            <div className="skeleton-shimmer h-10 w-3/4 rounded-2xl" />
            <p className="text-xs text-slate-300">Verifying single-use reset token...</p>
          </div>
        )}

        {(tokenState === 'invalid' || tokenState === 'expired' || tokenState === 'used') && (
          <div className="space-y-4">
            <div
              role="alert"
              aria-live="assertive"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-4 text-xs text-rose-100"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
              <div className="space-y-1">
                <p className="font-bold text-white">
                  {tokenState === 'expired'
                    ? 'Reset Link Expired'
                    : tokenState === 'used'
                    ? 'Reset Link Already Used'
                    : 'Invalid Reset Link'}
                </p>
                <p>{tokenError}</p>
              </div>
            </div>

            <Link
              to="/forgot-password"
              className="ig-btn-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              Request a new link
            </Link>
          </div>
        )}

        {tokenState === 'valid' && successMsg && (
          <div
            role="status"
            aria-live="polite"
            className="space-y-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-xs text-emerald-100"
          >
            <div className="flex items-center gap-2 font-bold text-white">
              <CheckCircle2 className="h-5 w-5 text-emerald-300" />
              <span>{successMsg}</span>
            </div>
            <p className="text-[11px] text-emerald-200">Redirecting to the sign-in page...</p>
          </div>
        )}

        {tokenState === 'valid' && !successMsg && (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {submitError && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200"
              >
                {submitError}
              </div>
            )}

            <div>
              <label htmlFor="reset-new-password" className="mb-1.5 block text-xs font-semibold text-slate-200">
                New Password
              </label>
              <div
                className={`flex items-center gap-2.5 rounded-2xl border bg-slate-950/75 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-cyan-400 ${
                  fieldErrors.newPassword ? 'border-rose-400/70' : 'border-white/15'
                }`}
              >
                <KeyRound className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
                <input
                  id="reset-new-password"
                  name="new-password"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  aria-invalid={Boolean(fieldErrors.newPassword)}
                  aria-describedby="reset-password-rules"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (fieldErrors.newPassword) setFieldErrors((p) => ({ ...p, newPassword: undefined }));
                  }}
                  placeholder="Create a strong new password"
                  className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  aria-pressed={showNew}
                  className="rounded-lg p-1 text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.newPassword && (
                <p role="alert" className="mt-1 text-[11px] text-rose-300">
                  {fieldErrors.newPassword}
                </p>
              )}

              {/* Strength checklist */}
              <div
                id="reset-password-rules"
                className="mt-2 grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 text-[11px]"
              >
                {[
                  { ok: strength.minLength, text: '8+ characters' },
                  { ok: strength.hasUpper, text: 'Uppercase letter' },
                  { ok: strength.hasLower, text: 'Lowercase letter' },
                  { ok: strength.hasNumberOrSymbol, text: 'Number or symbol' },
                ].map((r) => (
                  <span
                    key={r.text}
                    className={`inline-flex items-center gap-1 ${
                      r.ok ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {r.ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3 opacity-50" />}
                    {r.text}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm-password" className="mb-1.5 block text-xs font-semibold text-slate-200">
                Confirm New Password
              </label>
              <div
                className={`flex items-center gap-2.5 rounded-2xl border bg-slate-950/75 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-cyan-400 ${
                  fieldErrors.confirmPassword ? 'border-rose-400/70' : 'border-white/15'
                }`}
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-fuchsia-400" aria-hidden="true" />
                <input
                  id="reset-confirm-password"
                  name="confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                    }
                  }}
                  placeholder="Re-enter your new password"
                  className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                  aria-pressed={showConfirm}
                  className="rounded-lg p-1 text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p role="alert" className="mt-1 text-[11px] text-rose-300">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="ig-btn-gradient w-full rounded-2xl py-3 text-sm font-bold text-white disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {busy ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        )}

        <div className="border-t border-white/10 pt-3 text-right text-xs">
          <Link
            to="/login"
            className="font-semibold text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
          >
            Back to Sign In
          </Link>
        </div>
      </motion.section>
    </div>
  );
};

export default ResetPasswordPage;
