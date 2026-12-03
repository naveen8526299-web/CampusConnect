import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  Mail,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { requestPasswordResetApi } from '../../lib/api';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [rateError, setRateError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    setFieldError(null);
    setRateError(null);

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFieldError('Please enter a valid student email address.');
      return;
    }

    setBusy(true);
    const res = await requestPasswordResetApi(cleanEmail);
    setBusy(false);

    if (res.rateLimited) {
      setRateError(res.message);
      setCooldownSeconds(res.cooldownSeconds || 60);
      return;
    }
    if (!res.ok) {
      setFieldError(res.message);
      return;
    }

    // Always displays the exact same non-enumerating confirmation message
    setStatusMessage(res.message);
    setCooldownSeconds(res.cooldownSeconds || 60);
  };

  return (
    <div className="mx-auto flex max-w-lg flex-col justify-center py-6 sm:py-10">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        aria-labelledby="forgot-heading"
        className="glass-3d space-y-5 rounded-3xl border border-cyan-400/20 p-6 sm:p-8"
      >
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-200">
            <KeyRound className="h-3 w-3" />
            Single-Use Expiring Reset Link (30 Min)
          </span>
          <h2 id="forgot-heading" className="font-display text-2xl font-bold text-white">
            Forgot your password?
          </h2>
          <p className="text-xs leading-relaxed text-slate-300">
            Enter your account email address. For privacy and account protection, we always display the same neutral confirmation regardless of whether the email exists.
          </p>
        </div>

        {rateError && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2.5 text-xs text-amber-100"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>{rateError}</span>
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className="space-y-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-100"
          >
            <div className="flex items-center gap-2 font-bold text-white">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>{statusMessage}</span>
            </div>
            <p className="text-[11px] text-emerald-200/90">
              Reset tokens expire after 30 minutes and can only be used once. Check your inbox and spam folder.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-semibold text-slate-200">
              Account Email Address
            </label>
            <div
              className={`flex items-center gap-2.5 rounded-2xl border bg-slate-950/75 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-cyan-400 ${
                fieldError ? 'border-rose-400/70' : 'border-white/15'
              }`}
            >
              <Mail className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
              <input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? 'forgot-email-error' : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldError) setFieldError(null);
                }}
                placeholder="aarav.menon@rathinam.edu"
                className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
              />
            </div>
            {fieldError && (
              <p id="forgot-email-error" role="alert" className="mt-1 text-[11px] text-rose-300">
                {fieldError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy || cooldownSeconds > 0}
            className="ig-btn-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold text-white disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {cooldownSeconds > 0 ? <Clock className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            <span>
              {busy
                ? 'Sending Reset Link...'
                : cooldownSeconds > 0
                ? `Resend available in ${cooldownSeconds}s`
                : statusMessage
                ? 'Resend Reset Link'
                : 'Send Password Reset Link'}
            </span>
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
            Hashed single-use token verification
          </span>
          <Link
            to="/login"
            className="font-bold text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
          >
            ← Back to Sign In
          </Link>
        </div>
      </motion.section>
    </div>
  );
};

export default ForgotPasswordPage;
