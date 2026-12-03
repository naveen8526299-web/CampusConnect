import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useCampus } from '../../context/CampusContext';
import { registerVerifiedStudentApi, requestOtpApi } from '../../lib/api';
import { compressImageFile } from '../../lib/imageUtils';
import { evaluatePasswordStrength, sanitizeRedirectPath } from '../../lib/passwordRules';

export const SignupPage: React.FC = () => {
  const { colleges, loginSuccessApply, submitStudentRegistration, showToast } = useCampus();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = sanitizeRedirectPath(searchParams.get('redirect'), '/feed');
  const hasExplicitRedirect = Boolean(searchParams.get('redirect'));

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [collegeId, setCollegeId] = useState(colleges[0]?.id || 'col-rathinam');
  const [department, setDepartment] = useState('CSE');
  const [rollNumber, setRollNumber] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Optional immediate ID Verification Mode
  const [includeIdDocs, setIncludeIdDocs] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpHint, setOtpHint] = useState<string | null>(null);
  const [selfieDataUrl, setSelfieDataUrl] = useState('');
  const [idFrontDataUrl, setIdFrontDataUrl] = useState('');
  const [idBackDataUrl, setIdBackDataUrl] = useState('');
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);

  // Ensure password state is always cleared when navigating away
  useEffect(() => {
    return () => {
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirm(false);
    };
  }, []);

  const strength = evaluatePasswordStrength(password);

  const handleRequestOtp = async () => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setFieldErrors((p) => ({ ...p, phone: 'Enter a valid 10-digit mobile number for OTP.' }));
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
    showToast('6-digit OTP code ready.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const submittedPassword = password;
    const submittedConfirm = confirmPassword;

    // Immediately clear passwords on submit
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
    setFormError(null);

    const errs: Record<string, string | undefined> = {};
    if (!fullName.trim()) errs.fullName = 'Please enter your full name.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid student email address.';
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (includeIdDocs && cleanPhone.length < 10) {
      errs.phone = '10-digit mobile number is required for OTP ID verification.';
    } else if (phone.trim() && cleanPhone.length < 10) {
      errs.phone = 'Enter a valid 10-digit mobile number or leave it optional.';
    }

    const pwCheck = evaluatePasswordStrength(submittedPassword);
    if (!pwCheck.valid) {
      errs.password =
        'Password must be 8+ characters with uppercase, lowercase, and a number or symbol.';
    }
    if (submittedPassword !== submittedConfirm) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    if (includeIdDocs) {
      if (!otp.trim() || otp.trim().length < 6) errs.otp = 'Request and enter your 6-digit OTP.';
      if (!selfieDataUrl || !idFrontDataUrl || !idBackDataUrl) {
        errs.docs = 'Upload Selfie, College ID Front, and College ID Back.';
      }
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setBusy(true);

    try {
      const apiResult = await registerVerifiedStudentApi({
        signupMode: includeIdDocs ? 'verified' : 'standard',
        email: email.trim().toLowerCase(),
        phone: cleanPhone || undefined,
        otp: includeIdDocs ? otp : undefined,
        otpToken: includeIdDocs ? otpToken || undefined : undefined,
        password: submittedPassword,
        rememberMe,
        fullName: fullName.trim(),
        collegeId,
        department: department.trim() || 'CSE',
        degree: 'B.Tech',
        academicYear: '1st Year',
        section: 'A',
        rollNumber: rollNumber.trim() || 'PENDING',
        selfieDataUrl: includeIdDocs ? selfieDataUrl : undefined,
        idFrontDataUrl: includeIdDocs ? idFrontDataUrl : undefined,
        idBackDataUrl: includeIdDocs ? idBackDataUrl : undefined,
      });

      if (includeIdDocs) {
        submitStudentRegistration({
          userId: apiResult.user.userId,
          token: apiResult.token,
          fullName: fullName.trim(),
          handle: apiResult.user.handle || fullName.trim().split(' ')[0].toLowerCase(),
          maskedPhone: cleanPhone ? `••••••${cleanPhone.slice(-4)}` : 'Email Auth',
          collegeId,
          department: department.trim() || 'CSE',
          degree: 'B.Tech',
          academicYear: '1st Year',
          section: 'A',
          rollNumber: rollNumber.trim() || 'PENDING',
          selfieDataUrl,
          idFrontDataUrl,
          idBackDataUrl,
          skills: [department.trim() || 'Coding', 'Collaboration'],
        });
      } else {
        loginSuccessApply({
          token: apiResult.token,
          userId: apiResult.user.userId,
          fullName: apiResult.user.fullName,
          handle: apiResult.user.handle,
          role: apiResult.user.role,
          collegeId: apiResult.user.collegeId,
          department: apiResult.user.department,
          degree: apiResult.user.degree,
          academicYear: apiResult.user.academicYear,
          section: apiResult.user.section,
          rollNumber: apiResult.user.rollNumber,
          verificationStatus: apiResult.user.verificationStatus,
        });
      }

      showToast('Account created! Signed in with HttpOnly session cookie.');
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setPassword('');
      setConfirmPassword('');
      setFormError(err instanceof Error ? err.message : 'Registration error.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col justify-center py-4 sm:py-8">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        aria-labelledby="signup-heading"
        className="glass-3d space-y-5 rounded-3xl border border-cyan-400/20 p-6 sm:p-8"
      >
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/35 bg-fuchsia-500/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-fuchsia-200">
            <UserPlus className="h-3 w-3" />
            CampusVerse Student Registration
          </span>
          <h2 id="signup-heading" className="font-display text-2xl font-bold text-white sm:text-3xl">
            Create your campus account
          </h2>
          <p className="text-xs leading-relaxed text-slate-300">
            Passwords are hashed with per-user scrypt salts server-side and never saved in browser storage.
          </p>
        </div>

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
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="signup-name" className="mb-1.5 block text-xs font-semibold text-slate-200">
                Full Name
              </label>
              <div
                className={`flex items-center gap-2 rounded-2xl border bg-slate-950/75 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-cyan-400 ${
                  fieldErrors.fullName ? 'border-rose-400/70' : 'border-white/15'
                }`}
              >
                <User className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
                <input
                  id="signup-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                  }}
                  placeholder="Priya Nair"
                  className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
              {fieldErrors.fullName && (
                <p role="alert" className="mt-1 text-[11px] text-rose-300">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="signup-email" className="mb-1.5 block text-xs font-semibold text-slate-200">
                Student Email
              </label>
              <div
                className={`flex items-center gap-2 rounded-2xl border bg-slate-950/75 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-cyan-400 ${
                  fieldErrors.email ? 'border-rose-400/70' : 'border-white/15'
                }`}
              >
                <Mail className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="priya@rathinam.edu"
                  className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
              {fieldErrors.email && (
                <p role="alert" className="mt-1 text-[11px] text-rose-300">
                  {fieldErrors.email}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label htmlFor="signup-phone" className="mb-1.5 block text-xs font-semibold text-slate-200">
                Mobile {includeIdDocs ? '(Required)' : '(Optional)'}
              </label>
              <div
                className={`flex items-center gap-2 rounded-2xl border bg-slate-950/75 px-3 py-2.5 focus-within:ring-2 focus-within:ring-cyan-400 ${
                  fieldErrors.phone ? 'border-rose-400/70' : 'border-white/15'
                }`}
              >
                <Phone className="h-4 w-4 shrink-0 text-fuchsia-400" aria-hidden="true" />
                <input
                  id="signup-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                  }}
                  placeholder="10-digit mobile"
                  className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
              {fieldErrors.phone && (
                <p role="alert" className="mt-1 text-[11px] text-rose-300">
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="signup-college" className="mb-1.5 block text-xs font-semibold text-slate-200">
                College
              </label>
              <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/75 px-3 py-2.5 focus-within:ring-2 focus-within:ring-cyan-400">
                <Building2 className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
                <select
                  id="signup-college"
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                  className="w-full bg-transparent text-xs text-white focus:outline-none"
                >
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id} className="bg-slate-950">
                      {c.shortName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="signup-dept" className="mb-1.5 block text-xs font-semibold text-slate-200">
                Department
              </label>
              <input
                id="signup-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="CSE / AI & DS"
                className="w-full rounded-2xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>
          </div>

          {/* Passwords */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="signup-password" className="mb-1.5 block text-xs font-semibold text-slate-200">
                Password
              </label>
              <div
                className={`flex items-center gap-2 rounded-2xl border bg-slate-950/75 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-cyan-400 ${
                  fieldErrors.password ? 'border-rose-400/70' : 'border-white/15'
                }`}
              >
                <KeyRound className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
                <input
                  id="signup-password"
                  name="new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby="signup-password-rules"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="Strong password"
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
                <p role="alert" className="mt-1 text-[11px] text-rose-300">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="signup-confirm" className="mb-1.5 block text-xs font-semibold text-slate-200">
                Confirm Password
              </label>
              <div
                className={`flex items-center gap-2 rounded-2xl border bg-slate-950/75 px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-cyan-400 ${
                  fieldErrors.confirmPassword ? 'border-rose-400/70' : 'border-white/15'
                }`}
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-fuchsia-400" aria-hidden="true" />
                <input
                  id="signup-confirm"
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
                  placeholder="Re-enter password"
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
          </div>

          {/* Password Strength Checklist */}
          <div
            id="signup-password-rules"
            className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-[11px] sm:grid-cols-4"
          >
            {[
              { ok: strength.minLength, text: '8+ chars' },
              { ok: strength.hasUpper, text: 'Uppercase' },
              { ok: strength.hasLower, text: 'Lowercase' },
              { ok: strength.hasNumberOrSymbol, text: 'Number/Symbol' },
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

          {/* Optional College ID & Remember Me toggles */}
          <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs">
            <label className="flex cursor-pointer items-center gap-2.5 text-slate-200">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded accent-cyan-400"
              />
              <span>Remember me on this device (30-day HttpOnly cookie; never saves password)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 border-t border-white/10 pt-2 text-slate-300">
              <input
                type="checkbox"
                checked={includeIdDocs}
                onChange={(e) => setIncludeIdDocs(e.target.checked)}
                className="h-4 w-4 rounded accent-fuchsia-500"
              />
              <span>Submit College ID photos & Mobile OTP now for faster Admin approval</span>
            </label>
          </div>

          {includeIdDocs && (
            <div className="space-y-3 rounded-2xl border border-cyan-400/25 bg-cyan-500/5 p-4">
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="Roll / Reg No."
                  aria-label="College roll number"
                  className="min-w-[140px] flex-1 rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="6-digit OTP"
                  aria-label="Mobile OTP verification code"
                  className="w-32 rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  disabled={otpBusy}
                  onClick={handleRequestOtp}
                  className="rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
                >
                  {otpBusy ? 'Sending...' : 'Get OTP'}
                </button>
              </div>
              {otpHint && (
                <p className="text-[11px] text-emerald-300">
                  OTP Preview: <strong className="font-mono tracking-widest">{otpHint}</strong>
                </p>
              )}
              {fieldErrors.otp && (
                <p role="alert" className="text-[11px] text-rose-300">
                  {fieldErrors.otp}
                </p>
              )}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  { key: 'selfie', label: 'Clear Selfie', icon: Camera, val: selfieDataUrl, set: setSelfieDataUrl },
                  { key: 'front', label: 'College ID Front', icon: CreditCard, val: idFrontDataUrl, set: setIdFrontDataUrl },
                  { key: 'back', label: 'College ID Back', icon: CreditCard, val: idBackDataUrl, set: setIdBackDataUrl },
                ].map((doc) => {
                  const Icon = doc.icon;
                  return (
                    <label
                      key={doc.key}
                      className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/20 bg-slate-950/60 p-3 text-center text-[11px] text-slate-300 hover:border-cyan-400"
                    >
                      {doc.val ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                      ) : (
                        <Icon className="h-5 w-5 text-slate-400" />
                      )}
                      <span className="font-semibold text-white">
                        {uploadingKey === doc.key ? 'Processing...' : doc.val ? `${doc.label} ✓` : doc.label}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.currentTarget.files?.[0];
                          if (!file) return;
                          setUploadingKey(doc.key);
                          try {
                            const compressed = await compressImageFile(file, 640, 0.65);
                            doc.set(compressed);
                          } catch {
                            setFormError('Could not process image. Choose a PNG or JPG file.');
                          } finally {
                            setUploadingKey(null);
                          }
                        }}
                      />
                    </label>
                  );
                })}
              </div>
              {fieldErrors.docs && (
                <p role="alert" className="text-[11px] text-rose-300">
                  {fieldErrors.docs}
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || Boolean(uploadingKey)}
            className="ig-btn-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold text-white disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <UserPlus className="h-4 w-4" />
            <span>{busy ? 'Creating Account...' : 'Create Student Account'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-300">
          <span>
            Already registered?{' '}
            <Link
              to={hasExplicitRedirect ? `/login?redirect=${encodeURIComponent(redirectTarget)}` : '/login'}
              className="font-bold text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
            >
              Sign In →
            </Link>
          </span>
          <Link to="/feed" className="font-semibold text-slate-300 hover:text-white">
            Browse Campus Feed
          </Link>
        </div>
      </motion.section>
    </div>
  );
};

export default SignupPage;
