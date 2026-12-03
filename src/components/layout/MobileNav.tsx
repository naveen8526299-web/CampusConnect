import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Building2,
  CalendarCheck,
  Compass,
  Film,
  Globe,
  Home,
  Info,
  LayoutGrid,
  MessageCircle,
  Moon,
  Plus,
  Rocket,
  Search,
  Sparkles,
  Sun,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import type { NavTab } from '../../types/campus';
import { SmartImage } from '../ui/SmartImage';

interface MobileNavProps {
  onOpenCommand?: () => void;
  onOpenAbout?: () => void;
}

const ALL_MOBILE_ROUTES: {
  id: NavTab;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'feed', label: 'Feed', desc: 'Stories & Posts', icon: Home },
  { id: 'explore', label: 'Connect', desc: 'Find Peers', icon: Compass },
  { id: 'world_map', label: '50 km Map', desc: 'Coimbatore Radar', icon: Globe },
  { id: 'reels', label: 'Reels', desc: 'Campus Demos', icon: Film },
  { id: 'messages', label: 'Chats', desc: 'DMs & Live Stage', icon: MessageCircle },
  { id: 'hubs', label: 'Learning Hubs', desc: 'Channels & Polls', icon: BookOpen },
  { id: 'hackathon', label: 'Hackathon 3D', desc: 'Poster & Prize Draw', icon: Trophy },
  { id: 'hackathons', label: 'Hackathons', desc: 'Teams & Deadlines', icon: Rocket },
  { id: 'study', label: 'Study & Quiz', desc: 'Alerts & AI Quiz', icon: CalendarCheck },
  { id: 'campus_hub', label: 'Campus Hub', desc: 'Notices & Vault', icon: Building2 },
  { id: 'gemini_ai', label: 'Gemini AI', desc: 'Ask Assistant', icon: Sparkles },
  { id: 'profile', label: 'Profile', desc: '3D Pass & Radar', icon: User },
];

export const MobileNav: React.FC<MobileNavProps> = ({ onOpenCommand, onOpenAbout }) => {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    isSignedOut,
    signOut,
    threads,
    theme,
    toggleTheme,
    setIsCreateModalOpen,
    setIsAuthModalOpen,
    activeCollege,
    colleges,
    setActiveCollegeId,
  } = useCampus();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const unreadTotal = threads.reduce((acc, t) => acc + t.unreadCount, 0);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const primaryBottomItems: {
    id: NavTab | 'create' | 'more';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'feed', label: 'Feed', icon: Home },
    { id: 'world_map', label: 'Map', icon: Globe },
    { id: 'create', label: 'Create', icon: Plus },
    { id: 'messages', label: 'Chats', icon: MessageCircle },
    { id: 'more', label: 'Explore', icon: LayoutGrid },
  ];

  const isMoreRoute = !['feed', 'world_map', 'messages'].includes(activeTab);

  return (
    <>
      <header className="cv-chrome sticky top-0 z-40 flex items-center justify-between border-b px-4 py-2.5 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="ig-btn-gradient flex h-8 w-8 items-center justify-center rounded-xl">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <span className="font-display text-base font-bold text-white">
              Campus<span className="ig-gradient-text">Verse</span>
            </span>
            <p className="font-mono text-[10px] text-slate-400">{activeCollege.shortName}</p>
          </div>
        </button>

        <div className="flex items-center gap-1.5">
          {onOpenCommand && (
            <button
              type="button"
              onClick={onOpenCommand}
              aria-label="Quick search and jump"
              className="rounded-xl border border-white/10 bg-white/[0.06] p-2 text-slate-200 hover:bg-white/15"
            >
              <Search className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="rounded-xl border border-white/10 bg-white/[0.06] p-2 text-slate-200 hover:bg-white/15"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-indigo-500" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gemini_ai')}
            aria-label="Open Gemini AI Assistant"
            className="rounded-xl border border-cyan-400/25 bg-cyan-500/15 p-2 text-cyan-300 hover:bg-cyan-500/25"
          >
            <Sparkles className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            aria-label="Open account and security settings"
            className="ig-story-ring rounded-full p-[2px]"
          >
            <SmartImage
              src={currentUser.avatarUrl}
              alt={currentUser.fullName}
              className="h-7 w-7 rounded-full object-cover"
            />
          </button>
        </div>
      </header>

      {/* Clean 5-Slot Mobile Dock */}
      <nav
        aria-label="Mobile bottom navigation"
        className="cv-chrome fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-2xl border px-2 py-1.5 shadow-2xl backdrop-blur-2xl lg:hidden"
      >
        {primaryBottomItems.map((item) => {
          const Icon = item.icon;
          const navId = item.id;
          if (navId === 'create') {
            return (
              <button
                key="create"
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                aria-label="Create post or story"
                className="ig-btn-gradient -mt-3 flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-lg"
              >
                <Icon className="h-5 w-5" />
              </button>
            );
          }

          const active =
            navId === 'more' ? drawerOpen || isMoreRoute : activeTab === navId;

          return (
            <button
              key={navId}
              type="button"
              onClick={() => {
                if (navId === 'more') {
                  setDrawerOpen((o) => !o);
                } else {
                  setDrawerOpen(false);
                  setActiveTab(navId);
                }
              }}
              aria-current={active && navId !== 'more' ? 'page' : undefined}
              className={`relative flex min-w-[54px] flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-medium transition ${
                active ? 'text-cyan-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              <div className="relative">
                <Icon className="h-4 w-4" />
                {navId === 'messages' && unreadTotal > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-pink-500 px-1 text-[8px] font-bold text-white">
                    {unreadTotal}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Full Workspace Drawer on Mobile ("Explore") */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="All CampusVerse sections"
            className="fixed inset-0 z-50 flex items-end bg-black/75 p-3 backdrop-blur-md lg:hidden"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-3d max-h-[82vh] w-full overflow-y-auto rounded-3xl p-4"
            >
              <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h2 className="font-display text-sm font-bold text-white">All CampusVerse Spaces</h2>
                  <p className="text-[11px] text-slate-400">Switch views or verified college</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-full bg-white/10 p-1.5 text-slate-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-3">
                <select
                  aria-label="Switch active campus"
                  value={activeCollege.id}
                  onChange={(e) => setActiveCollegeId(e.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-white"
                >
                  {colleges.map((col) => (
                    <option key={col.id} value={col.id} className="bg-slate-900">
                      {col.name} ({col.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {ALL_MOBILE_ROUTES.map((route) => {
                  const Icon = route.icon;
                  const active = activeTab === route.id;
                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(route.id);
                        setDrawerOpen(false);
                      }}
                      className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition ${
                        active
                          ? 'border-cyan-400/45 bg-cyan-500/15 text-white'
                          : 'border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]'
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">{route.label}</p>
                        <p className="truncate text-[10px] text-slate-400">{route.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
              {onOpenAbout && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenAbout();
                  }}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
                >
                  <Info className="h-4 w-4" />
                  About & Share CampusVerse (campusverse-five.vercel.app)
                </button>
              )}
              <div className="mt-2 grid grid-cols-2 gap-2">
                {isSignedOut ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setIsAuthModalOpen(true);
                    }}
                    className="ig-btn-gradient col-span-2 rounded-2xl py-2.5 text-xs font-bold text-white"
                  >
                    Sign In / Register
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        setActiveTab('profile');
                      }}
                      className="rounded-2xl border border-white/10 bg-white/5 py-2 text-xs font-semibold text-white"
                    >
                      My Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        signOut();
                      }}
                      className="rounded-2xl border border-rose-500/35 bg-rose-500/15 py-2 text-xs font-semibold text-rose-200"
                    >
                      Sign Out
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
