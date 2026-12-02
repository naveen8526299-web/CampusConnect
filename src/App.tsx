import React, { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  AlertTriangle,
  Clock,
  PlusSquare,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { MobileNav } from './components/layout/MobileNav';
import { SidebarNav } from './components/layout/SidebarNav';
import { AuthModal } from './components/ui/AuthModal';
import { CommandPaletteModal } from './components/ui/CommandPaletteModal';
import { CreatePostModal } from './components/ui/CreatePostModal';
import { StoryViewerModal } from './components/ui/StoryViewerModal';
import { FeedView } from './components/views/FeedView';
import { MessagesView } from './components/views/MessagesView';
import { CampusProvider, useCampus } from './context/CampusContext';
import type { NavTab } from './types/campus';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

const CampusHubView = lazy(() =>
  import('./components/views/CampusHubView').then((m) => ({ default: m.CampusHubView }))
);
const ExplorePeopleView = lazy(() =>
  import('./components/views/ExplorePeopleView').then((m) => ({ default: m.ExplorePeopleView }))
);
const GeminiAssistantView = lazy(() =>
  import('./components/views/GeminiAssistantView').then((m) => ({ default: m.GeminiAssistantView }))
);
const HackathonsView = lazy(() =>
  import('./components/views/HackathonsView').then((m) => ({ default: m.HackathonsView }))
);
const LearningHubsView = lazy(() =>
  import('./components/views/LearningHubsView').then((m) => ({ default: m.LearningHubsView }))
);
const ProfileView = lazy(() =>
  import('./components/views/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const ReelsView = lazy(() =>
  import('./components/views/ReelsView').then((m) => ({ default: m.ReelsView }))
);
const StudyProductivityView = lazy(() =>
  import('./components/views/StudyProductivityView').then((m) => ({ default: m.StudyProductivityView }))
);
const WorldSnapMapView = lazy(() =>
  import('./components/views/WorldSnapMapView').then((m) => ({ default: m.WorldSnapMapView }))
);

const TAB_HEADINGS: Record<NavTab, { title: string; subtitle: string }> = {
  feed: { title: 'Campus Feed', subtitle: 'Stories, project launches & campus announcements' },
  explore: { title: 'Discover Peers', subtitle: 'Find verified students, alumni & mentors by skills' },
  world_map: { title: 'Coimbatore 50 km Radar', subtitle: 'Techzone corridor, libraries, transit & live peers' },
  reels: { title: 'Campus Reels', subtitle: 'Short-form demos & build logs' },
  hubs: { title: 'Learning Hubs', subtitle: 'Focused study channels, notes & polls' },
  messages: { title: 'Chats & Live Stage', subtitle: 'Direct DMs, squad discussions & voice rooms' },
  hackathons: { title: 'Hackathons & Squads', subtitle: 'Submissions, roles, deadlines & AI planning' },
  study: { title: 'Study & Quizzes', subtitle: 'Academic reminders, quiet hours & practice quizzes' },
  campus_hub: { title: 'Smart Campus Hub', subtitle: 'Official notices, internships, safety & ID vault' },
  gemini_ai: { title: 'Gemini AI Assistant', subtitle: 'Coursework, code review & hackathon strategy' },
  profile: { title: 'Profile & 3D Pass', subtitle: 'Digital identity pass, bio, skills & Snap Radar' },
};

const ViewLoadingSkeleton: React.FC = () => (
  <div className="mx-auto max-w-6xl space-y-5" aria-label="Loading workspace section">
    <div className="skeleton-shimmer h-32 rounded-3xl border border-white/10" />
    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
      <div className="skeleton-shimmer h-56 rounded-3xl border border-white/10" />
      <div className="skeleton-shimmer h-56 rounded-3xl border border-white/10" />
      <div className="skeleton-shimmer h-56 rounded-3xl border border-white/10" />
    </div>
  </div>
);

const CampusShell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    toastMessage,
    currentUser,
    isSignedOut,
    activeCollege,
    resubmitVerification,
    setIsAuthModalOpen,
    setIsCreateModalOpen,
  } = useCampus();

  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const heading = TAB_HEADINGS[activeTab] || TAB_HEADINGS.feed;

  return (
    <div className="relative min-h-screen bg-[#050711] text-slate-100">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to main content
      </a>

      {/* Architectural Grid + Tuned Ambient Lighting */}
      <div
        aria-hidden="true"
        className="bg-spatial-grid pointer-events-none fixed inset-0 opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            'radial-gradient(640px circle at 12% 8%, rgba(56,189,248,0.09), transparent 65%), radial-gradient(720px circle at 90% 18%, rgba(139,92,246,0.11), transparent 65%), radial-gradient(620px circle at 50% 96%, rgba(236,72,153,0.08), transparent 65%)',
        }}
      />

      <div className="relative z-10 flex min-h-screen flex-col lg:flex-row">
        <SidebarNav onOpenCommand={() => setCmdOpen(true)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileNav onOpenCommand={() => setCmdOpen(true)} />

          {/* Desktop Sleek Context Header */}
          <header className="sticky top-0 z-30 hidden items-center justify-between border-b border-white/10 bg-[#050711]/82 px-8 py-3 backdrop-blur-xl lg:flex">
            <div className="flex items-center gap-3">
              <span className="font-display text-sm font-bold text-white">{heading.title}</span>
              <span className="text-slate-600">/</span>
              <span className="text-xs text-slate-400">{heading.subtitle}</span>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-cyan-300">
                {activeCollege.shortName}
              </span>
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 transition hover:border-cyan-400/35 hover:text-white"
              >
                <Search className="h-3.5 w-3.5 text-cyan-400" />
                <span>Search</span>
                <kbd className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  ⌘K
                </kbd>
              </button>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="ig-btn-gradient flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                <PlusSquare className="h-3.5 w-3.5" />
                New Drop
              </button>
            </div>
          </header>

          <main id="main-content" className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-8">
            {/* Preview Mode Callout (when exploring before signing in) */}
            {isSignedOut && (
              <div className="mx-auto mb-5 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 px-5 py-3 text-xs">
                <div className="flex items-center gap-2 text-cyan-200">
                  <Sparkles className="h-4 w-4 shrink-0 text-cyan-300" />
                  <span>
                    <strong>Interactive Preview Mode:</strong> Exploring CampusVerse demo feed & 50 km radar. Sign in or verify your College ID to post & sync across devices.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="ig-btn-gradient rounded-xl px-4 py-1.5 font-semibold text-white"
                >
                  Sign In / Verify ID
                </button>
              </div>
            )}

            {/* Student Verification Status Banner (if not approved) */}
            {currentUser.verificationStatus !== 'approved' && (
              <div className="mx-auto mb-5 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-5 py-3 text-xs">
                <div className="flex items-center gap-2.5 text-amber-200">
                  {currentUser.verificationStatus === 'rejected' ? (
                    <AlertTriangle className="h-4 w-4 text-rose-400" />
                  ) : (
                    <Clock className="h-4 w-4 text-amber-300" />
                  )}
                  <span>
                    <strong>Verification Status:</strong>{' '}
                    <span className="uppercase">{currentUser.verificationStatus.replace('_', ' ')}</span> —{' '}
                    {currentUser.verificationStatus === 'rejected'
                      ? 'Resubmission required. Upload clearer ID card photos.'
                      : 'Your College Administrator is reviewing your private ID & selfie.'}
                  </span>
                </div>
                <div className="flex gap-2">
                  {currentUser.verificationStatus === 'rejected' && (
                    <button
                      type="button"
                      onClick={() =>
                        resubmitVerification({
                          selfieDataUrl: currentUser.avatarUrl,
                          idFrontDataUrl:
                            'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=500&q=80',
                          idBackDataUrl:
                            'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=500&q=80',
                        })
                      }
                      className="ig-btn-gradient rounded-xl px-3 py-1.5 font-semibold text-white"
                    >
                      Resubmit ID Docs
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsAuthModalOpen(true)}
                    className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 font-semibold text-white hover:bg-white/20"
                  >
                    Switch Account
                  </button>
                </div>
              </div>
            )}

            <Suspense fallback={<ViewLoadingSkeleton />}>
              <Routes>
                <Route path="/" element={<Navigate to="/feed" replace />} />
                <Route path="/feed" element={<FeedView />} />
                <Route path="/connect" element={<ExplorePeopleView />} />
                <Route path="/world-map" element={<WorldSnapMapView />} />
                <Route path="/reels" element={<ReelsView />} />
                <Route path="/hubs" element={<LearningHubsView />} />
                <Route path="/messages" element={<MessagesView />} />
                <Route path="/hackathons" element={<HackathonsView />} />
                <Route path="/study" element={<StudyProductivityView />} />
                <Route path="/campus-hub" element={<CampusHubView />} />
                <Route path="/gemini" element={<GeminiAssistantView />} />
                <Route path="/profile" element={<ProfileView />} />
                <Route path="*" element={<Navigate to="/feed" replace />} />
              </Routes>
            </Suspense>
          </main>
        </div>
      </div>

      {/* Floating Gemini AI Trigger (Desktop Bottom-Right, hidden on full-height map/chat/AI views) */}
      {!['gemini_ai', 'world_map', 'messages'].includes(activeTab) && (
        <motion.button
          type="button"
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setActiveTab('gemini_ai')}
          aria-label="Open Gemini AI Assistant"
          className="ig-btn-gradient fixed bottom-20 right-5 z-40 hidden items-center gap-2 rounded-full px-4 py-3 text-xs font-bold text-white shadow-2xl lg:bottom-6 lg:right-6 lg:flex"
        >
          <Sparkles className="h-4 w-4" />
          <span>Ask Gemini AI</span>
        </motion.button>
      )}

      {/* Accessible Live Toast Banner */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-cyan-400/25 bg-slate-950/95 px-5 py-2.5 text-xs font-semibold text-white shadow-2xl backdrop-blur-xl lg:bottom-6"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      <CommandPaletteModal isOpen={cmdOpen} onClose={() => setCmdOpen(false)} />
      <StoryViewerModal />
      <CreatePostModal />
      <AuthModal />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <CampusProvider>
          <CampusShell />
        </CampusProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
