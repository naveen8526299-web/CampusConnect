import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  BadgeCheck,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Compass,
  Download,
  Eye,
  Flag,
  Lock,
  MapPin,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { askGeminiAssistant } from '../../lib/api';
import type { Announcement, VerificationSubmission } from '../../types/campus';
import { RichText } from '../ui/RichText';
import { Tilt3DCard } from '../ui/Tilt3DCard';

const CAMPUS_ZONES = [
  { name: 'Innovation Center & AI Lab', xPct: 58, yPct: 42 },
  { name: 'Central 24x7 Library', xPct: 32, yPct: 55 },
  { name: 'Main Auditorium & Quad', xPct: 48, yPct: 72 },
  { name: 'North Hostel & Shuttle Gate', xPct: 76, yPct: 26 },
  { name: 'Sports & Wellness Arena', xPct: 20, yPct: 28 },
];

export const CampusHubView: React.FC = () => {
  const {
    authToken,
    isSignedOut,
    activeCollege,
    colleges,
    registerNewCollege,
    currentUser,
    users,
    posts,
    stories,
    threads,
    messages,
    hackathons,
    dismissPostReport,
    deletePost,
    verifications,
    reviewVerification,
    announcements,
    publishAnnouncement,
    opportunities,
    toggleRegisterOpportunity,
    safetyCheckIns,
    createSafetyCheckIn,
    stopSafetySharing,
    odRequests,
    reviewODRequest,
    auditLogs,
    cloudStatus,
    syncAdminOverview,
    switchAccountFlow,
  } = useCampus();

  const [subTab, setSubTab] = useState<'announcements' | 'opportunities' | 'safety' | 'admin'>(
    'announcements'
  );
  const [syncingAdminVault, setSyncingAdminVault] = useState(false);

  const [digest, setDigest] = useState<string | null>(null);
  const [summarizing, setSummarizing] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCategory, setAnnCategory] = useState<Announcement['category']>('department');
  const [annDept, setAnnDept] = useState(currentUser.department);

  const [oppFilter, setOppFilter] = useState<string>('all');

  const [selectedZone, setSelectedZone] = useState(CAMPUS_ZONES[0]);
  const [shareContactIds, setShareContactIds] = useState<string[]>(['usr-maya', 'usr-ananya']);
  const [shareDuration, setShareDuration] = useState<number>(60);

  const [newColName, setNewColName] = useState('');
  const [newColCode, setNewColCode] = useState('');
  const [newColCity, setNewColCity] = useState('');
  const [inspectingDoc, setInspectingDoc] = useState<VerificationSubmission | null>(null);
  const [adminStudentSearch, setAdminStudentSearch] = useState('');
  const [verifFilter, setVerifFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const collegeAnnouncements = announcements.filter(
    (a) =>
      a.collegeId === activeCollege.id &&
      (!a.targetDepartment || a.targetDepartment === currentUser.department || currentUser.role !== 'student')
  );

  const isAdminOrFaculty = currentUser.role !== 'student';
  const canVerifyStudents = ['college_admin', 'hod', 'super_admin'].includes(currentUser.role);

  useEffect(() => {
    if (!canVerifyStudents || isSignedOut) return;
    void syncAdminOverview();
  }, [canVerifyStudents, isSignedOut, subTab]);

  const visibleVerifications = verifications.filter(
    (v) => currentUser.role === 'super_admin' || v.collegeId === currentUser.collegeId
  );
  const pendingVerificationsCount = visibleVerifications.filter(
    (v) => v.status === 'pending_verification' || v.status === 'under_review'
  ).length;

  const handleSummarizeNotices = async () => {
    setSummarizing(true);
    const text = collegeAnnouncements.map((a) => `[${a.category}] ${a.title}: ${a.body}`).join('\n');
    const res = await askGeminiAssistant({
      mode: 'summarize_notices',
      prompt: `Summarize these campus announcements for ${currentUser.fullName}:\n${text}`,
      context: { collegeName: activeCollege.name, userName: currentUser.fullName },
    });
    setDigest(res.reply);
    setSummarizing(false);
  };

  const deptAnalytics = activeCollege.departments.map((dept, i) => ({
    dept,
    attendance: 76 + ((i * 7) % 18),
  }));

  const myActiveCheckIn = safetyCheckIns.find((c) => c.userId === currentUser.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="glass-3d rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/20 px-3 py-1 text-[11px] font-bold text-fuchsia-300">
              <Building2 className="h-3.5 w-3.5" />
              {activeCollege.name} ({activeCollege.code})
            </span>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-white">
              Smart Campus Command Hub
            </h1>
            <p className="text-sm text-slate-400">
              Announcements, Clubs & Internships, Opt-In Safety Map, Student ID Verification & Admin Portal.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {[
            { id: 'announcements', label: 'Announcements', icon: Megaphone, badge: 0 },
            { id: 'opportunities', label: 'Clubs, Events & Internships', icon: Trophy, badge: 0 },
            { id: 'safety', label: 'Campus Safety & Map', icon: MapPin, badge: 0 },
            {
              id: 'admin',
              label: 'Verification & Admin Portal',
              icon: Shield,
              badge: canVerifyStudents ? pendingVerificationsCount : 0,
            },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold transition ${
                  subTab === t.id
                    ? 'ig-btn-gradient text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
                {t.badge > 0 && (
                  <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: ANNOUNCEMENTS */}
      {subTab === 'announcements' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                Targeted Campus Notices ({collegeAnnouncements.length})
              </h3>
              <button
                onClick={handleSummarizeNotices}
                disabled={summarizing}
                className="flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {summarizing ? 'Summarizing...' : 'AI Digest'}
              </button>
            </div>

            {digest && (
              <div className="rounded-3xl border border-cyan-500/30 bg-cyan-950/30 p-5 text-sm text-slate-200">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                    <Sparkles className="h-4 w-4" /> AI-Generated Summary • Gemini 4 Hydrogen
                  </span>
                  <button onClick={() => setDigest(null)} className="text-xs text-slate-400 hover:text-white">
                    Dismiss
                  </button>
                </div>
                <RichText content={digest} className="text-xs text-slate-200" />
              </div>
            )}

            {collegeAnnouncements.map((ann) => (
              <Tilt3DCard key={ann.id} intensity={3} className="glass-3d p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        ann.category === 'emergency'
                          ? 'bg-rose-500/25 text-rose-300'
                          : ann.category === 'exam'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-fuchsia-500/20 text-fuchsia-300'
                      }`}
                    >
                      {ann.category}
                    </span>
                    {ann.targetDepartment && (
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-cyan-300">
                        {ann.targetDepartment} {ann.targetYear ? `• ${ann.targetYear}` : ''}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400">{ann.createdAt}</span>
                </div>
                <h4 className="mt-2 font-display text-base font-bold text-white">{ann.title}</h4>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{ann.body}</p>
                <p className="mt-3 text-[11px] text-slate-400">
                  Published by <strong className="text-slate-200">{ann.authorName}</strong> (
                  {ann.authorRole.replace('_', ' ').toUpperCase()})
                </p>
              </Tilt3DCard>
            ))}
          </div>

          <div className="glass-3d h-fit rounded-3xl p-5 lg:col-span-4">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <Bell className="h-4 w-4 text-fuchsia-400" />
              Publish Campus Notice
            </h3>
            {!isAdminOrFaculty ? (
              <div className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-xs text-slate-300">
                <p className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <Lock className="h-4 w-4" /> Role-Protected Action
                </p>
                <p>
                  Institutional announcements require <strong>Faculty</strong>, <strong>College Admin</strong>, or{' '}
                  <strong>Super Admin</strong> role.
                </p>
                <button
                  type="button"
                  onClick={() => switchAccountFlow('/campus-hub')}
                  className="ig-btn-gradient w-full rounded-xl py-2 font-semibold text-white"
                >
                  Switch to Faculty / Admin Role
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!annTitle.trim() || !annBody.trim()) return;
                  publishAnnouncement({
                    title: annTitle.trim(),
                    body: annBody.trim(),
                    category: annCategory,
                    targetDepartment: annCategory === 'department' ? annDept : undefined,
                  });
                  setAnnTitle('');
                  setAnnBody('');
                }}
                className="mt-4 space-y-3"
              >
                <select
                  value={annCategory}
                  onChange={(e) => setAnnCategory(e.target.value as Announcement['category'])}
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
                >
                  <option value="college">College-Wide</option>
                  <option value="department">Department-Specific</option>
                  <option value="exam">Examination Schedule</option>
                  <option value="workshop">Workshop / Symposium</option>
                  <option value="holiday">Holiday Notice</option>
                  <option value="emergency">Emergency Alert</option>
                </select>
                {annCategory === 'department' && (
                  <input
                    value={annDept}
                    onChange={(e) => setAnnDept(e.target.value)}
                    placeholder="Target Department"
                    className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                )}
                <input
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Notice Headline"
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
                />
                <textarea
                  required
                  rows={3}
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  placeholder="Notice details..."
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
                />
                <button type="submit" className="ig-btn-gradient w-full rounded-xl py-2.5 text-xs font-semibold text-white">
                  Broadcast Notice
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CLUBS & OPPORTUNITIES */}
      {subTab === 'opportunities' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['all', 'tech_club', 'cultural_club', 'sports', 'workshop', 'internship'].map((cat) => (
              <button
                key={cat}
                onClick={() => setOppFilter(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  oppFilter === cat
                    ? 'ig-btn-gradient text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {cat.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {opportunities
              .filter((o) => oppFilter === 'all' || o.category === oppFilter)
              .map((opp) => {
                const col = colleges.find((c) => c.id === opp.collegeId);
                return (
                  <Tilt3DCard key={opp.id} intensity={5} className="glass-3d flex flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-fuchsia-300">
                          {opp.category.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] font-semibold text-cyan-300">{col?.shortName}</span>
                      </div>
                      <h4 className="mt-2 font-display text-base font-bold text-white">{opp.title}</h4>
                      <p className="mt-1 text-xs text-slate-400">{opp.organizer}</p>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{opp.description}</p>
                      <div className="mt-3 space-y-1 text-[11px] text-slate-400">
                        <p className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-cyan-400" /> {opp.dateLabel}
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-fuchsia-400" /> {opp.location}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                      <span className="text-[11px] text-slate-400">
                        {opp.spotsLeft !== undefined ? `${opp.spotsLeft} spots left` : 'Open'}
                      </span>
                      <button
                        onClick={() => toggleRegisterOpportunity(opp.id)}
                        className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                          opp.registered
                            ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'ig-btn-gradient text-white'
                        }`}
                      >
                        {opp.registered ? 'Registered ✓' : 'RSVP / Apply'}
                      </button>
                    </div>
                  </Tilt3DCard>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 3: PRIVACY-FIRST SAFETY MAP */}
      {subTab === 'safety' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-3d rounded-3xl p-6 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                  <Compass className="h-5 w-5 text-cyan-400" />
                  3D Campus Safety & Facility Map
                </h3>
                <p className="text-xs text-slate-400">
                  Voluntary, permission-based check-ins only. Visible solely to selected contacts with clear expiry.
                </p>
              </div>
              {myActiveCheckIn && (
                <button
                  onClick={stopSafetySharing}
                  className="rounded-xl border border-rose-500/40 bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/30"
                >
                  Stop Sharing Now
                </button>
              )}
            </div>

            <div className="relative h-80 w-full overflow-hidden rounded-3xl border border-white/15 bg-[radial-gradient(circle_at_30%_30%,rgba(56,189,248,0.16),rgba(15,23,42,0.95))]">
              <div
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.15) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />

              {CAMPUS_ZONES.map((zone) => {
                const isSelected = selectedZone.name === zone.name;
                return (
                  <button
                    key={zone.name}
                    onClick={() => setSelectedZone(zone)}
                    style={{ left: `${zone.xPct}%`, top: `${zone.yPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                      isSelected
                        ? 'ig-btn-gradient border-white/40 text-white scale-110 shadow-xl'
                        : 'border-white/15 bg-slate-900/85 text-slate-200 hover:border-cyan-400'
                    }`}
                  >
                    {zone.name.split('&')[0].trim()}
                  </button>
                );
              })}

              {safetyCheckIns.map((chk) => {
                const u = users.find((usr) => usr.id === chk.userId);
                return (
                  <div
                    key={chk.id}
                    style={{ left: `${chk.xPct}%`, top: `${chk.yPct + 11}%` }}
                    className={`absolute -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-lg ${
                      chk.isEmergency ? 'animate-pulse bg-rose-600 text-white' : 'bg-emerald-500/90 text-slate-950'
                    }`}
                  >
                    {u?.fullName.split(' ')[0]} • {chk.expiresAtLabel}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-3d space-y-4 rounded-3xl p-6 lg:col-span-5">
            <h3 className="font-display text-base font-bold text-white">Voluntary Check-In & Permissions</h3>
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              Privacy Guarantee: Precise location is never publicly displayed by default and stops automatically on expiry.
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs font-semibold text-white">
              Zone: {selectedZone.name}
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Share Temporarily With</label>
              <div className="flex flex-wrap gap-1.5">
                {users
                  .filter((u) => u.id !== currentUser.id)
                  .slice(0, 5)
                  .map((peer) => {
                    const checked = shareContactIds.includes(peer.id);
                    return (
                      <button
                        key={peer.id}
                        type="button"
                        onClick={() =>
                          setShareContactIds((prev) =>
                            checked ? prev.filter((id) => id !== peer.id) : [...prev, peer.id]
                          )
                        }
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          checked ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400' : 'bg-white/5 text-slate-400'
                        }`}
                      >
                        {peer.fullName.split(' ')[0]}
                      </button>
                    );
                  })}
              </div>
            </div>
            <select
              value={shareDuration}
              onChange={(e) => setShareDuration(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value={30}>Auto-expire in 30 Minutes</option>
              <option value={60}>Auto-expire in 1 Hour</option>
              <option value={120}>Auto-expire in 2 Hours</option>
            </select>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  createSafetyCheckIn({
                    zoneName: selectedZone.name,
                    xPct: selectedZone.xPct,
                    yPct: selectedZone.yPct,
                    isEmergency: false,
                    sharedWithIds: shareContactIds,
                    durationMinutes: shareDuration,
                  })
                }
                className="ig-btn-gradient flex-1 rounded-2xl py-2.5 text-xs font-semibold text-white"
              >
                Check In Voluntarily
              </button>
              <button
                onClick={() =>
                  createSafetyCheckIn({
                    zoneName: selectedZone.name,
                    xPct: selectedZone.xPct,
                    yPct: selectedZone.yPct,
                    isEmergency: true,
                    sharedWithIds: shareContactIds,
                    durationMinutes: 60,
                  })
                }
                className="flex items-center gap-1.5 rounded-2xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white"
              >
                <AlertOctagon className="h-4 w-4" /> SOS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STUDENT ID VERIFICATION + ADMIN PORTAL */}
      {subTab === 'admin' && (
        <div className="space-y-6">
          {/* Admin Stored Data & Pending / Done KPI Summary */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {[
              {
                label: 'Pending Verification',
                value: visibleVerifications.filter((v) => v.status === 'pending_verification' || v.status === 'under_review').length,
                tone: 'border-amber-400/35 bg-amber-500/10 text-amber-300',
              },
              {
                label: 'Done / Approved',
                value: visibleVerifications.filter((v) => v.status === 'approved').length,
                tone: 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300',
              },
              {
                label: 'Rejected / Retry',
                value: visibleVerifications.filter((v) => v.status === 'rejected').length,
                tone: 'border-rose-400/35 bg-rose-500/10 text-rose-300',
              },
              {
                label: 'Posts & Stories',
                value: `${posts.length} / ${stories.length}`,
                tone: 'border-fuchsia-400/35 bg-fuchsia-500/10 text-fuchsia-300',
              },
              {
                label: 'Chats / Hack Squads',
                value: `${messages.length} msgs • ${hackathons.length}`,
                tone: 'border-cyan-400/35 bg-cyan-500/10 text-cyan-300',
              },
            ].map((kpi) => (
              <div key={kpi.label} className={`rounded-2xl border p-3.5 ${kpi.tone}`}>
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-85">{kpi.label}</p>
                <p className="mt-1 font-display text-lg font-extrabold text-white">{kpi.value}</p>
              </div>
            ))}
          </div>

          {/* Private Student Identity Verification Queue */}
          <div className="glass-3d rounded-3xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                  <BadgeCheck className="h-5 w-5 text-cyan-400" />
                  Private Student ID & Selfie Verification Queue
                </h3>
                <p className="text-xs text-slate-400">
                  Restricted to authorized College Administrators ({activeCollege.shortName}) & Platform Super Admin • Storage: {cloudStatus.storage}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {canVerifyStudents && (
                  <button
                    onClick={async () => {
                      setSyncingAdminVault(true);
                      await syncAdminOverview();
                      setSyncingAdminVault(false);
                    }}
                    className="flex items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/25"
                  >
                    <RefreshCw className={`h-3 w-3 ${syncingAdminVault ? 'animate-spin' : ''}`} />
                    {syncingAdminVault ? 'Syncing...' : 'Sync Queue'}
                  </button>
                )}
                {canVerifyStudents &&
                  (['all', 'pending', 'approved', 'rejected'] as const).map((vf) => (
                    <button
                      key={vf}
                      onClick={() => setVerifFilter(vf)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${
                        verifFilter === vf
                          ? 'ig-btn-gradient text-white'
                          : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {vf === 'approved' ? 'Done / Approved' : vf}
                    </button>
                  ))}
                {!canVerifyStudents && (
                  <button
                    type="button"
                    onClick={() => switchAccountFlow('/campus-hub')}
                    className="ig-btn-gradient rounded-2xl px-4 py-2 text-xs font-semibold text-white"
                  >
                    Sign In as College Admin
                  </button>
                )}
              </div>
            </div>

            {!cloudStatus.cloudPersistent && (
              <div className="mt-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
                <strong>Cloud Storage Notice:</strong> Vercel Blob free quota is currently{' '}
                {cloudStatus.blobSuspended ? 'paused (limits-exceeded-suspended)' : 'unconfigured'}. Connect{' '}
                <strong>Neon Postgres</strong> or <strong>Upstash Redis</strong> in Vercel Project Storage so student registrations across different phones stay permanently synced.
              </div>
            )}

            {!canVerifyStudents ? (
              <div className="mt-4 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs text-amber-200">
                <Lock className="mr-1.5 inline h-4 w-4" />
                Privacy Lock: Student ID card images and selfies are encrypted and hidden from students and faculty. Switch to <strong>College Admin</strong> or <strong>Super Admin</strong> to review pending submissions.
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {visibleVerifications.filter((sub) => {
                  if (verifFilter === 'pending') {
                    return sub.status === 'pending_verification' || sub.status === 'under_review';
                  }
                  if (verifFilter === 'approved') return sub.status === 'approved';
                  if (verifFilter === 'rejected') return sub.status === 'rejected';
                  return true;
                }).length === 0 && (
                  <div className="col-span-full rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center text-xs text-slate-400">
                    No verification submissions found in this filter for <strong>{activeCollege.shortName}</strong>. Click <strong>Sync Queue</strong> above if a student just registered.
                  </div>
                )}
                {visibleVerifications
                  .filter((sub) => {
                    if (verifFilter === 'pending') {
                      return sub.status === 'pending_verification' || sub.status === 'under_review';
                    }
                    if (verifFilter === 'approved') return sub.status === 'approved';
                    if (verifFilter === 'rejected') return sub.status === 'rejected';
                    return true;
                  })
                  .map((sub) => (
                  <div
                    key={sub.id}
                    className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-white">{sub.fullName}</h4>
                        <p className="text-xs text-slate-400">
                          {sub.rollNumber} • {sub.degree} {sub.department} • {sub.academicYear} Sec {sub.section}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Phone: {sub.maskedPhone} • Submitted {sub.submittedAt}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          sub.status === 'approved'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : sub.status === 'rejected'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {sub.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setInspectingDoc(sub)}
                        className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-white/10"
                      >
                        <Eye className="h-3.5 w-3.5" /> Inspect Selfie & ID Card
                      </button>
                      <button
                        onClick={() => reviewVerification(sub.id, 'under_review')}
                        className="rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/20"
                      >
                        Under Review
                      </button>
                      <button
                        onClick={() => reviewVerification(sub.id, 'approved')}
                        className="rounded-xl bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/35"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => reviewVerification(sub.id, 'rejected', 'ID card text blurry — please re-upload')}
                        className="rounded-xl bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-bold text-rose-300 hover:bg-rose-500/35"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* All Stored Student & Member Details (Admin Roster + CSV Export) */}
          <div className="glass-3d rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                  <Users className="h-5 w-5 text-fuchsia-400" />
                  Stored Institutional Directory & Details
                </h3>
                <p className="text-xs text-slate-400">
                  Complete stored records for {currentUser.role === 'super_admin' ? 'All Campuses' : activeCollege.shortName} (persisted on backend & local store).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    value={adminStudentSearch}
                    onChange={(e) => setAdminStudentSearch(e.target.value)}
                    placeholder="Search name, roll, dept..."
                    className="rounded-full border border-white/10 bg-slate-900/80 py-1.5 pl-8 pr-3 text-xs text-white focus:outline-none"
                  />
                </div>
                {canVerifyStudents && (
                  <button
                    onClick={() => {
                      const scoped = users.filter(
                        (u) => currentUser.role === 'super_admin' || u.collegeId === activeCollege.id
                      );
                      const rows = [
                        ['FullName', 'Handle', 'Role', 'CollegeID', 'Department', 'Degree', 'Year', 'Section', 'RollNo', 'Status', 'Skills'].join(','),
                        ...scoped.map((u) =>
                          [
                            u.fullName,
                            u.handle,
                            u.role,
                            u.collegeId,
                            u.department,
                            u.degree || '',
                            u.academicYear || '',
                            u.section || '',
                            u.rollNumber || '',
                            u.verificationStatus,
                            `"${u.skills.join('; ')}"`,
                          ].join(',')
                        ),
                      ].join('\n');
                      const blob = new Blob([rows], { type: 'text/csv' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${activeCollege.code.toLowerCase()}-directory.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                  >
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </button>
                )}
              </div>
            </div>

            {!canVerifyStudents ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs text-slate-300">
                Switch to <strong>College Admin</strong> or <strong>Super Admin</strong> to view full stored student rosters and export institutional records.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] uppercase text-slate-400">
                      <th className="py-2 pr-3">Name & Handle</th>
                      <th className="py-2 pr-3">Roll / ID</th>
                      <th className="py-2 pr-3">Dept • Year • Sec</th>
                      <th className="py-2 pr-3">Skills</th>
                      <th className="py-2 pr-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {users
                      .filter(
                        (u) =>
                          (currentUser.role === 'super_admin' || u.collegeId === activeCollege.id) &&
                          (!adminStudentSearch.trim() ||
                            u.fullName.toLowerCase().includes(adminStudentSearch.toLowerCase()) ||
                            (u.rollNumber || '').toLowerCase().includes(adminStudentSearch.toLowerCase()) ||
                            u.department.toLowerCase().includes(adminStudentSearch.toLowerCase()))
                      )
                      .map((u) => (
                        <tr key={u.id} className="hover:bg-white/[0.03]">
                          <td className="py-2.5 pr-3">
                            <p className="font-bold text-white">{u.fullName}</p>
                            <p className="text-[11px] text-slate-400">
                              @{u.handle} • {u.role.replace('_', ' ')}
                            </p>
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-[11px] text-cyan-300">
                            {u.rollNumber || 'FACULTY/ADMIN'}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-300">
                            {u.degree ? `${u.degree} ` : ''}
                            {u.department}
                            {u.academicYear ? ` • ${u.academicYear}` : ''}
                            {u.section ? ` • Sec ${u.section}` : ''}
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="flex flex-wrap gap-1">
                              {u.skills.slice(0, 3).map((sk) => (
                                <span key={sk} className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-cyan-200">
                                  {sk}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                u.verificationStatus === 'approved'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : u.verificationStatus === 'rejected'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-amber-500/20 text-amber-300'
                              }`}
                            >
                              {u.verificationStatus.replace('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
            {canVerifyStudents && (
              <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 text-xs md:grid-cols-2">
                <div className="rounded-2xl bg-white/[0.03] p-3.5">
                  <p className="mb-1.5 font-bold text-white">Stored Stories & Posts Summary</p>
                  <p className="text-slate-300">
                    Active Stories: <strong>{stories.length}</strong> • Feed Posts & Reels: <strong>{posts.length}</strong> • Hackathon Teams: <strong>{hackathons.length}</strong>
                  </p>
                </div>
                <div className="rounded-2xl bg-white/[0.03] p-3.5">
                  <p className="mb-1.5 font-bold text-white">Stored Chat Rooms & History</p>
                  <p className="text-slate-300">
                    Active Rooms: <strong>{threads.length}</strong> (Personal, Groups, Hubs & Hackathon Rooms) • Total Stored Messages: <strong>{messages.length}</strong>
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Reported Content Moderation Queue */}
          {canVerifyStudents && posts.some((p) => p.reported) && (
            <div className="glass-3d space-y-3 rounded-3xl border border-rose-500/25 p-6">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <Flag className="h-4 w-4 text-rose-400" />
                Reported Posts Moderation Queue
              </h3>
              <div className="space-y-2">
                {posts
                  .filter((p) => p.reported)
                  .map((rp) => (
                    <div
                      key={rp.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/[0.04] p-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-white">{rp.projectTitle || 'Flagged Post'}</p>
                        <p className="truncate text-slate-300">{rp.caption}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => dismissPostReport(rp.id)}
                          className="rounded-xl bg-emerald-500/20 px-3 py-1.5 font-semibold text-emerald-300"
                        >
                          Clear Flag
                        </button>
                        <button
                          onClick={() => deletePost(rp.id)}
                          className="flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 py-1.5 font-semibold text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove Post
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* OD Approvals */}
            <div className="glass-3d space-y-4 rounded-3xl p-6 lg:col-span-6">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <ClipboardList className="h-5 w-5 text-fuchsia-400" />
                Institutional OD Approval Queue
              </h3>
              <div className="space-y-2.5">
                {odRequests.map((od) => (
                  <div
                    key={od.id}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {od.studentName} • {od.subjectCode} ({od.hours}h)
                      </p>
                      <p className="text-slate-400">
                        {od.eventName} • {od.eventDate}
                      </p>
                    </div>
                    {od.status === 'pending' && isAdminOrFaculty ? (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => reviewODRequest(od.id, 'approved')}
                          aria-label={`Approve OD request for ${od.studentName}`}
                          className="rounded-xl bg-emerald-500/20 p-2 text-emerald-300 hover:bg-emerald-500/35"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => reviewODRequest(od.id, 'rejected')}
                          aria-label={`Reject OD request for ${od.studentName}`}
                          className="rounded-xl bg-rose-500/20 p-2 text-rose-300 hover:bg-rose-500/35"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-cyan-200">
                        {od.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Department Attendance Report */}
            <div className="glass-3d space-y-4 rounded-3xl p-6 lg:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-white">
                  Department Attendance Report ({activeCollege.code})
                </h3>
                <span className="font-mono text-[11px] text-cyan-300">Avg ≥ 75% target</span>
              </div>
              <div
                role="img"
                aria-label={`Department attendance chart for ${activeCollege.code}`}
                className="flex h-52 items-end gap-2.5 rounded-2xl border border-white/10 bg-white/[0.02] px-4 pb-3 pt-6"
              >
                {deptAnalytics.map((item) => {
                  const pct = Math.max(20, Math.min(100, item.attendance));
                  return (
                    <div key={item.dept} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                      <span className="font-mono text-[10px] font-semibold text-cyan-300 opacity-90 group-hover:opacity-100">
                        {item.attendance}%
                      </span>
                      <div className="flex w-full flex-1 items-end">
                        <div
                          title={`${item.dept}: ${item.attendance}% attendance`}
                          style={{ height: `${pct}%` }}
                          className="w-full rounded-t-lg bg-gradient-to-t from-cyan-600/80 via-cyan-400 to-fuchsia-400/90 transition-transform duration-200 group-hover:scale-y-[1.03]"
                        />
                      </div>
                      <span className="w-full truncate text-center font-mono text-[10px] text-slate-300">
                        {item.dept}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Super Admin College Registration */}
            <div className="glass-3d space-y-4 rounded-3xl p-6 lg:col-span-5">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <Plus className="h-4 w-4 text-cyan-400" />
                Register Verified College Workspace
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newColName.trim() || !newColCode.trim()) return;
                  registerNewCollege({
                    name: newColName.trim(),
                    shortName: newColName.trim().split(' ').slice(0, 2).join(' '),
                    code: newColCode.trim(),
                    city: newColCity.trim() || 'India',
                    domain: `${newColCode.toLowerCase()}.edu`,
                    departments: ['CSE', 'AI & DS', 'ECE'],
                  });
                  setNewColName('');
                  setNewColCode('');
                  setNewColCity('');
                }}
                className="space-y-3"
              >
                <input
                  required
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="Institution Full Name"
                  className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    value={newColCode}
                    onChange={(e) => setNewColCode(e.target.value)}
                    placeholder="Code (e.g. MITB)"
                    className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={newColCity}
                    onChange={(e) => setNewColCity(e.target.value)}
                    placeholder="City"
                    className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                </div>
                <button type="submit" className="ig-btn-gradient w-full rounded-xl py-2.5 text-xs font-semibold text-white">
                  Create Verified Campus Space
                </button>
              </form>
            </div>

            {/* Security & Verification Audit Logs */}
            <div className="glass-3d space-y-3 rounded-3xl p-6 lg:col-span-7">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <Shield className="h-4 w-4 text-emerald-400" />
                Security & Verification Audit Logs
              </h3>
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-bold text-cyan-300">{log.action}</span>
                      <p className="text-slate-300">{log.targetResource}</p>
                    </div>
                    <div className="text-right text-[10px] text-slate-400">
                      <p className="font-semibold text-white">
                        {log.actorName} ({String(log.actorRole).toUpperCase()})
                      </p>
                      <p>{log.timestamp}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Private Verification Document Inspector Modal */}
      {inspectingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="glass-3d w-full max-w-2xl space-y-4 rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Private Verification Documents • {inspectingDoc.fullName}
                </h3>
                <p className="text-xs text-slate-400">
                  Roll: {inspectingDoc.rollNumber} • {inspectingDoc.degree} {inspectingDoc.department}
                </p>
              </div>
              <button
                onClick={() => setInspectingDoc(null)}
                className="rounded-full bg-white/10 px-3 py-1 text-xs text-white"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { label: 'Selfie Match', url: inspectingDoc.selfieDataUrl },
                { label: 'College ID Front', url: inspectingDoc.idFrontDataUrl },
                { label: 'College ID Back', url: inspectingDoc.idBackDataUrl },
              ].map((doc) => (
                <div key={doc.label} className="rounded-2xl border border-white/10 bg-slate-900 p-2 text-center">
                  {doc.url ? (
                    <img src={doc.url} alt={doc.label} className="h-36 w-full rounded-xl object-cover" />
                  ) : (
                    <div className="flex h-36 w-full items-center justify-center rounded-xl border border-dashed border-white/15 px-2 text-[11px] text-slate-400">
                      Click Sync Queue to load private photo
                    </div>
                  )}
                  <p className="mt-1.5 text-[11px] font-semibold text-slate-300">{doc.label}</p>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  reviewVerification(inspectingDoc.id, 'rejected', 'Please upload clearer ID card front/back.');
                  setInspectingDoc(null);
                }}
                className="rounded-xl bg-rose-500/20 px-4 py-2 text-xs font-bold text-rose-300"
              >
                Reject & Request Resubmission
              </button>
              <button
                onClick={() => {
                  reviewVerification(inspectingDoc.id, 'approved');
                  setInspectingDoc(null);
                }}
                className="ig-btn-gradient rounded-xl px-5 py-2 text-xs font-bold text-white"
              >
                Approve Student Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
