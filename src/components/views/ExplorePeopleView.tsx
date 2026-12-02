import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  BadgeCheck,
  Building2,
  GraduationCap,
  MessageCircle,
  Rocket,
  Search,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import type { CampusUser } from '../../types/campus';
import { SmartImage } from '../ui/SmartImage';
import { Tilt3DCard } from '../ui/Tilt3DCard';

const SKILL_FILTERS = ['All', 'Python', 'React', 'Machine Learning', 'UI/UX Design', 'Hardware', 'Node.js'];

export const ExplorePeopleView: React.FC = () => {
  const {
    users,
    colleges,
    currentUser,
    connectedUserIds,
    toggleConnectUser,
    openDirectChatWithUser,
    verifications,
    setActiveTab,
  } = useCampus();

  const isAdmin = ['college_admin', 'hod', 'super_admin'].includes(currentUser.role);
  const pendingVerifsCount = verifications.filter(
    (v) =>
      (currentUser.role === 'super_admin' || v.collegeId === currentUser.collegeId) &&
      (v.status === 'pending_verification' || v.status === 'under_review')
  ).length;

  const [query, setQuery] = useState('');
  const [collegeFilter, setCollegeFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'faculty' | 'hackathon_ready'>('all');
  const [skillFilter, setSkillFilter] = useState<string>('All');
  const [selectedUser, setSelectedUser] = useState<CampusUser | null>(null);

  useEffect(() => {
    if (!selectedUser) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedUser(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedUser]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (u.id === currentUser.id) return false;
      if (u.verificationStatus !== 'approved') return false;
      if (!u.privacy.allowCrossCollegeConnect && u.collegeId !== currentUser.collegeId) return false;
      if (collegeFilter !== 'all' && u.collegeId !== collegeFilter) return false;
      if (roleFilter === 'student' && u.role !== 'student') return false;
      if (roleFilter === 'faculty' && u.role !== 'faculty' && u.role !== 'hod') return false;
      if (roleFilter === 'hackathon_ready' && !u.openToHackathons) return false;
      if (
        skillFilter !== 'All' &&
        !u.skills.some((s) => s.toLowerCase().includes(skillFilter.toLowerCase()))
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase();
        const match =
          u.fullName.toLowerCase().includes(q) ||
          u.handle.toLowerCase().includes(q) ||
          u.department.toLowerCase().includes(q) ||
          (u.academicYear || '').toLowerCase().includes(q) ||
          (u.section || '').toLowerCase().includes(q) ||
          u.bio.toLowerCase().includes(q) ||
          u.skills.some((s) => s.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [users, currentUser, collegeFilter, roleFilter, skillFilter, query]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {currentUser.verificationStatus !== 'approved' && (
        <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 px-5 py-3.5 text-xs text-amber-200">
          <strong>Verification Pending:</strong> Your College ID & selfie have been submitted to{' '}
          <strong>{colleges.find((c) => c.id === currentUser.collegeId)?.shortName || 'your college'}</strong> Admin.
          Once approved, your profile automatically becomes discoverable here for peers and teams!
        </div>
      )}

      {isAdmin && pendingVerifsCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/35 bg-cyan-500/10 px-5 py-3.5 text-xs text-cyan-200">
          <span>
            <strong>Admin Notice:</strong> You have <strong>{pendingVerifsCount}</strong> student ID
            verification(s) waiting for review before they appear on Connect.
          </span>
          <button
            onClick={() => setActiveTab('campus_hub')}
            className="ig-btn-gradient rounded-xl px-4 py-1.5 text-xs font-bold text-white"
          >
            Open Verification Portal →
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="glass-3d rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/20 px-3 py-1 text-[11px] font-bold text-fuchsia-300">
              <Sparkles className="h-3.5 w-3.5" />
              Instagram-Style Multi-College Discovery
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
              Connect with Builders, Peers & Faculty Mentors
            </h2>
            <p className="text-sm text-slate-400">
              Discover students across departments, academic years, and verified partner colleges.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5">
            <div className="text-right">
              <p className="text-lg font-extrabold text-white">{connectedUserIds.length}</p>
              <p className="text-[11px] text-slate-400">Active Connections</p>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, @handle, department, or skill..."
              className="w-full rounded-2xl border border-white/10 bg-slate-900/80 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 px-3 md:col-span-4">
            <Building2 className="h-4 w-4 text-cyan-400" />
            <select
              value={collegeFilter}
              onChange={(e) => setCollegeFilter(e.target.value)}
              className="w-full bg-transparent py-2.5 text-sm text-white focus:outline-none"
            >
              <option value="all" className="bg-slate-900">All Verified Colleges</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id} className="bg-slate-900">
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 px-3 md:col-span-3">
            <GraduationCap className="h-4 w-4 text-fuchsia-400" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
              className="w-full bg-transparent py-2.5 text-sm text-white focus:outline-none"
            >
              <option value="all" className="bg-slate-900">Everyone</option>
              <option value="student" className="bg-slate-900">Students</option>
              <option value="faculty" className="bg-slate-900">Faculty & Mentors</option>
              <option value="hackathon_ready" className="bg-slate-900">Open to Hackathons</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {SKILL_FILTERS.map((skill) => (
            <button
              key={skill}
              onClick={() => setSkillFilter(skill)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                skillFilter === skill
                  ? 'ig-btn-gradient text-white'
                  : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {skill}
            </button>
          ))}
        </div>
      </div>

      {/* 3D People Grid */}
      {filteredUsers.length === 0 ? (
        <div className="glass-3d space-y-3 rounded-3xl p-10 text-center">
          <Sparkles className="mx-auto h-9 w-9 text-cyan-400" />
          <h3 className="font-display text-lg font-bold text-white">No matching students or faculty</h3>
          <p className="mx-auto max-w-md text-xs text-slate-400">
            Try clearing one of your active college, skill, or role filters to view verified campus builders.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCollegeFilter('all');
              setRoleFilter('all');
              setSkillFilter('All');
            }}
            className="ig-btn-gradient rounded-xl px-4 py-2 text-xs font-semibold text-white"
          >
            Reset Discovery Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredUsers.map((person) => {
          const college = colleges.find((c) => c.id === person.collegeId);
          const isConnected = connectedUserIds.includes(person.id);

          return (
            <Tilt3DCard key={person.id} intensity={6} className="glass-3d flex flex-col justify-between p-0">
              <div>
                {/* 3D Cover Gradient */}
                <div className={`relative h-24 bg-gradient-to-r ${person.coverGradient}`}>
                  <div className="absolute inset-0 bg-black/20" />
                  <div className="absolute right-3 top-3 flex gap-1.5">
                    {person.openToHackathons && (
                      <span className="flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 backdrop-blur-md">
                        <Rocket className="h-3 w-3" /> Hack Ready
                      </span>
                    )}
                    {person.mentorshipAvailable && (
                      <span className="rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300 backdrop-blur-md">
                        Mentor
                      </span>
                    )}
                  </div>
                </div>

                {/* Overlapping Avatar + Info */}
                <div className="relative z-10 px-5 pb-4">
                  <div className="relative z-10 -mt-10 mb-3 flex items-end justify-between">
                    <div
                      onClick={() => setSelectedUser(person)}
                      className="ig-story-ring cursor-pointer rounded-full p-[2.5px] shadow-xl"
                    >
                      <SmartImage
                        src={person.avatarUrl}
                        alt={person.fullName}
                        className="h-16 w-16 rounded-full object-cover ring-4 ring-[#0b0f1e]"
                      />
                    </div>
                    <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-white">
                      {college?.shortName}
                    </span>
                  </div>

                  <div
                    onClick={() => setSelectedUser(person)}
                    className="cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-display text-base font-bold text-white">
                        {person.fullName}
                      </h3>
                      {person.verified && <BadgeCheck className="h-4 w-4 text-cyan-400" />}
                    </div>
                    <p className="text-xs text-slate-400">
                      @{person.handle} • {person.department}{' '}
                      {person.academicYear ? `• ${person.academicYear}` : `• ${person.designation}`}
                    </p>
                  </div>

                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-300">
                    {person.bio}
                  </p>

                  {/* Skills */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {person.skills.slice(0, 4).map((sk) => (
                      <span
                        key={sk}
                        className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="flex items-center gap-2 border-t border-white/10 px-5 py-3.5">
                <button
                  onClick={() => toggleConnectUser(person.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-semibold transition ${
                    isConnected
                      ? 'border border-white/15 bg-white/10 text-white hover:bg-white/15'
                      : 'ig-btn-gradient text-white'
                  }`}
                >
                  {isConnected ? (
                    <>
                      <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                      Connected
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-3.5 w-3.5" />
                      Connect
                    </>
                  )}
                </button>
                <button
                  onClick={() => openDirectChatWithUser(person.id)}
                  className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Chat
                </button>
                <button
                  onClick={() => setSelectedUser(person)}
                  className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/15"
                >
                  View
                </button>
              </div>
            </Tilt3DCard>
          );
        })}
        </div>
      )}

      {/* Selected User 3D Portfolio Modal */}
      {selectedUser && (
        <div
          onClick={() => setSelectedUser(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedUser.fullName} profile preview`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-3d max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="ig-story-ring rounded-full p-[3px]">
                  <SmartImage
                    src={selectedUser.avatarUrl}
                    alt={selectedUser.fullName}
                    className="h-16 w-16 rounded-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display text-xl font-bold text-white">
                      {selectedUser.fullName}
                    </h3>
                    {selectedUser.verified && <BadgeCheck className="h-5 w-5 text-cyan-400" />}
                  </div>
                  <p className="text-xs text-slate-400">
                    @{selectedUser.handle} •{' '}
                    {colleges.find((c) => c.id === selectedUser.collegeId)?.name}
                  </p>
                  <p className="mt-0.5 text-xs text-fuchsia-300">
                    {selectedUser.department} •{' '}
                    {selectedUser.academicYear || selectedUser.designation}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close profile modal"
                className="rounded-full bg-white/10 p-2 text-slate-300 hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-sm text-slate-200">{selectedUser.bio}</p>

            {(selectedUser.githubUrl || selectedUser.linkedinUrl || selectedUser.portfolioUrl) && (
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {selectedUser.githubUrl && (
                  <a
                    href={selectedUser.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-cyan-300 hover:bg-white/10"
                  >
                    GitHub ↗
                  </a>
                )}
                {selectedUser.linkedinUrl && (
                  <a
                    href={selectedUser.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-cyan-300 hover:bg-white/10"
                  >
                    LinkedIn ↗
                  </a>
                )}
                {selectedUser.portfolioUrl && (
                  <a
                    href={selectedUser.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-fuchsia-300 hover:bg-white/10"
                  >
                    Portfolio ↗
                  </a>
                )}
              </div>
            )}

            {selectedUser.privacy.showProjectsPublicly && selectedUser.projects.length > 0 && (
              <div className="mt-5 space-y-2.5">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <Award className="h-4 w-4 text-amber-400" />
                  Featured Projects & Achievements
                </h4>
                {selectedUser.projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">{proj.title}</span>
                      {proj.badge && (
                        <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                          {proj.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{proj.summary}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {proj.techStack.map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-cyan-300"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button
                onClick={() => toggleConnectUser(selectedUser.id)}
                className="ig-btn-gradient flex-1 rounded-2xl py-2.5 text-sm font-semibold text-white"
              >
                {connectedUserIds.includes(selectedUser.id) ? 'Connected' : 'Connect Now'}
              </button>
              <button
                onClick={() => {
                  const id = selectedUser.id;
                  setSelectedUser(null);
                  openDirectChatWithUser(id);
                }}
                className="flex-1 rounded-2xl border border-white/15 bg-white/10 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
              >
                Send Direct Message
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
