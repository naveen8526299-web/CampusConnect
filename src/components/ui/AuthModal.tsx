import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Camera,
  CheckCircle2,
  Compass,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { loginWithPhoneApi, registerVerifiedStudentApi, requestOtpApi } from '../../lib/api';
import { compressImageFile } from '../../lib/imageUtils';
import { CampusOrbit3D } from './CampusOrbit3D';

const AUTH_DRAFT_KEY = 'campusverse_auth_draft_v1';

interface RegistrationDraft {
  tab?: 'login' | 'signup';
  regStep?: 1 | 2 | 3;
  regPhone?: string;
  regOtp?: string;
  regOtpToken?: string | null;
  regOtpHint?: string | null;
  fullName?: string;
  handle?: string;
  collegeId?: string;
  department?: string;
  degree?: string;
  academicYear?: string;
  section?: string;
  rollNumber?: string;
  skillsRaw?: string;
  selfieDataUrl?: string;
  idFrontDataUrl?: string;
  idBackDataUrl?: string;
}

function readAuthDraft(): RegistrationDraft {
  try {
    const raw = sessionStorage.getItem(AUTH_DRAFT_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    isSignedOut,
    colleges,
    cloudStatus,
    loginSuccessApply,
    submitStudentRegistration,
    showToast,
  } = useCampus();

  const initialDraft = readAuthDraft();
  const [tab, setTab] = useState<'login' | 'signup'>(initialDraft.tab || 'login');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);
  const [uploadingDocKey, setUploadingDocKey] = useState<string | null>(null);
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);

  // Login state (no pre-filled passwords in production)
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [useOtp2FA, setUseOtp2FA] = useState(false);
  const [loginOtp, setLoginOtp] = useState('');
  const [loginOtpToken, setLoginOtpToken] = useState<string | null>(null);
  const [demoOtpHint, setDemoOtpHint] = useState<string | null>(null);

  // Verified Registration state (restored from sessionStorage if mobile camera reloads tab)
  const [regStep, setRegStep] = useState<1 | 2 | 3>(initialDraft.regStep || 1);
  const [regPhone, setRegPhone] = useState(initialDraft.regPhone || '');
  const [regOtp, setRegOtp] = useState(initialDraft.regOtp || '');
  const [regOtpToken, setRegOtpToken] = useState<string | null>(initialDraft.regOtpToken || null);
  const [regOtpHint, setRegOtpHint] = useState<string | null>(initialDraft.regOtpHint || null);
  const [regPassword, setRegPassword] = useState('');
  const [fullName, setFullName] = useState(initialDraft.fullName || '');
  const [needsDraftPassword, setNeedsDraftPassword] = useState(
    Boolean(initialDraft.tab === 'signup' && initialDraft.regStep === 3)
  );
  const [handle, setHandle] = useState(initialDraft.handle || '');
  const [collegeId, setCollegeId] = useState(initialDraft.collegeId || colleges[0]?.id || 'col-rathinam');
  const [department, setDepartment] = useState(initialDraft.department || 'CSE');
  const [degree, setDegree] = useState(initialDraft.degree || 'B.Tech');
  const [academicYear, setAcademicYear] = useState(initialDraft.academicYear || '2nd Year');
  const [section, setSection] = useState(initialDraft.section || 'A');
  const [rollNumber, setRollNumber] = useState(initialDraft.rollNumber || '');
  const [skillsRaw, setSkillsRaw] = useState(initialDraft.skillsRaw || 'React, Python, AI');
  const [selfieDataUrl, setSelfieDataUrl] = useState(initialDraft.selfieDataUrl || '');
  const [idFrontDataUrl, setIdFrontDataUrl] = useState(initialDraft.idFrontDataUrl || '');
  const [idBackDataUrl, setIdBackDataUrl] = useState(initialDraft.idBackDataUrl || '');

  useEffect(() => {
    if (tab !== 'signup') return;
    try {
      const draft: RegistrationDraft = {
        tab,
        regStep,
        regPhone,
        regOtp,
        regOtpToken,
        regOtpHint,
        fullName,
        handle,
        collegeId,
        department,
        degree,
        academicYear,
        section,
        rollNumber,
        skillsRaw,
        selfieDataUrl,
        idFrontDataUrl,
        idBackDataUrl,
      };
      sessionStorage.setItem(AUTH_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota if browser disables sessionStorage
    }
  }, [
    tab,
    regStep,
    regPhone,
    regOtp,
    regOtpToken,
    regOtpHint,
    fullName,
    handle,
    collegeId,
    department,
    degree,
    academicYear,
    section,
    rollNumber,
    skillsRaw,
    selfieDataUrl,
    idFrontDataUrl,
    idBackDataUrl,
  ]);

  useEffect(() => {
    if (!isAuthModalOpen) {
      setLoginPassword('');
      setRegPassword('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAuthModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      setLoginPassword('');
      setRegPassword('');
    };
  }, [isAuthModalOpen, setIsAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const handleRequestOtp = async (phone: string, forRegister: boolean) => {
    setErrorMsg(null);
    setOtpBusy(true);
    try {
      const res = await requestOtpApi(phone);
      if (!res.sent) {
        setErrorMsg(res.error || 'Could not send OTP');
        return;
      }
      if (forRegister) {
        setRegOtpToken(res.otpToken || null);
        setRegOtpHint(res.demoOtp || null);
        if (res.demoOtp) setRegOtp(res.demoOtp);
      } else {
        setLoginOtpToken(res.otpToken || null);
        setDemoOtpHint(res.demoOtp || null);
        if (res.demoOtp) setLoginOtp(res.demoOtp);
      }
      showToast(`OTP generated for mobile ending ${phone.slice(-4)}`);
    } catch {
      setErrorMsg('Network error requesting OTP. Check connection and retry.');
    } finally {
      setOtpBusy(false);
    }
  };

  const handlePhoneLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const submittedPassword = loginPassword;
    setLoginPassword('');
    setShowLoginPass(false);
    setBusy(true);
    try {
      const data = await loginWithPhoneApi(
        loginPhone,
        submittedPassword,
        useOtp2FA ? loginOtp : undefined,
        useOtp2FA ? loginOtpToken || undefined : undefined
      );
      try {
        sessionStorage.removeItem(AUTH_DRAFT_KEY);
      } catch {
        // Ignore
      }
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
      setIsAuthModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed';
      setErrorMsg(
        msg.includes('Failed to fetch')
          ? 'Could not reach CampusVerse authentication server. Make sure the local server is running (npm run dev) or check your internet connection.'
          : msg
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (regStep === 1) {
      const digits = regPhone.replace(/\D/g, '');
      if (digits.length < 10) {
        setErrorMsg('Please enter a valid 10-digit mobile number.');
        return;
      }
      if (!regOtp.trim() || regOtp.trim().length < 6) {
        setErrorMsg('Please tap Get OTP and enter the 6-digit OTP code.');
        return;
      }
      if (regPassword.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
      setNeedsDraftPassword(false);
      setRegStep(2);
      return;
    }

    if (regStep === 2) {
      if (!fullName.trim() || !rollNumber.trim()) {
        setErrorMsg('Please enter your Full Name and College Roll Number.');
        return;
      }
      setRegStep(3);
      return;
    }

    if (!regPassword || regPassword.length < 6) {
      setNeedsDraftPassword(true);
      setErrorMsg('Please enter a password of at least 6 characters.');
      return;
    }

    if (uploadingDocKey) {
      setErrorMsg('Please wait a moment while your photo finishes compressing.');
      return;
    }

    if (!selfieDataUrl || !idFrontDataUrl || !idBackDataUrl) {
      setErrorMsg('Please upload your Selfie, College ID Front, and College ID Back.');
      return;
    }

    const submittedRegPassword = regPassword;
    setRegPassword('');
    setShowRegPass(false);
    setBusy(true);
    try {
      const apiResult = await registerVerifiedStudentApi({
        phone: regPhone,
        otp: regOtp,
        otpToken: regOtpToken || undefined,
        password: submittedRegPassword,
        fullName,
        handle,
        collegeId,
        department,
        degree,
        academicYear,
        section,
        rollNumber,
        selfieDataUrl,
        idFrontDataUrl,
        idBackDataUrl,
      });

      try {
        sessionStorage.removeItem(AUTH_DRAFT_KEY);
      } catch {
        // Ignore
      }

      submitStudentRegistration({
        userId: apiResult.user.userId,
        token: apiResult.token,
        fullName: fullName.trim(),
        handle: apiResult.user.handle || handle.trim() || fullName.trim().split(' ')[0].toLowerCase(),
        maskedPhone: `••••••${regPhone.replace(/\D/g, '').slice(-4)}`,
        collegeId,
        department,
        degree,
        academicYear,
        section,
        rollNumber: rollNumber.trim() || 'PENDING',
        selfieDataUrl,
        idFrontDataUrl,
        idBackDataUrl,
        skills: skillsRaw.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setIsAuthModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration error';
      setErrorMsg(
        msg.includes('Failed to fetch')
          ? 'Could not reach CampusVerse verification server. Please check your internet connection and retry.'
          : msg
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={() => setIsAuthModalOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="CampusVerse Secure Access"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xl sm:p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-3d grid max-h-[92vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-3xl border border-cyan-400/20 lg:grid-cols-12"
      >
        {/* Left Spatial Brand Showcase */}
        <div className="hidden flex-col justify-between border-r border-white/10 bg-[#070b18]/90 p-6 lg:col-span-5 lg:flex">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="ig-btn-gradient flex h-9 w-9 items-center justify-center rounded-xl">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Campus<span className="ig-gradient-text">Verse</span>
                </h3>
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Coimbatore Spatial Ecosystem
                </p>
              </div>
            </div>

            <div className="h-48 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#050814]">
              <CampusOrbit3D colleges={colleges} livePeersCount={6} className="h-full w-full" />
            </div>

            <div>
              <h4 className="font-display text-base font-bold text-white">
                One Verified Hub for Your Entire Campus Life
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Collaborate across verified colleges with encrypted login, 24h student stories, hackathon squad boards, and the interactive 50 km Rathinam radar.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {colleges.slice(0, 5).map((col) => (
                <span
                  key={col.id}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-cyan-200"
                >
                  {col.code}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsAuthModalOpen(false)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 py-2.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
          >
            <Compass className="h-4 w-4" />
            Explore Interactive Campus Preview →
          </button>
        </div>

        {/* Right Interactive Auth Panel */}
        <div className="p-5 sm:p-6 lg:col-span-7">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
              <Lock className="h-3 w-3" /> Scrypt Password + OTP + Private ID Vault
            </span>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              CampusVerse Secure Access
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(false)}
            aria-label="Close access dialog and browse preview"
            className="rounded-full bg-white/10 p-2 text-slate-300 hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-slate-900/75 p-1">
          {[
            { id: 'login', label: 'Sign In (Phone + Password)' },
            { id: 'signup', label: 'New Student Registration' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id as typeof tab);
                setErrorMsg(null);
              }}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                tab === t.id ? 'ig-btn-gradient text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {!cloudStatus.cloudPersistent && (
          <div className="mb-4 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-[11px] text-amber-200">
            <strong>Cloud DB Notice:</strong> Cloud storage is currently paused ({cloudStatus.storage}).
            Connect <strong>Neon Postgres</strong>, <strong>Upstash Redis</strong>, or <strong>Supabase</strong> in Vercel Storage so registered student logins stay saved across all devices.
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 rounded-2xl border border-rose-500/35 bg-rose-500/15 px-4 py-2.5 text-xs font-medium text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* TAB 1: PHONE + PASSWORD + OTP LOGIN */}
        {tab === 'login' && (
          <div className="space-y-4">
            <form onSubmit={handlePhoneLogin} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Mobile Number</label>
                <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 px-3.5 py-2.5">
                  <Phone className="h-4 w-4 text-cyan-400" />
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full bg-transparent text-sm text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Password</label>
                <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 px-3.5 py-2.5">
                  <KeyRound className="h-4 w-4 text-fuchsia-400" />
                  <input
                    required
                    type={showLoginPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full bg-transparent text-sm text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass((v) => !v)}
                    className="text-slate-400 hover:text-white"
                    aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                  >
                    {showLoginPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs">
                <label className="flex cursor-pointer items-center gap-2 text-slate-300">
                  <input
                    type="checkbox"
                    checked={useOtp2FA}
                    onChange={(e) => setUseOtp2FA(e.target.checked)}
                    className="accent-fuchsia-500"
                  />
                  Require 2-Step OTP Verification
                </label>
                {useOtp2FA && (
                  <button
                    type="button"
                    onClick={() => handleRequestOtp(loginPhone, false)}
                    className="font-semibold text-cyan-400 hover:underline"
                  >
                    Send OTP
                  </button>
                )}
              </div>

              {useOtp2FA && (
                <div className="space-y-1.5">
                  <input
                    required
                    value={loginOtp}
                    onChange={(e) => setLoginOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                  {demoOtpHint && (
                    <p className="text-[11px] text-emerald-300">
                      Preview OTP Code: <strong className="tracking-widest">{demoOtpHint}</strong>
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="ig-btn-gradient w-full rounded-2xl py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy ? 'Verifying Credentials...' : 'Sign In Securely'}
              </button>
            </form>

            <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-center text-xs text-slate-300">
              <p>
                New student at Rathinam or a partner campus?{' '}
                <button
                  type="button"
                  onClick={() => setTab('signup')}
                  className="font-bold text-fuchsia-300 hover:underline"
                >
                  Register with College ID →
                </button>
              </p>
              {isSignedOut && (
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(false)}
                  className="inline-flex items-center gap-1.5 font-semibold text-cyan-300 hover:underline lg:hidden"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Browse Interactive Campus Preview →
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: VERIFIED STUDENT REGISTRATION (MOBILE + OTP + SELFIE + ID FRONT/BACK) */}
        {tab === 'signup' && (
          <form onSubmit={handleCompleteRegistration} className="space-y-4">
            {/* Progress pills */}
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold">
              {[
                { step: 1, label: '1. Mobile & OTP' },
                { step: 2, label: '2. Academic Details' },
                { step: 3, label: '3. Selfie & College ID' },
              ].map((s) => (
                <button
                  type="button"
                  key={s.step}
                  onClick={() => setRegStep(s.step as 1 | 2 | 3)}
                  className={`rounded-xl py-2 transition ${
                    regStep === s.step
                      ? 'bg-fuchsia-500/25 text-white ring-1 ring-fuchsia-400'
                      : 'bg-white/[0.04] text-slate-400'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {regStep === 1 && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="10-digit Mobile Number"
                    className="flex-1 rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
                  />
                  <button
                    type="button"
                    disabled={otpBusy}
                    onClick={() => handleRequestOtp(regPhone, true)}
                    className="rounded-2xl border border-cyan-400/40 bg-cyan-500/15 px-4 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 disabled:opacity-50"
                  >
                    {otpBusy ? 'Sending...' : 'Get OTP'}
                  </button>
                </div>
                {regOtpHint && (
                  <p className="text-xs text-emerald-300">
                    OTP Preview Code: <strong className="tracking-widest">{regOtpHint}</strong>
                  </p>
                )}
                <input
                  required
                  value={regOtp}
                  onChange={(e) => setRegOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
                />
                <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5">
                  <input
                    required
                    type={showRegPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create Password (min 6 chars)"
                    className="w-full bg-transparent text-sm text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPass((v) => !v)}
                    className="text-slate-400 hover:text-white"
                    aria-label={showRegPass ? 'Hide password' : 'Show password'}
                  >
                    {showRegPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const digits = regPhone.replace(/\D/g, '');
                    if (digits.length < 10) {
                      setErrorMsg('Please enter a valid 10-digit mobile number.');
                      return;
                    }
                    if (!regOtp.trim() || regOtp.trim().length < 6) {
                      setErrorMsg('Please request and enter your 6-digit OTP code.');
                      return;
                    }
                    if (regPassword.length < 6) {
                      setErrorMsg('Password must be at least 6 characters.');
                      return;
                    }
                    setErrorMsg(null);
                    setRegStep(2);
                  }}
                  className="ig-btn-gradient w-full rounded-2xl py-2.5 text-sm font-semibold text-white"
                >
                  Next: Academic Details →
                </button>
              </div>
            )}

            {regStep === 2 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full Name (as on College ID)"
                    className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
                  />
                  <input
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="@handle"
                    className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 px-3 py-2.5">
                    <Building2 className="h-4 w-4 text-cyan-400" />
                    <select
                      value={collegeId}
                      onChange={(e) => setCollegeId(e.target.value)}
                      className="w-full bg-transparent text-xs text-white focus:outline-none"
                    >
                      {colleges.map((c) => (
                        <option key={c.id} value={c.id} className="bg-slate-900">
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    required
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="College Roll / Reg No."
                    className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <input
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    placeholder="Degree (B.Tech)"
                    className="rounded-2xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Dept (CSE)"
                    className="rounded-2xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    placeholder="Year (2nd Year)"
                    className="rounded-2xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    placeholder="Sec (A)"
                    className="rounded-2xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs text-white"
                  />
                </div>
                <input
                  value={skillsRaw}
                  onChange={(e) => setSkillsRaw(e.target.value)}
                  placeholder="Skills (comma separated)"
                  className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!fullName.trim() || !rollNumber.trim()) {
                      setErrorMsg('Please enter your Full Name and College Roll Number.');
                      return;
                    }
                    setErrorMsg(null);
                    setRegStep(3);
                  }}
                  className="ig-btn-gradient w-full rounded-2xl py-2.5 text-sm font-semibold text-white"
                >
                  Next: Private ID & Selfie Upload →
                </button>
              </div>
            )}

            {regStep === 3 && (
              <div className="space-y-3">
                <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <ShieldCheck className="mr-1.5 inline h-4 w-4" />
                  Identity documents are encrypted in private storage. They are <strong>never</strong>{' '}
                  shown on public profiles and only visible to your authorized College Administrator.
                </div>

                {needsDraftPassword && (
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                    <label className="mb-1 block font-semibold">
                      Session restored — confirm your password before submitting:
                    </label>
                    <input
                      required
                      minLength={6}
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Enter your chosen password (min 6 chars)"
                      className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    {
                      key: 'selfie',
                      label: '1. Clear Selfie',
                      icon: Camera,
                      value: selfieDataUrl,
                      setter: setSelfieDataUrl,
                    },
                    {
                      key: 'front',
                      label: '2. College ID Front',
                      icon: CreditCard,
                      value: idFrontDataUrl,
                      setter: setIdFrontDataUrl,
                    },
                    {
                      key: 'back',
                      label: '3. College ID Back',
                      icon: CreditCard,
                      value: idBackDataUrl,
                      setter: setIdBackDataUrl,
                    },
                  ].map((doc) => {
                    const Icon = doc.icon;
                    const isUploadingThis = uploadingDocKey === doc.key;
                    return (
                      <div
                        key={doc.label}
                        className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center"
                      >
                        <div className="mb-2 flex items-center justify-center gap-1">
                          <p className="text-xs font-bold text-white">{doc.label}</p>
                          {doc.value && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                        </div>
                        {doc.value ? (
                          <img
                            src={doc.value}
                            alt={doc.label}
                            className="mx-auto mb-2 h-20 w-full rounded-xl object-cover"
                          />
                        ) : (
                          <div className="mx-auto mb-2 flex h-20 w-full items-center justify-center rounded-xl border border-dashed border-white/15 text-slate-400">
                            <Icon className="h-6 w-6" />
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <label className="block cursor-pointer rounded-xl bg-white/10 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20">
                            {isUploadingThis
                              ? 'Compressing...'
                              : doc.value
                              ? 'Change Photo'
                              : 'Upload Photo'}
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={async (e) => {
                                const inputEl = e.currentTarget;
                                const file = inputEl.files?.[0];
                                if (!file) return;
                                setErrorMsg(null);
                                setUploadingDocKey(doc.key);
                                try {
                                  const compressed = await compressImageFile(file, 640, 0.65);
                                  doc.setter(compressed);
                                  showToast(`${doc.label} ready!`);
                                } catch (err) {
                                  setErrorMsg(
                                    err instanceof Error
                                      ? err.message
                                      : 'Could not read image. Try another JPG/PNG photo.'
                                  );
                                } finally {
                                  setUploadingDocKey(null);
                                  inputEl.value = '';
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  disabled={busy || Boolean(uploadingDocKey)}
                  className="ig-btn-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  <UserPlus className="h-4 w-4" />
                  {busy
                    ? 'Submitting to Admin Vault...'
                    : uploadingDocKey
                    ? 'Processing Photo...'
                    : 'Submit for College Admin Verification'}
                </button>
              </div>
            )}
          </form>
        )}
        </div>
      </motion.div>
    </div>
  );
};
