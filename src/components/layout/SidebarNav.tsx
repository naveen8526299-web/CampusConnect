import React from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Building2,
  CalendarCheck,
  Compass,
  Film,
  Globe,
  Home,
  Info,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  PlusSquare,
  Rocket,
  Search,
  Sparkles,
  Sun,
  Trophy,
  User,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import type { NavTab } from '../../types/campus';
import { SmartImage } from '../ui/SmartImage';

interface NavGroup {
  title: string;
  items: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Discover',
    items: [
      { id: 'feed', label: 'Feed', icon: Home },
      { id: 'explore', label: 'Connect', icon: Compass },
      { id: 'world_map', label: 'Coimbatore Map', icon: MapPin },
      { id: 'reels', label: 'Reels', icon: Film },
    ],
  },
  {
    title: 'Collaborate',
    items: [
      { id: 'messages', label: 'Chats & Live', icon: MessageCircle },
      { id: 'hubs', label: 'Learning Hubs', icon: BookOpen },
      { id: 'hackathon', label: 'Hackathon 3D', icon: Trophy },
      { id: 'hackathons', label: 'Hackathons', icon: Rocket },
      { id: 'study', label: 'Study & Quizzes', icon: CalendarCheck },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { id: 'campus_hub', label: 'Campus Hub', icon: Building2 },
      { id: 'gemini_ai', label: 'Gemini AI', icon: Sparkles },
      { id: 'profile', label: 'Profile', icon: User },
    ],
  },
];

interface SidebarNavProps {
  onOpenCommand?: () => void;
  onOpenAbout?: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({ onOpenCommand, onOpenAbout }) => {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    isSignedOut,
    activeCollege,
    colleges,
    setActiveCollegeId,
    threads,
    verifications,
    cloudStatus,
    theme,
    toggleTheme,
    setIsCreateModalOpen,
    setIsAuthModalOpen,
    signOut,
  } = useCampus();

  const unreadTotal = threads.reduce((acc, t) => acc + t.unreadCount, 0);
  const canVerify = ['college_admin', 'hod', 'super_admin'].includes(currentUser.role);
  const pendingVerifs = canVerify
    ? verifications.filter(
        (v) =>
          (currentUser.role === 'super_admin' || v.collegeId === currentUser.collegeId) &&
          (v.status === 'pending_verification' || v.status === 'under_review')
      ).length
    : 0;

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className="cv-chrome sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r px-4 py-4 backdrop-blur-2xl lg:flex xl:w-72"
    >
      <div className="overflow-y-auto no-scrollbar">
        {/* Brand Header */}
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className="mb-4 flex w-full items-center gap-3 rounded-2xl px-2 py-1 text-left transition hover:bg-white/[0.04]"
        >
          <div className="ig-btn-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-lg">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-lg font-bold tracking-tight text-white">
              Campus<span className="ig-gradient-text">Verse</span>
            </h1>
            <div className="flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  cloudStatus.cloudPersistent ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400">
                {cloudStatus.cloudPersistent ? 'Cloud Mesh Live' : 'Campus Spatial UI'}
              </p>
            </div>
          </div>
        </button>

        {/* Quick Command Search */}
        {onOpenCommand && (
          <button
            type="button"
            onClick={onOpenCommand}
            className="mb-3 flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-400 transition hover:border-cyan-400/35 hover:bg-white/[0.06] hover:text-slate-200"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-cyan-400" />
              <span>Quick jump...</span>
            </span>
            <kbd className="rounded-md border border-white/15 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
              ⌘K
            </kbd>
          </button>
        )}

        {/* Multi-College Workspace Switcher */}
        <div className="mb-3 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
          <div className="mb-1 flex items-center justify-between px-1">
            <label
              htmlFor="sidebar-campus-select"
              className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400"
            >
              Active Campus
            </label>
            <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
              VERIFIED
            </span>
          </div>
          <select
            id="sidebar-campus-select"
            value={activeCollege.id}
            onChange={(e) => setActiveCollegeId(e.target.value)}
            className="w-full cursor-pointer rounded-xl bg-slate-900/90 px-2.5 py-1.5 text-xs font-semibold text-white"
          >
            {colleges.map((col) => (
              <option key={col.id} value={col.id} className="bg-slate-900">
                {col.shortName} ({col.code})
              </option>
            ))}
          </select>
        </div>

        {/* Grouped Navigation */}
        <nav className="space-y-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-1 px-3 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`group relative flex w-full items-center justify-between rounded-2xl px-3.5 py-2 text-[13px] font-medium transition-colors ${
                        active ? 'text-white' : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="sidebar-active-pill"
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          className="absolute inset-0 rounded-2xl border border-cyan-400/25 bg-gradient-to-r from-cyan-500/18 via-violet-500/15 to-fuchsia-500/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                        />
                      )}
                      <div className="relative z-10 flex items-center gap-3">
                        <Icon
                          className={`h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110 ${
                            active
                              ? 'text-cyan-300'
                              : item.id === 'gemini_ai'
                              ? 'text-cyan-400'
                              : 'text-slate-400 group-hover:text-white'
                          }`}
                        />
                        <span>{item.label}</span>
                      </div>
                      {item.id === 'messages' && unreadTotal > 0 && (
                        <span className="relative z-10 rounded-full bg-gradient-to-r from-pink-500 to-violet-500 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          {unreadTotal}
                        </span>
                      )}
                      {item.id === 'campus_hub' && pendingVerifs > 0 && (
                        <span className="relative z-10 rounded-full bg-amber-500/25 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                          {pendingVerifs}
                        </span>
                      )}
                      {item.id === 'gemini_ai' && (
                        <span className="relative z-10 rounded-full bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-cyan-300">
                          AI
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="ig-btn-gradient mt-2 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold text-white"
          >
            <PlusSquare className="h-4 w-4" />
            Create Post / Story
          </button>
        </nav>
      </div>

      {/* Bottom Theme, About & Security Auth Bar */}
      <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-indigo-500" />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          {onOpenAbout && (
            <button
              type="button"
              onClick={onOpenAbout}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <Info className="h-3.5 w-3.5 text-cyan-400" />
              About / Share
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
        {isSignedOut ? (
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="ig-btn-gradient flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold text-white"
          >
            <span>Sign In / Register</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] p-2 text-left transition hover:border-cyan-400/40 hover:bg-white/[0.08]"
            >
              <div className="ig-story-ring shrink-0 rounded-full p-[2px]">
                <SmartImage
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  className="h-8 w-8 rounded-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-white">{currentUser.fullName}</p>
                <p className="truncate font-mono text-[10px] text-slate-400">
                  {currentUser.role.replace('_', ' ').toUpperCase()}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign Out"
              title="Sign Out"
              className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-rose-200 transition hover:bg-rose-500/20 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </>
        )}
        </div>
      </div>
    </aside>
  );
};
