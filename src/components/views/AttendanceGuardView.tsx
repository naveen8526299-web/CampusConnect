import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  CalendarClock,
  CheckCircle2,
  Coins,
  FileCheck2,
  Flame,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCampus } from '../../context/CampusContext';
import { Tilt3DCard } from '../ui/Tilt3DCard';

function computeMetrics(attended: number, total: number, odHours: number, requiredPct: number) {
  const effective = attended + odHours;
  const pct = total > 0 ? (effective / total) * 100 : 100;
  const target = requiredPct / 100;
  const safeBunks = Math.max(0, Math.floor(effective / target - total));
  const recoveryNeeded =
    pct >= requiredPct
      ? 0
      : Math.max(0, Math.ceil((target * total - effective) / (1 - target)));
  return {
    effective,
    pct: Number(pct.toFixed(1)),
    safeBunks,
    recoveryNeeded,
    status: pct >= requiredPct + 5 ? 'SAFE' : pct >= requiredPct ? 'BORDERLINE' : 'AT_RISK',
  };
}

export const AttendanceGuardView: React.FC = () => {
  const {
    subjects,
    markOfficialAttendance,
    morningCheckedIn,
    performMorningCheckIn,
    odRequests,
    submitODRequest,
    currentUser,
  } = useCampus();

  // What-If Simulator offsets (students cannot mutate official institutional records)
  const [simOffsets, setSimOffsets] = useState<Record<string, { attended: number; total: number }>>({});
  const [odSubject, setOdSubject] = useState(subjects[0]?.code || 'AI301');
  const [odEvent, setOdEvent] = useState('');
  const [odDate, setOdDate] = useState('2026-11-26');
  const [odHours, setOdHours] = useState(2);

  const isAuthorizedFacultyOrAdmin = currentUser.role !== 'student';

  const summary = useMemo(() => {
    const attended = subjects.reduce((a, s) => a + s.attended + (simOffsets[s.id]?.attended || 0), 0);
    const total = subjects.reduce((a, s) => a + s.total + (simOffsets[s.id]?.total || 0), 0);
    const od = subjects.reduce((a, s) => a + s.odHours, 0);
    return computeMetrics(attended, total, od, 75);
  }, [subjects, simOffsets]);

  const chartData = subjects.map((s) => {
    const sim = simOffsets[s.id] || { attended: 0, total: 0 };
    const m = computeMetrics(s.attended + sim.attended, s.total + sim.total, s.odHours, s.requiredPct);
    return {
      code: s.code,
      percentage: m.pct,
      safeBunks: m.safeBunks,
    };
  });

  const weeklyTrajectory = [
    { week: 'Wk 1', pct: 81 },
    { week: 'Wk 2', pct: 80 },
    { week: 'Wk 3', pct: 79 },
    { week: 'Wk 4', pct: 81 },
    { week: 'Now', pct: summary.pct },
  ];

  const simulateClass = (subjectId: string, present: boolean) => {
    setSimOffsets((prev) => {
      const cur = prev[subjectId] || { attended: 0, total: 0 };
      return {
        ...prev,
        [subjectId]: { attended: cur.attended + (present ? 1 : 0), total: cur.total + 1 },
      };
    });
  };

  const handleODSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!odEvent.trim()) return;
    submitODRequest({
      subjectCode: odSubject,
      eventName: odEvent.trim(),
      eventDate: odDate,
      hours: odHours,
    });
    setOdEvent('');
  };

  const companionMood =
    summary.status === 'SAFE'
      ? {
          name: 'Astra Sentinel • Shield Active',
          color: '#34d399',
          ring: 'from-emerald-400 via-cyan-400 to-blue-500',
          tip: `Looking strong! You have ${summary.safeBunks} total safe-bunk buffer classes across subjects.`,
        }
      : summary.status === 'BORDERLINE'
      ? {
          name: 'Astra Sentinel • Caution Orbit',
          color: '#fbbf24',
          ring: 'from-amber-400 via-orange-500 to-fuchsia-500',
          tip: 'Right on the 75% edge! Avoid skipping CS304/CS312 this week and reconcile pending ODs.',
        }
      : {
          name: 'Astra Sentinel • Recovery Mode',
          color: '#fb7185',
          ring: 'from-rose-500 via-pink-500 to-purple-600',
          tip: `Attend the next ${summary.recoveryNeeded} consecutive classes to restore 75% hall-ticket safety!`,
        };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top 3D Hero */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Tilt3DCard intensity={5} className="glass-3d h-full p-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <motion.div
                animate={{ y: [0, -8, 0], rotateY: [-6, 6, -6] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className={`relative flex h-36 w-36 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br ${companionMood.ring} p-[2px] shadow-[0_20px_50px_-10px_rgba(168,85,247,0.5)]`}
              >
                <div className="flex h-full w-full flex-col items-center justify-center rounded-[22px] bg-[#080c19]">
                  <svg viewBox="0 0 120 120" className="h-24 w-24">
                    <defs>
                      <linearGradient id="astraGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#ec4899" />
                        <stop offset="50%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#06b6d4" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      fill="none"
                      stroke={companionMood.color}
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                      opacity="0.7"
                    />
                    <path
                      d="M60 16 L94 30 V58 C94 82 78 98 60 106 C42 98 26 82 26 58 V30 Z"
                      fill="url(#astraGrad)"
                      opacity="0.92"
                    />
                    <rect x="41" y="47" width="38" height="14" rx="7" fill="#070a14" />
                    <circle cx="51" cy="54" r="3.5" fill={companionMood.color} />
                    <circle cx="69" cy="54" r="3.5" fill={companionMood.color} />
                    <path d="M60 67 L66 77 L60 87 L54 77 Z" fill="#ffffff" opacity="0.9" />
                  </svg>
                  <span className="text-[10px] font-bold tracking-wider text-cyan-300">
                    LVL {currentUser.level} GUARD
                  </span>
                </div>
              </motion.div>

              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-0.5 text-[11px] font-bold text-cyan-300">
                      <Sparkles className="h-3 w-3" /> {companionMood.name}
                    </span>
                    <h2 className="mt-1.5 font-display text-2xl font-extrabold text-white">
                      Smart AttendanceGuard
                    </h2>
                  </div>

                  <button
                    onClick={performMorningCheckIn}
                    disabled={morningCheckedIn}
                    className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold transition ${
                      morningCheckedIn
                        ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                        : 'ig-btn-gradient text-white'
                    }`}
                  >
                    <Flame className="h-4 w-4" />
                    {morningCheckedIn ? 'Morning Streak Claimed' : 'Daily Check-In (+50 XP)'}
                  </button>
                </div>

                <p className="text-sm text-slate-300">{companionMood.tip}</p>

                <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
                  <div className="rounded-2xl bg-white/[0.05] p-3">
                    <p className="text-[11px] text-slate-400">Overall</p>
                    <p className="text-xl font-extrabold text-white">{summary.pct}%</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.05] p-3">
                    <p className="text-[11px] text-slate-400">Safe Bunks</p>
                    <p className="text-xl font-extrabold text-emerald-300">{summary.safeBunks}</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.05] p-3">
                    <p className="text-[11px] text-slate-400">Hall-Ticket</p>
                    <p className="text-sm font-extrabold text-cyan-300">
                      {summary.pct >= 75 ? 'ELIGIBLE' : 'AT RISK'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.05] p-3">
                    <p className="text-[11px] text-slate-400">Semester Left</p>
                    <p className="flex items-center gap-1 text-sm font-extrabold text-amber-300">
                      <CalendarClock className="h-4 w-4" /> 24 Days
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Tilt3DCard>
        </div>

        <div className="lg:col-span-4">
          <Tilt3DCard intensity={5} className="glass-3d flex h-full flex-col justify-between p-6">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <Award className="h-5 w-5 text-amber-400" />
                Rewards & Official Guard
              </h3>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-fuchsia-500/25 bg-fuchsia-500/10 p-3">
                  <p className="text-[11px] text-fuchsia-300">Experience</p>
                  <p className="text-xl font-extrabold text-white">{currentUser.xp} XP</p>
                </div>
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3">
                  <p className="text-[11px] text-amber-300">Campus Coins</p>
                  <p className="flex items-center gap-1 text-xl font-extrabold text-white">
                    <Coins className="h-4 w-4 text-amber-400" /> {currentUser.coins}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-[11px] text-slate-300">
              <Lock className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />
              {isAuthorizedFacultyOrAdmin
                ? 'Faculty/Admin Mode: Official attendance updates are live.'
                : 'Official records are locked by Faculty. Use Simulator buttons below to plan safely.'}
              {Object.keys(simOffsets).length > 0 && (
                <button
                  onClick={() => setSimOffsets({})}
                  className="ml-2 font-bold text-cyan-300 hover:underline"
                >
                  Reset Sim
                </button>
              )}
            </div>
          </Tilt3DCard>
        </div>
      </div>

      {/* Subject Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subjects.map((sub) => {
          const sim = simOffsets[sub.id] || { attended: 0, total: 0 };
          const m = computeMetrics(sub.attended + sim.attended, sub.total + sim.total, sub.odHours, sub.requiredPct);
          return (
            <Tilt3DCard key={sub.id} intensity={4} className="glass-3d p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                    {sub.code}
                  </span>
                  <h4 className="mt-1.5 font-display text-base font-bold text-white">{sub.name}</h4>
                  <p className="text-xs text-slate-400">{sub.facultyName}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${
                    m.status === 'SAFE'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : m.status === 'BORDERLINE'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {m.pct}%
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    m.status === 'SAFE'
                      ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                      : m.status === 'BORDERLINE'
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                      : 'bg-gradient-to-r from-rose-500 to-pink-500'
                  }`}
                  style={{ width: `${Math.min(100, m.pct)}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
                <span>
                  Official: <strong>{sub.attended}</strong>/{sub.total} (+{sub.odHours} OD)
                  {sim.total > 0 && <span className="ml-1 text-cyan-300">• Sim +{sim.total}</span>}
                </span>
                {m.recoveryNeeded > 0 ? (
                  <span className="flex items-center gap-1 font-semibold text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" /> Need {m.recoveryNeeded}
                  </span>
                ) : (
                  <span className="flex items-center gap-1 font-semibold text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" /> Safe bunks: {m.safeBunks}
                  </span>
                )}
              </div>

              <div className="mt-4 flex gap-2 border-t border-white/10 pt-3">
                <button
                  onClick={() =>
                    isAuthorizedFacultyOrAdmin
                      ? markOfficialAttendance(sub.id, true)
                      : simulateClass(sub.id, true)
                  }
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isAuthorizedFacultyOrAdmin ? 'Mark Present' : 'Sim +Present'}
                </button>
                <button
                  onClick={() =>
                    isAuthorizedFacultyOrAdmin
                      ? markOfficialAttendance(sub.id, false)
                      : simulateClass(sub.id, false)
                  }
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-500/15 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  {isAuthorizedFacultyOrAdmin ? 'Mark Absent' : 'Sim +Skip'}
                </button>
              </div>
            </Tilt3DCard>
          );
        })}
      </div>

      {/* Analytics + OD */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="glass-3d space-y-5 rounded-3xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <TrendingUp className="h-5 w-5 text-cyan-400" />
              Predictive Attendance Analytics
            </h3>
            <span className="text-xs text-slate-400">75% Eligibility Threshold</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="code" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" domain={[0, 100]} fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '14px',
                    color: '#fff',
                  }}
                />
                <Bar dataKey="percentage" fill="#a855f7" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={weeklyTrajectory}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="week" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" domain={[60, 100]} fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '14px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="pct"
                  stroke="#06b6d4"
                  fill="rgba(6, 182, 212, 0.25)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-3d space-y-4 rounded-3xl p-6 lg:col-span-5">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <FileCheck2 className="h-5 w-5 text-fuchsia-400" />
            On-Duty (OD) Reconciliation
          </h3>

          <form onSubmit={handleODSubmit} className="space-y-3 rounded-2xl bg-white/[0.04] p-4">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={odSubject}
                onChange={(e) => setOdSubject(e.target.value)}
                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.code} className="bg-slate-900">
                    {s.code} • {s.name.split(' ')[0]}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={8}
                value={odHours}
                onChange={(e) => setOdHours(Number(e.target.value))}
                className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <input
              required
              value={odEvent}
              onChange={(e) => setOdEvent(e.target.value)}
              placeholder="Event / Hackathon Name"
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <div className="flex gap-2">
              <input
                type="date"
                value={odDate}
                onChange={(e) => setOdDate(e.target.value)}
                className="flex-1 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="ig-btn-gradient flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Submit OD
              </button>
            </div>
          </form>

          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {odRequests.map((od) => (
              <div
                key={od.id}
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-white">
                    {od.subjectCode} • {od.eventName}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {od.eventDate} • {od.hours}h OD
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    od.status === 'approved'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : od.status === 'rejected'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {od.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
