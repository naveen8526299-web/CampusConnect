import React, { useState } from 'react';
import {
  Bookmark,
  BrainCircuit,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Globe,
  MapPin,
  MessageSquare,
  Plus,
  Rocket,
  Search,
  Sparkles,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { askGeminiAssistant } from '../../lib/api';
import { RichText } from '../ui/RichText';
import { SmartImage } from '../ui/SmartImage';
import { Tilt3DCard } from '../ui/Tilt3DCard';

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
    setActiveTab,
    threads,
    setActiveThreadId,
  } = useCampus();

  const [viewMode, setViewMode] = useState<'teams' | 'discover' | 'ai_analyzer'>('teams');
  const [searchSkill, setSearchSkill] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [applyTargetId, setApplyTargetId] = useState<string | null>(null);
  const [rolePitch, setRolePitch] = useState('');

  // Problem Statement AI Analyzer
  const [problemStmt, setProblemStmt] = useState('');
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Create team form state
  const [title, setTitle] = useState('');
  const [hackathonName, setHackathonName] = useState('');
  const [pitch, setPitch] = useState('');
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
      team.requiredSkills.some((s) => s.toLowerCase().includes(q))
    );
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !pitch.trim()) return;
    createHackathonTeam({
      title: title.trim(),
      hackathonName: hackathonName.trim() || 'CampusVerse Innovation Cup',
      pitch: pitch.trim(),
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

  const handleAnalyzeProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!problemStmt.trim()) return;
    setAnalyzing(true);
    const res = await askGeminiAssistant({
      mode: 'hackathon_problem',
      prompt: `Analyze this hackathon problem statement and provide core problem, recommended tech stack, MVP scope, team roles, and 48-hour roadmap:\n${problemStmt}`,
      context: { userName: currentUser.fullName, department: currentUser.department },
    });
    setAnalysisResult(res.reply);
    setAnalyzing(false);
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
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
              Discover Competitions, Build Squads & Ship Projects
            </h2>
            <p className="text-sm text-slate-400">
              Find hackathons, recruit teammates across colleges, track milestones, and analyze problem statements with Gemini.
            </p>
          </div>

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

        <div className="mt-5 flex flex-wrap gap-2">
          {[
            { id: 'teams', label: 'Active Squads & Workspaces', icon: Users },
            { id: 'discover', label: 'Discover Hackathons', icon: Trophy },
            { id: 'ai_analyzer', label: 'Gemini Problem Statement AI', icon: BrainCircuit },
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
          <h3 className="font-display text-lg font-bold text-white">Post a New Hackathon Idea</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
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
          </div>
          <textarea
            required
            rows={2}
            value={pitch}
            onChange={(e) => setPitch(e.target.value)}
            placeholder="Describe the problem, proposed solution, and team roles needed..."
            className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white"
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
              placeholder="Roles Needed (e.g. AI Dev, Presenter)"
              className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-xs text-white"
            />
            <input
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              placeholder="Deadline"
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

      {/* VIEW 1: ACTIVE TEAMS */}
      {viewMode === 'teams' && (
        <>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchSkill}
              onChange={(e) => setSearchSkill(e.target.value)}
              placeholder="Filter teams by skill (e.g. Python, Hardware, ROS2, UI/UX) or hackathon name..."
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
              const completedMilestones = team.milestones.filter((m) => m.done).length;
              const milestonePct =
                team.milestones.length > 0 ? Math.round((completedMilestones / team.milestones.length) * 100) : 0;

              return (
                <Tilt3DCard key={team.id} intensity={4} className="glass-3d flex flex-col justify-between p-6">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-[10px] font-bold text-fuchsia-300">
                            {team.hackathonName}
                          </span>
                          {team.crossCollegeOpen && (
                            <span className="flex items-center gap-1 rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                              <Globe className="h-3 w-3" /> Cross-College
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 font-display text-lg font-bold text-white">{team.title}</h3>
                      </div>

                      <div className="text-right">
                        <span className="flex items-center gap-1 text-xs font-bold text-amber-300">
                          <Trophy className="h-3.5 w-3.5" /> {team.prizePool}
                        </span>
                        <span className="flex items-center justify-end gap-1 text-[11px] text-slate-400">
                          <Clock className="h-3 w-3" /> {team.deadline}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-300">{team.pitch}</p>

                    <div className="flex flex-wrap gap-1.5">
                      {team.requiredSkills.map((sk) => (
                        <span
                          key={sk}
                          className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200"
                        >
                          {sk}
                        </span>
                      ))}
                      {team.rolesNeeded?.map((role) => (
                        <span
                          key={role}
                          className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300"
                        >
                          Need: {role}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] p-3">
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-2">
                          {team.memberIds.map((mId) => {
                            const member = users.find((u) => u.id === mId);
                            if (!member) return null;
                            return (
                              <SmartImage
                                key={mId}
                                src={member.avatarUrl}
                                alt={member.fullName}
                                className="h-8 w-8 rounded-full object-cover ring-2 ring-[#0b0f1e]"
                              />
                            );
                          })}
                        </div>
                        <span className="text-xs text-slate-300">
                          Lead: <strong>{creator?.fullName}</strong> ({col?.code})
                        </span>
                      </div>
                      <span className="flex items-center gap-1 text-xs font-bold text-white">
                        <Users className="h-3.5 w-3.5 text-fuchsia-400" />
                        {team.memberIds.length}/{team.maxMembers}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-300">Project Milestones</span>
                        <span className="font-bold text-emerald-300">{milestonePct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="ig-btn-gradient h-full rounded-full transition-all"
                          style={{ width: `${milestonePct}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {team.milestones.map((ms) => (
                          <button
                            key={ms.id}
                            disabled={!isMember}
                            onClick={() => toggleMilestone(team.id, ms.id)}
                            className="flex items-center gap-2 rounded-xl bg-white/[0.03] px-2.5 py-1.5 text-left text-[11px] text-slate-300 hover:bg-white/[0.07] disabled:cursor-default"
                          >
                            {ms.done ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            ) : (
                              <Circle className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                            )}
                            <span className={ms.done ? 'line-through opacity-70' : ''}>{ms.title}</span>
                          </button>
                        ))}
                      </div>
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

                  <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4">
                    {isMember ? (
                      <button
                        onClick={() => {
                          const squadThread = threads.find((t) => t.teamId === team.id);
                          if (squadThread) setActiveThreadId(squadThread.id);
                          setActiveTab('messages');
                        }}
                        className="ig-btn-gradient flex flex-1 items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-semibold text-white"
                      >
                        <MessageSquare className="h-4 w-4" />
                        Open Squad Chat & Screen Share
                      </button>
                    ) : alreadyApplied ? (
                      <div className="flex flex-1 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/10 py-2.5 text-xs font-semibold text-amber-300">
                        Application Pending Review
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
                          className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                        <button type="submit" className="ig-btn-gradient rounded-xl px-4 py-2 text-xs font-semibold text-white">
                          Send
                        </button>
                      </form>
                    ) : (
                      <button
                        onClick={() => setApplyTargetId(team.id)}
                        className="ig-btn-gradient flex flex-1 items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-semibold text-white"
                      >
                        <Sparkles className="h-4 w-4" />
                        Apply to Join Team
                      </button>
                    )}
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
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                <span className="text-xs font-bold text-amber-300">{ev.prizePool}</span>
                <button
                  onClick={() => {
                    setHackathonName(ev.name);
                    setViewMode('teams');
                    setShowCreateForm(true);
                  }}
                  className="ig-btn-gradient rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Form Squad →
                </button>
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
            Gemini Hackathon Problem Statement Analyzer
          </h3>
          <p className="text-xs text-slate-400">
            Paste any official hackathon problem statement below. Gemini suggests the core problem, tech stack, MVP scope, team roles, and 48-hour development roadmap.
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
    </div>
  );
};
