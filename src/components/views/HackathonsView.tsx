import React, { useEffect, useRef, useState } from 'react';
import {
  BellPlus,
  Bookmark,
  BrainCircuit,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Globe,
  Link2,
  MapPin,
  MessageSquare,
  Plus,
  Rocket,
  Search,
  Sparkles,
  Trophy,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { askGeminiAssistant } from '../../lib/api';
import { useDialogFocusTrap } from '../../lib/useDialogFocusTrap';
import type { CampusUser } from '../../types/campus';
import { RichText } from '../ui/RichText';
import { SmartImage } from '../ui/SmartImage';
import { Tilt3DCard } from '../ui/Tilt3DCard';

function formatDeadlineCountdown(deadline: string, nowMs: number): { label: string; urgent: boolean } {
  const parsed = Date.parse(deadline);
  if (Number.isNaN(parsed)) return { label: `Due ${deadline}`, urgent: false };
  const diffMs = parsed - nowMs;
  if (diffMs <= 0) return { label: 'Live Submission Window', urgent: true };
  const days = Math.floor(diffMs / 86_400_000);
  const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);
  const mins = Math.floor((diffMs % 3_600_000) / 60_000);
  if (days > 0) return { label: `${days}d ${hours}h left`, urgent: days <= 3 };
  return { label: `${hours}h ${mins}m left`, urgent: true };
}

export const HackathonsView: React.FC = () => {
  const {
    hackathons,
    hackathonEvents,
    toggleSaveHackathonEvent,
    users,
    colleges,
    currentUser,
    createHackathonTeam,
    applyToHackathon,
    reviewHackathonApplication,
    toggleMilestone,
    updateHackathonMilestone,
    addHackathonMilestone,
    addHackathonDeadlineReminder,
    openHackathonAllChat,
    openDirectChatWithUser,
    setActiveTab,
    threads,
    setActiveThreadId,
  } = useCampus();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [viewMode, setViewMode] = useState<'teams' | 'discover' | 'ai_analyzer'>('teams');

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const [searchSkill, setSearchSkill] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [applyTargetId, setApplyTargetId] = useState<string | null>(null);
  const [rolePitch, setRolePitch] = useState('');
  const [profileModalUser, setProfileModalUser] = useState<CampusUser | null>(null);
  const profileModalRef = useRef<HTMLDivElement>(null);

  useDialogFocusTrap(Boolean(profileModalUser), profileModalRef, () => setProfileModalUser(null));

  // Per-team add deliverable & submission link state
  const [newMsTitle, setNewMsTitle] = useState<Record<string, string>>({});
  const [newMsDue, setNewMsDue] = useState<Record<string, string>>({});
  const [linkDrafts, setLinkDrafts] = useState<Record<string, string>>({});

  // Problem Statement AI Analyzer
  const [problemStmt, setProblemStmt] = useState('');
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Create team form state
  const [title, setTitle] = useState('');
  const [hackathonName, setHackathonName] = useState('');
  const [pitch, setPitch] = useState('');
  const [officialUrl, setOfficialUrl] = useState('https://sih.gov.in');
  const [requirementsRaw, setRequirementsRaw] = useState(
    'Problem Abstract PDF, Prototype GitHub Repo, Pitch Deck & Demo Video'
  );
  const [skillsRaw, setSkillsRaw] = useState('Python, Machine Learning, UI/UX, Hardware');
  const [rolesRaw, setRolesRaw] = useState('AI Developer, Frontend Developer, Presenter');
  const [crossCollegeOpen, setCrossCollegeOpen] = useState(true);
  const [maxMembers, setMaxMembers] = useState(4);
  const [deadline, setDeadline] = useState('Dec 18, 2026');
  const [prizePool, setPrizePool] = useState('₹3,00,000');

  const filtered = hackathons.filter((team) => {
    if (!searchSkill.trim()) return true;
    const q = searchSkill.toLowerCase();
    return (
      team.title.toLowerCase().includes(q) ||
      team.hackathonName.toLowerCase().includes(q) ||
      team.requiredSkills.some((s) => s.toLowerCase().includes(q)) ||
      team.rolesNeeded.some((r) => r.toLowerCase().includes(q))
    );
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !pitch.trim()) return;
    createHackathonTeam({
      title: title.trim(),
      hackathonName: hackathonName.trim() || 'CampusVerse Innovation Cup',
      pitch: pitch.trim(),
      officialUrl: officialUrl.trim() || undefined,
      requirementsChecklist: requirementsRaw.split(',').map((s) => s.trim()).filter(Boolean),
      requiredSkills: skillsRaw.split(',').map((s) => s.trim()).filter(Boolean),
      rolesNeeded: rolesRaw.split(',').map((s) => s.trim()).filter(Boolean),
      crossCollegeOpen,
      maxMembers,
      deadline,
      prizePool,
    });
    setTitle('');
    setHackathonName('');
    setPitch('');
    setShowCreateForm(false);
  };

  const runGeminiForText = async (promptText: string) => {
    setViewMode('ai_analyzer');
    setProblemStmt(promptText);
    setAnalyzing(true);
    const res = await askGeminiAssistant({
      mode: 'hackathon_problem',
      prompt: `Analyze this hackathon & build checklist, remaining deliverables, role split, and submission schedule before deadlines:\n${promptText}`,
      context: { userName: currentUser.fullName, department: currentUser.department },
    });
    setAnalysisResult(res.reply);
    setAnalyzing(false);
  };

  const handleAnalyzeProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!problemStmt.trim()) return;
    await runGeminiForText(problemStmt);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="glass-3d rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-3 py-1 text-[11px] font-bold text-cyan-300">
              <Rocket className="h-3.5 w-3.5" />
              Hackathon & Project Collaboration Centre
            </span>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-white">
              Squad Profiles, Submission Trackers &amp; Same-Hackathon Chats
            </h1>
            <p className="text-sm text-slate-400">
              See member counts, what is submitted vs left with deadlines, set reminders from official links, chat across squads, and plan with Gemini.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('hackathon')}
              className="inline-flex shrink-0 items-center gap-2 rounded-2xl border border-cyan-400/35 bg-cyan-500/15 px-4 py-3 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Trophy className="h-4 w-4 text-amber-300" />
              3D Buildathon & Prize Draw (/hackathon)
            </button>
            <button
              onClick={() => {
                setViewMode('teams');
                setShowCreateForm((v) => !v);
              }}
              className="ig-btn-gradient flex shrink-0 items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              {showCreateForm ? 'Close Form' : 'Launch Project Team'}
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {[
            { id: 'teams', label: `Active Squads & Submissions (${hackathons.length})`, icon: Users },
            { id: 'discover', label: `Discover Hackathons (${hackathonEvents.length})`, icon: Trophy },
            { id: 'ai_analyzer', label: 'Gemini Problem & Plan AI', icon: BrainCircuit },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setViewMode(tab.id as typeof viewMode)}
                className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold transition ${
                  viewMode === tab.id
                    ? 'ig-btn-gradient text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Create Team Form */}
      {showCreateForm && viewMode === 'teams' && (
        <form onSubmit={handleCreate} className="glass-3d space-y-4 rounded-3xl p-6">
          <h3 className="font-display text-lg font-bold text-white">Post a New Hackathon Squad</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Project Title (e.g. MedScan AI)"
              className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
            />
            <input
              value={hackathonName}
              onChange={(e) => setHackathonName(e.target.value)}
              placeholder="Hackathon Name (e.g. Smart India Hackathon)"
              className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
            />
            <input
              value={officialUrl}
              onChange={(e) => setOfficialUrl(e.target.value)}
              placeholder="Official Link (https://...)"
              className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
            />
          </div>
          <textarea
            required
            rows={2}
            value={pitch}
            onChange={(e) => setPitch(e.target.value)}
            placeholder="Describe the problem, proposed solution, and deliverables needed..."
            className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
          />
          <input
            value={requirementsRaw}
            onChange={(e) => setRequirementsRaw(e.target.value)}
            placeholder="Requirements Checklist (comma-separated: Abstract PDF, Repo, Pitch Deck...)"
            className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-xs text-white"
          />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <input
              value={skillsRaw}
              onChange={(e) => setSkillsRaw(e.target.value)}
              placeholder="Required Skills"
              className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-xs text-white"
            />
            <input
              value={rolesRaw}
              onChange={(e) => setRolesRaw(e.target.value)}
              placeholder="Roles Needed"
              className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-xs text-white"
            />
            <input
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              placeholder="Final Deadline Date"
              className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-xs text-white"
            />
            <input
              value={prizePool}
              onChange={(e) => setPrizePool(e.target.value)}
              placeholder="Prize Pool"
              className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-xs text-white"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={crossCollegeOpen}
                onChange={(e) => setCrossCollegeOpen(e.target.checked)}
                className="accent-fuchsia-500"
              />
              Allow teammates from other verified colleges
            </label>
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span>Max Size:</span>
              <input
                type="number"
                min={2}
                max={8}
                value={maxMembers}
                onChange={(e) => setMaxMembers(Number(e.target.value))}
                className="w-16 rounded-xl border border-white/10 bg-slate-900 px-2 py-1 text-center text-white"
              />
              <button type="submit" className="ig-btn-gradient ml-3 rounded-2xl px-5 py-2 font-semibold text-white">
                Publish Squad
              </button>
            </div>
          </div>
        </form>
      )}

      {/* VIEW 1: ACTIVE TEAMS & SUBMISSION TRACKER */}
      {viewMode === 'teams' && (
        <>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchSkill}
              onChange={(e) => setSearchSkill(e.target.value)}
              placeholder="Filter teams by skill (e.g. Python, Hardware, UI/UX), role needed, or hackathon name..."
              className="w-full rounded-2xl border border-white/10 bg-slate-900/70 py-3 pl-11 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {filtered.map((team) => {
              const creator = users.find((u) => u.id === team.creatorId);
              const col = colleges.find((c) => c.id === team.collegeId);
              const isMember = team.memberIds.includes(currentUser.id);
              const isCreator = team.creatorId === currentUser.id;
              const alreadyApplied = team.applications.some((a) => a.applicantId === currentUser.id);
              const submittedList = team.milestones.filter((m) => m.done);
              const pendingList = team.milestones.filter((m) => !m.done);
              const milestonePct =
                team.milestones.length > 0 ? Math.round((submittedList.length / team.milestones.length) * 100) : 0;
              const slotsLeft = Math.max(0, team.maxMembers - team.memberIds.length);
              const countdown = formatDeadlineCountdown(team.deadline, nowMs);

              return (
                <Tilt3DCard key={team.id} intensity={3} className="glass-3d flex flex-col justify-between p-6">
                  <div className="space-y-4">
                    {/* Top Meta & Official Link */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                            {slotsLeft > 0 ? 'RECRUITING' : 'ACTIVE'}
                          </span>
                          <span className="rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-[10px] font-bold text-fuchsia-300">
                            {team.hackathonName}
                          </span>
                          {team.crossCollegeOpen && (
                            <span className="flex items-center gap-1 rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                              <Globe className="h-3 w-3" /> Open Campus
                            </span>
                          )}
                          {team.officialUrl && (
                            <a
                              href={team.officialUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/20"
                            >
                              <ExternalLink className="h-3 w-3" /> Official Link
                            </a>
                          )}
                        </div>
                        <h3 className="mt-2 font-display text-lg font-bold text-white">{team.title}</h3>
                      </div>

                      <div className="text-right">
                        <span className="flex items-center justify-end gap-1 text-xs font-bold text-amber-300">
                          <Trophy className="h-3.5 w-3.5" /> {team.prizePool}
                        </span>
                        <span className="flex items-center justify-end gap-1 font-mono text-[11px] font-semibold text-rose-300">
                          <Clock className="h-3 w-3" /> {countdown.label} ({team.deadline})
                        </span>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-300">{team.pitch}</p>

                    {/* Team Member Count & Clickable Profiles */}
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">
                          Team Profile ({team.memberIds.length}/{team.maxMembers} Members •{' '}
                          <span className={slotsLeft > 0 ? 'text-amber-300' : 'text-emerald-300'}>
                            {slotsLeft > 0 ? `${slotsLeft} slot${slotsLeft > 1 ? 's' : ''} needed` : 'Squad Full'}
                          </span>
                          )
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Lead: {creator?.fullName} ({col?.code})
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {team.memberIds.map((mId) => {
                          const member = users.find((u) => u.id === mId);
                          if (!member) return null;
                          return (
                            <button
                              key={mId}
                              onClick={() => setProfileModalUser(member)}
                              className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 py-1 pl-1 pr-2.5 text-[11px] text-white hover:border-cyan-400/50"
                            >
                              <SmartImage
                                src={member.avatarUrl}
                                alt={member.fullName}
                                className="h-5 w-5 rounded-full object-cover"
                              />
                              <span>{member.fullName.split(' ')[0]}</span>
                              <span className="text-[10px] text-cyan-300">{member.department}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* What Is Needed for This Hackathon */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        What’s Needed for This Hackathon
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {team.rolesNeeded?.map((role) => (
                          <span
                            key={role}
                            className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300"
                          >
                            Need Role: {role}
                          </span>
                        ))}
                        {team.requiredSkills.map((sk) => (
                          <button
                            key={sk}
                            type="button"
                            onClick={() => setSearchSkill((cur) => (cur === sk ? '' : sk))}
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                              searchSkill.toLowerCase() === sk.toLowerCase()
                                ? 'border-cyan-400 bg-cyan-500/25 text-white'
                                : 'border-white/10 bg-white/[0.05] text-cyan-200 hover:border-cyan-400/50'
                            }`}
                          >
                            {sk}
                          </button>
                        ))}
                      </div>
                      {team.requirementsChecklist && team.requirementsChecklist.length > 0 && (
                        <p className="text-[11px] text-slate-400">
                          Required Deliverables: {team.requirementsChecklist.join(' • ')}
                        </p>
                      )}
                    </div>

                    {/* Submission Tracker: Done vs Left + Deadlines */}
                    <div className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-white">Submission Tracker & Deadlines</span>
                        <div className="flex items-center gap-2 text-[11px] font-bold">
                          <span className="text-emerald-300">{submittedList.length} Submitted</span>
                          <span className="text-slate-500">•</span>
                          <span className="text-amber-300">{pendingList.length} Left to Submit</span>
                          <span className="rounded-full bg-white/10 px-2 py-0.5 text-white">{milestonePct}%</span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="ig-btn-gradient h-full rounded-full transition-all"
                          style={{ width: `${milestonePct}%` }}
                        />
                      </div>

                      <div className="space-y-1.5">
                        {team.milestones.map((ms) => (
                          <div
                            key={ms.id}
                            className={`rounded-xl border px-3 py-2 text-[11px] ${
                              ms.done
                                ? 'border-emerald-500/25 bg-emerald-500/10'
                                : 'border-amber-500/25 bg-amber-500/[0.07]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                disabled={!isMember}
                                onClick={() => toggleMilestone(team.id, ms.id)}
                                className="flex flex-1 items-center gap-2 text-left disabled:cursor-default"
                              >
                                {ms.done ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                ) : (
                                  <Circle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                                )}
                                <span className={`font-semibold ${ms.done ? 'text-emerald-200 line-through' : 'text-white'}`}>
                                  {ms.title}
                                </span>
                              </button>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  ms.done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-200'
                                }`}
                              >
                                {ms.done ? 'Submitted ✓' : `Till ${ms.dueDate || team.deadline}`}
                              </span>
                            </div>

                            {ms.submissionUrl ? (
                              <a
                                href={ms.submissionUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-1 inline-flex items-center gap-1 text-[10px] text-cyan-300 hover:underline"
                              >
                                <Link2 className="h-3 w-3" /> {ms.submissionUrl}
                                {ms.submittedBy ? ` (by ${ms.submittedBy})` : ''}
                              </a>
                            ) : (
                              isMember && (
                                <div className="mt-1.5 flex gap-1.5">
                                  <input
                                    value={linkDrafts[ms.id] || ''}
                                    onChange={(e) => setLinkDrafts((prev) => ({ ...prev, [ms.id]: e.target.value }))}
                                    placeholder="Paste repo / deck URL to submit..."
                                    className="flex-1 rounded-lg border border-white/10 bg-slate-950 px-2.5 py-1 text-[10px] text-white"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const url = linkDrafts[ms.id]?.trim();
                                      if (!url) return;
                                      updateHackathonMilestone(team.id, ms.id, {
                                        done: true,
                                        submissionUrl: url,
                                        submittedBy: currentUser.fullName,
                                      });
                                      setLinkDrafts((prev) => ({ ...prev, [ms.id]: '' }));
                                    }}
                                    className="rounded-lg bg-emerald-500/25 px-2.5 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/40"
                                  >
                                    Submit
                                  </button>
                                </div>
                              )
                            )}
                          </div>
                        ))}
                      </div>

                      {isMember && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <input
                            value={newMsTitle[team.id] || ''}
                            onChange={(e) => setNewMsTitle((p) => ({ ...p, [team.id]: e.target.value }))}
                            placeholder="Add deliverable (e.g. Demo Video)..."
                            className="min-w-[140px] flex-1 rounded-xl border border-white/10 bg-slate-900 px-2.5 py-1.5 text-[11px] text-white"
                          />
                          <input
                            value={newMsDue[team.id] || ''}
                            onChange={(e) => setNewMsDue((p) => ({ ...p, [team.id]: e.target.value }))}
                            placeholder="Till date (e.g. Dec 10)"
                            className="w-28 rounded-xl border border-white/10 bg-slate-900 px-2.5 py-1.5 text-[11px] text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              addHackathonMilestone(
                                team.id,
                                newMsTitle[team.id] || '',
                                newMsDue[team.id] || team.deadline
                              );
                              setNewMsTitle((p) => ({ ...p, [team.id]: '' }));
                              setNewMsDue((p) => ({ ...p, [team.id]: '' }));
                            }}
                            className="rounded-xl bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-200 hover:bg-white/20"
                          >
                            + Add
                          </button>
                        </div>
                      )}
                    </div>

                    {isCreator && team.applications.length > 0 && (
                      <div className="space-y-2 rounded-2xl border border-fuchsia-500/30 bg-fuchsia-500/10 p-3">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-300">
                          Incoming Teammate Applications
                        </p>
                        {team.applications.map((app) => {
                          const applicant = users.find((u) => u.id === app.applicantId);
                          return (
                            <div
                              key={app.id}
                              className="flex items-center justify-between gap-2 rounded-xl bg-black/30 p-2 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="font-bold text-white">
                                  {applicant?.fullName} •{' '}
                                  <span className="text-[10px] uppercase text-cyan-300">{app.status}</span>
                                </p>
                                <p className="text-[11px] text-slate-300">{app.rolePitch}</p>
                              </div>
                              {app.status === 'pending' && (
                                <div className="flex gap-1">
                                  <button
                                    onClick={() => reviewHackathonApplication(team.id, app.id, 'accepted')}
                                    className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-300 hover:bg-emerald-500/40"
                                  >
                                    <CheckCircle2 className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => reviewHackathonApplication(team.id, app.id, 'declined')}
                                    className="rounded-lg bg-rose-500/20 p-1.5 text-rose-300 hover:bg-rose-500/40"
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Action Footer: Squad Chat + All-Hackathon Chat + Reminder + Gemini AI Plan */}
                  <div className="mt-4 space-y-2 border-t border-white/10 pt-3.5">
                    <div className="flex flex-wrap gap-2">
                      {isMember ? (
                        <button
                          onClick={() => {
                            const squadThread = threads.find((t) => t.teamId === team.id);
                            if (squadThread) setActiveThreadId(squadThread.id);
                            setActiveTab('messages');
                          }}
                          className="ig-btn-gradient flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-white"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Squad Chat
                        </button>
                      ) : alreadyApplied ? (
                        <div className="flex flex-1 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/10 py-2 text-xs font-semibold text-amber-300">
                          Application Pending
                        </div>
                      ) : applyTargetId === team.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!rolePitch.trim()) return;
                            applyToHackathon(team.id, rolePitch);
                            setRolePitch('');
                            setApplyTargetId(null);
                          }}
                          className="flex flex-1 gap-2"
                        >
                          <input
                            autoFocus
                            value={rolePitch}
                            onChange={(e) => setRolePitch(e.target.value)}
                            placeholder="Your role & skills pitch..."
                            className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-1.5 text-xs text-white"
                          />
                          <button type="submit" className="ig-btn-gradient rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white">
                            Send
                          </button>
                        </form>
                      ) : (
                        <button
                          onClick={() => setApplyTargetId(team.id)}
                          className="ig-btn-gradient flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-white"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Join Team
                        </button>
                      )}

                      <button
                        onClick={() => openHackathonAllChat(team.hackathonName)}
                        className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
                      >
                        <Users className="h-3.5 w-3.5 text-cyan-300" />
                        All-Hack Chat
                      </button>

                      <button
                        onClick={() => addHackathonDeadlineReminder(team.id)}
                        title="Schedule reminder from pending deadlines & official link"
                        className="flex items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                      >
                        <BellPlus className="h-3.5 w-3.5" />
                        Remind
                      </button>

                      <button
                        onClick={() =>
                          runGeminiForText(
                            `Hackathon: ${team.hackathonName} (${team.officialUrl || 'Portal'}) | Deadline: ${team.deadline}\nProject: ${team.title}\nPitch: ${team.pitch}\nSubmitted: ${
                              submittedList.map((s) => `${s.title} (${s.dueDate || ''})`).join(', ') || 'None yet'
                            }\nLeft to Submit: ${
                              pendingList.map((p) => `${p.title} till ${p.dueDate || team.deadline}`).join(', ') || 'All done!'
                            }\nRoles Needed: ${team.rolesNeeded.join(', ')}`
                          )
                        }
                        className="flex items-center gap-1 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                      >
                        <BrainCircuit className="h-3.5 w-3.5" />
                        Gemini Plan
                      </button>
                    </div>
                  </div>
                </Tilt3DCard>
              );
            })}
            {filtered.length === 0 && (
              <div className="glass-3d col-span-full rounded-3xl p-8 text-center">
                <p className="text-sm font-semibold text-white">No hackathon squads matched “{searchSkill}”.</p>
                <button
                  onClick={() => setSearchSkill('')}
                  className="mt-3 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-cyan-300 hover:bg-white/15"
                >
                  Clear Filter
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* VIEW 2: DISCOVER HACKATHONS */}
      {viewMode === 'discover' && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {hackathonEvents.map((ev) => (
            <Tilt3DCard key={ev.id} intensity={5} className="glass-3d flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                    {ev.theme}
                  </span>
                  <button
                    onClick={() => toggleSaveHackathonEvent(ev.id)}
                    className="text-slate-300 hover:text-amber-300"
                  >
                    <Bookmark className={`h-4 w-4 ${ev.saved ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </button>
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-white">{ev.name}</h3>
                <div className="mt-3 space-y-1.5 text-xs text-slate-300">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-fuchsia-400" /> {ev.dateLabel}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-cyan-400" /> {ev.location}
                  </p>
                  <p className="text-[11px] text-slate-400">{ev.eligibility}</p>
                  {ev.requirementsChecklist && (
                    <p className="text-[11px] text-amber-200/90">Need: {ev.requirementsChecklist.join(' • ')}</p>
                  )}
                  {ev.officialUrl && (
                    <a
                      href={ev.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" /> Official Portal ↗
                    </a>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <span className="text-xs font-bold text-amber-300">{ev.prizePool}</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => openHackathonAllChat(ev.name)}
                    className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 hover:bg-white/20"
                  >
                    All Chat
                  </button>
                  <button
                    onClick={() => {
                      setHackathonName(ev.name);
                      setOfficialUrl(ev.officialUrl || 'https://sih.gov.in');
                      setViewMode('teams');
                      setShowCreateForm(true);
                    }}
                    className="ig-btn-gradient rounded-xl px-3 py-1.5 text-[11px] font-semibold text-white"
                  >
                    Form Squad →
                  </button>
                </div>
              </div>
            </Tilt3DCard>
          ))}
        </div>
      )}

      {/* VIEW 3: GEMINI HACKATHON PROBLEM STATEMENT ANALYZER */}
      {viewMode === 'ai_analyzer' && (
        <div className="glass-3d space-y-4 rounded-3xl p-6">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <BrainCircuit className="h-5 w-5 text-cyan-400" />
            Gemini Hackathon Strategy & Submission Planner
          </h3>
          <p className="text-xs text-slate-400">
            Paste any official hackathon problem statement or launch directly from a squad’s <strong>Gemini Plan</strong> button to get a prioritized submission schedule, MVP stack, and role breakdown.
          </p>

          <form onSubmit={handleAnalyzeProblem} className="space-y-3">
            <textarea
              rows={4}
              required
              value={problemStmt}
              onChange={(e) => setProblemStmt(e.target.value)}
              placeholder="e.g. Build an AI-assisted rural maternal health triage system that works offline on low-cost smartphones and syncs wearable vitals to district doctors..."
              className="w-full rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-sm text-white focus:border-fuchsia-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={analyzing}
              className="ig-btn-gradient flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-semibold text-white"
            >
              <Sparkles className="h-4 w-4" />
              {analyzing ? 'Analyzing with Gemini...' : 'Analyze Problem & Generate Roadmap'}
            </button>
          </form>

          {analysisResult && (
            <div className="rounded-2xl border border-cyan-500/30 bg-cyan-950/30 p-5">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                AI-Generated Hackathon Strategy • Verify feasibility with your squad
              </p>
              <RichText content={analysisResult} className="text-xs text-slate-100" />
            </div>
          )}
        </div>
      )}

      {/* Squad Member Profile Quick Preview Modal */}
      {profileModalUser && (
        <div
          onClick={() => setProfileModalUser(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`${profileModalUser.fullName} quick profile`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <div
            ref={profileModalRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="glass-3d w-full max-w-md space-y-4 rounded-3xl p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <SmartImage
                  src={profileModalUser.avatarUrl}
                  alt={profileModalUser.fullName}
                  className="h-14 w-14 rounded-full object-cover ring-2 ring-fuchsia-400/50"
                />
                <div>
                  <h4 className="font-display text-base font-bold text-white">{profileModalUser.fullName}</h4>
                  <p className="text-xs text-cyan-300">
                    @{profileModalUser.handle} • {profileModalUser.department} {profileModalUser.academicYear || ''}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {colleges.find((c) => c.id === profileModalUser.collegeId)?.shortName} • {profileModalUser.hackathonCount} Hackathons
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close member profile modal"
                onClick={() => setProfileModalUser(null)}
                className="rounded-full bg-white/10 p-1.5 text-slate-300"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-slate-300">{profileModalUser.bio}</p>
            <div className="flex flex-wrap gap-1.5">
              {profileModalUser.skills.map((s) => (
                <span key={s} className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200">
                  {s}
                </span>
              ))}
            </div>
            {profileModalUser.id !== currentUser.id && (
              <button
                onClick={() => {
                  openDirectChatWithUser(profileModalUser.id);
                  setProfileModalUser(null);
                }}
                className="ig-btn-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-bold text-white"
              >
                <MessageSquare className="h-4 w-4" />
                Personal Chat with {profileModalUser.fullName.split(' ')[0]}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
