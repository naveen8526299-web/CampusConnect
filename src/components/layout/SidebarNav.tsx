import React from 'react';
import {
  BookOpen,
  Building2,
  CalendarCheck,
  Compass,
  Film,
  Globe,
  Home,
  LogOut,
  MessageCircle,
  PlusSquare,
  Rocket,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import type { NavTab } from '../../types/campus';
import { SmartImage } from '../ui/SmartImage';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'feed', label: 'Feed', icon: Home },
  { id: 'explore', label: 'Connect', icon: Compass },
  { id: 'world_map', label: 'World Map', icon: Globe },
  { id: 'reels', label: 'Reels', icon: Film },
  { id: 'hubs', label: 'Learning Hubs', icon: BookOpen },
  { id: 'messages', label: 'Chats & Live', icon: MessageCircle },
  { id: 'hackathons', label: 'Hackathons', icon: Rocket },
  { id: 'study', label: 'Study & Quizzes', icon: CalendarCheck },
  { id: 'attendance', label: 'AttendanceGuard', icon: ShieldCheck },
  { id: 'campus_hub', label: 'Campus Hub', icon: Building2 },
  { id: 'gemini_ai', label: 'Gemini AI', icon: Sparkles },
  { id: 'profile', label: 'Profile', icon: User },
];

export const SidebarNav: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    activeCollege,
    colleges,
    setActiveCollegeId,
    threads,
    setIsCreateModalOpen,
    setIsAuthModalOpen,
    signOut,
  } = useCampus();

  const unreadTotal = threads.reduce((acc, t) => acc + t.unreadCount, 0);

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-white/10 bg-[#070a14]/92 px-4 py-4 backdrop-blur-2xl lg:flex xl:w-72">
      <div className="overflow-y-auto no-scrollbar">
        {/* Brand Header */}
        <div
          onClick={() => setActiveTab('feed')}
          className="mb-4 flex cursor-pointer items-center gap-3 px-2"
        >
          <div className="ig-btn-gradient flex h-10 w-10 items-center justify-center rounded-2xl shadow-lg">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="font-display text-lg font-extrabold tracking-tight text-white">
              Campus<span className="ig-gradient-text">Verse</span>
            </h1>
            <p className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
              Smart Campus 3D
            </p>
          </div>
        </div>

        {/* Multi-College Workspace Switcher */}
        <div className="mb-3 rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
          <div className="mb-1 flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Active Campus
            </span>
            <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
              VERIFIED
            </span>
          </div>
          <select
            value={activeCollege.id}
            onChange={(e) => setActiveCollegeId(e.target.value)}
            className="w-full cursor-pointer rounded-xl bg-slate-900/90 px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none"
          >
            {colleges.map((col) => (
              <option key={col.id} value={col.id} className="bg-slate-900">
                {col.shortName} ({col.code})
              </option>
            ))}
          </select>
        </div>

        {/* Primary Nav */}
        <nav className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`group flex w-full items-center justify-between rounded-2xl px-3.5 py-2 text-[13px] font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-fuchsia-500/20 via-violet-500/15 to-cyan-500/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] ring-1 ring-white/15'
                    : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110 ${
                      active
                        ? 'text-fuchsia-400'
                        : item.id === 'gemini_ai'
                        ? 'text-cyan-400'
                        : 'text-slate-400 group-hover:text-white'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.id === 'messages' && unreadTotal > 0 && (
                  <span className="rounded-full bg-gradient-to-r from-pink-500 to-violet-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {unreadTotal}
                  </span>
                )}
                {item.id === 'gemini_ai' && (
                  <span className="rounded-full bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300">
                    AI
                  </span>
                )}
              </button>
            );
          })}

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="ig-btn-gradient mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold text-white transition"
          >
            <PlusSquare className="h-4 w-4" />
            Create Post / Story
          </button>
        </nav>
      </div>

      {/* Bottom Profile & Security Auth Bar */}
      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={() => setIsAuthModalOpen(true)}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] p-2 text-left transition hover:border-fuchsia-500/40 hover:bg-white/[0.08]"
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
            <p className="truncate text-[10px] text-slate-400">
              {currentUser.role.replace('_', ' ').toUpperCase()}
            </p>
          </div>
        </button>
        <button
          onClick={signOut}
          title="Sign Out / Login with Phone & Password"
          className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
};
