import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  Building2,
  Camera,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Lock,
  Phone,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { loginWithPhoneApi, registerVerifiedStudentApi, requestOtpApi } from '../../lib/api';
import { compressImageFile } from '../../lib/imageUtils';
import { SmartImage } from './SmartImage';

const DEMO_SAMPLE_SELFIE =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80';
const DEMO_SAMPLE_ID_FRONT =
  'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=500&q=80';
const DEMO_SAMPLE_ID_BACK =
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=500&q=80';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    isSignedOut,
    users,
    currentUser,
    switchUser,
    colleges,
    loginSuccessApply,
    submitStudentRegistration,
    showToast,
  } = useCampus();

  const [tab, setTab] = useState<'login' | 'signup' | 'switch'>('login');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Login state
  const [loginPhone, setLoginPhone] = useState('9876543210');
  const [loginPassword, setLoginPassword] = useState('Campus@123');
  const [useOtp2FA, setUseOtp2FA] = useState(false);
  const [loginOtp, setLoginOtp] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState<string | null>(null);

  // Verified Registration state
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1);
  const [regPhone, setRegPhone] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [regOtpHint, setRegOtpHint] = useState<string | null>(null);
  const [regPassword, setRegPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [handle, setHandle] = useState('');
  const [collegeId, setCollegeId] = useState(colleges[0].id);
  const [department, setDepartment] = useState('CSE');
  const [degree, setDegree] = useState('B.Tech');
  const [academicYear, setAcademicYear] = useState('2nd Year');
  const [section, setSection] = useState('A');
  const [rollNumber, setRollNumber] = useState('');
  const [skillsRaw, setSkillsRaw] = useState('React, Python, AI');
  const [selfieDataUrl, setSelfieDataUrl] = useState('');
  const [idFrontDataUrl, setIdFrontDataUrl] = useState('');
  const [idBackDataUrl, setIdBackDataUrl] = useState('');

  if (!isAuthModalOpen) return null;

  const handleRequestOtp = async (phone: string, forRegister: boolean) => {
    setErrorMsg(null);
    const res = await requestOtpApi(phone);
    if (!res.sent) {
      setErrorMsg(res.error || 'Could not send OTP');
      return;
    }
    if (forRegister) {
      setRegOtpHint(res.demoOtp || null);
      if (res.demoOtp) setRegOtp(res.demoOtp);
    } else {
      setDemoOtpHint(res.demoOtp || null);
      if (res.demoOtp) setLoginOtp(res.demoOtp);
    }
    showToast(`OTP sent to mobile ending ${phone.slice(-4)}`);
  };

  const handlePhoneLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    try {
      const data = await loginWithPhoneApi(loginPhone, loginPassword, useOtp2FA ? loginOtp : undefined);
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
      setErrorMsg(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selfieDataUrl || !idFrontDataUrl || !idBackDataUrl) {
      setErrorMsg('Please upload your Selfie, College ID Front, and College ID Back.');
      return;
    }
    setBusy(true);
    try {
      let apiResult: { token: string; user: { userId: string } } | null = null;
      try {
        apiResult = await registerVerifiedStudentApi({
          phone: regPhone,
          otp: regOtp,
          password: regPassword,
          fullName,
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
      } catch (err) {
        if (err instanceof Error && !err.message.includes('Failed to fetch')) {
          throw err;
        }
      }

      submitStudentRegistration({
        userId: apiResult?.user?.userId,
        token: apiResult?.token,
        fullName: fullName.trim(),
        handle: handle.trim() || fullName.trim().split(' ')[0].toLowerCase(),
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
      setErrorMsg(err instanceof Error ? err.message : 'Registration error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass-3d max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
              <Lock className="h-3 w-3" /> Scrypt Password + OTP + Private ID Vault
            </span>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              CampusVerse Secure Access
            </h2>
          </div>
          {!isSignedOut && (
            <button
              onClick={() => setIsAuthModalOpen(false)}
              className="rounded-full bg-white/10 p-2 text-slate-300 hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Mode Tabs */}
        <div className="mb-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-900/75 p-1">
          {[
            { id: 'login', label: 'Phone + Password' },
            { id: 'signup', label: 'Verified Student Sign-Up' },
            { id: 'switch', label: 'Quick Role Switch' },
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
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full bg-transparent text-sm text-white focus:outline-none"
                  />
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

            {/* Quick Test Credentials */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                1-Click Fill Verified Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: 'Student (Aarav)', phone: '9876543210', pass: 'Campus@123' },
                  { label: 'Faculty (Meera)', phone: '9876500002', pass: 'Faculty@123' },
                  { label: 'College Admin', phone: '9876500001', pass: 'Admin@123' },
                  { label: 'Super Admin', phone: '9876500099', pass: 'Super@123' },
                ].map((cred) => (
                  <button
                    key={cred.phone}
                    type="button"
                    onClick={() => {
                      setLoginPhone(cred.phone);
                      setLoginPassword(cred.pass);
                    }}
                    className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-left text-[11px] text-slate-200 hover:border-fuchsia-400/50 hover:bg-white/10"
                  >
                    <p className="font-bold text-white">{cred.label}</p>
                    <p className="text-[10px] text-slate-400">{cred.phone}</p>
                  </button>
                ))}
              </div>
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
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="10-digit Mobile Number"
                    className="flex-1 rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleRequestOtp(regPhone, true)}
                    className="rounded-2xl border border-cyan-400/40 bg-cyan-500/15 px-4 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25"
                  >
                    Get OTP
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
                <input
                  required
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Create Password (min 6 chars)"
                  className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
                />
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

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    {
                      label: '1. Clear Selfie',
                      icon: Camera,
                      value: selfieDataUrl,
                      setter: setSelfieDataUrl,
                      demo: DEMO_SAMPLE_SELFIE,
                    },
                    {
                      label: '2. College ID Front',
                      icon: CreditCard,
                      value: idFrontDataUrl,
                      setter: setIdFrontDataUrl,
                      demo: DEMO_SAMPLE_ID_FRONT,
                    },
                    {
                      label: '3. College ID Back',
                      icon: CreditCard,
                      value: idBackDataUrl,
                      setter: setIdBackDataUrl,
                      demo: DEMO_SAMPLE_ID_BACK,
                    },
                  ].map((doc) => {
                    const Icon = doc.icon;
                    return (
                      <div
                        key={doc.label}
                        className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center"
                      >
                        <p className="mb-2 text-xs font-bold text-white">{doc.label}</p>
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
                            Upload Image
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) doc.setter(await compressImageFile(file, 960, 0.78));
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => doc.setter(doc.demo)}
                            className="w-full text-[10px] font-medium text-cyan-300 hover:underline"
                          >
                            Use Sample Scan
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="ig-btn-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-white"
                >
                  <UserPlus className="h-4 w-4" />
                  {busy ? 'Submitting Securely...' : 'Submit for College Admin Verification'}
                </button>
              </div>
            )}
          </form>
        )}

        {/* TAB 3: QUICK ROLE SWITCH */}
        {tab === 'switch' && (
          <div className="space-y-2">
            {users.map((u) => {
              const col = colleges.find((c) => c.id === u.collegeId);
              const isActive = u.id === currentUser.id && !isSignedOut;
              return (
                <button
                  key={u.id}
                  onClick={() => {
                    switchUser(u.id);
                    setIsAuthModalOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left transition ${
                    isActive
                      ? 'border-fuchsia-500/70 bg-fuchsia-500/15'
                      : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <SmartImage
                      src={u.avatarUrl}
                      alt={u.fullName}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-white">{u.fullName}</span>
                        {u.verified && <BadgeCheck className="h-4 w-4 text-cyan-400" />}
                      </div>
                      <p className="text-xs text-slate-400">
                        @{u.handle} • {col?.shortName} • {u.department}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {u.verificationStatus === 'approved' && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    )}
                    <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase text-cyan-200">
                      {u.role.replace('_', ' ')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
};
