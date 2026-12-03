import React, { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  AlertTriangle,
  Clock,
  ExternalLink,
  Info,
  Moon,
  PlusSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MobileNav } from './components/layout/MobileNav';
import { SidebarNav } from './components/layout/SidebarNav';
import { AboutShareModal } from './components/ui/AboutShareModal';
import { AuthModal } from './components/ui/AuthModal';
import { CommandPaletteModal } from './components/ui/CommandPaletteModal';
import { CreatePostModal } from './components/ui/CreatePostModal';
import { StoryViewerModal } from './components/ui/StoryViewerModal';
import { FeedView } from './components/views/FeedView';
import { MessagesView } from './components/views/MessagesView';
import { CampusProvider, useCampus } from './context/CampusContext';
import type { NavTab } from './types/campus';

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
const HackathonCampaignView = lazy(() =>
  import('./components/views/HackathonCampaignView').then((m) => ({ default: m.HackathonCampaignView }))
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
const LoginPage = lazy(() =>
  import('./components/views/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import('./components/views/SignupPage').then((m) => ({ default: m.SignupPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./components/views/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./components/views/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);

const TAB_HEADINGS: Record<NavTab, { title: string; subtitle: string }> = {
  feed: { title: 'Campus Feed', subtitle: 'Stories, project launches & campus announcements' },
  explore: { title: 'Discover Peers', subtitle: 'Find verified students, alumni & mentors by skills' },
  world_map: { title: 'Coimbatore 50 km Radar', subtitle: 'Techzone corridor, libraries, transit & live peers' },
  reels: { title: 'Campus Reels', subtitle: 'Short-form demos & build logs' },
  hubs: { title: 'Learning Hubs', subtitle: 'Focused study channels, notes & polls' },
  messages: { title: 'Chats & Live Stage', subtitle: 'Direct DMs, squad discussions & voice rooms' },
  hackathon: { title: 'Featured Hackathon Arena', subtitle: 'Interactive 3D poster, verified prize draw & team invites' },
  hackathons: { title: 'Hackathons & Squads', subtitle: 'Submissions, roles, deadlines & AI planning' },
  study: { title: 'Study & Quizzes', subtitle: 'Academic reminders, quiet hours & practice quizzes' },
  campus_hub: { title: 'Smart Campus Hub', subtitle: 'Official notices, internships, safety & ID vault' },
  gemini_ai: { title: 'Gemini AI Assistant', subtitle: 'Coursework, code review & hackathon strategy' },
  profile: { title: 'Profile & 3D Pass', subtitle: 'Digital identity pass, bio, skills & Snap Radar' },
  login: { title: 'Sign In', subtitle: 'Secure HttpOnly cookie authentication' },
  signup: { title: 'Create Account', subtitle: 'Join CampusVerse with student credentials' },
  forgot_password: { title: 'Forgot Password', subtitle: 'Request a single-use password reset link' },
  reset_password: { title: 'Reset Password', subtitle: 'Set a strong new password' },
};

const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { authReady, isSignedOut } = useCampus();
  const location = useLocation();
  if (!authReady) return <ViewLoadingSkeleton />;
  if (isSignedOut) {
    const wanted = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(wanted)}`} replace />;
  }
  return children;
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
    theme,
    toggleTheme,
    resubmitVerification,
    setIsAuthModalOpen,
    setIsCreateModalOpen,
  } = useCampus();

  const [cmdOpen, setCmdOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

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
    <div className="cv-shell-bg relative min-h-screen">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to main content
      </a>

      {/* Architectural Grid, Film Grain & Ambient Glows */}
      <div aria-hidden="true" className="bg-spatial-grid pointer-events-none fixed inset-0 opacity-60" />
      <div aria-hidden="true" className="bg-film-grain pointer-events-none fixed inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            'radial-gradient(640px circle at 12% 8%, rgba(56,189,248,0.10), transparent 65%), radial-gradient(720px circle at 90% 18%, rgba(139,92,246,0.12), transparent 65%), radial-gradient(620px circle at 50% 96%, rgba(236,72,153,0.08), transparent 65%)',
        }}
      />

      <div className="relative z-10 flex min-h-screen flex-col lg:flex-row">
        <SidebarNav onOpenCommand={() => setCmdOpen(true)} onOpenAbout={() => setAboutOpen(true)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileNav onOpenCommand={() => setCmdOpen(true)} onOpenAbout={() => setAboutOpen(true)} />

          {/* Desktop Context Header */}
          <header className="cv-chrome sticky top-0 z-30 hidden items-center justify-between border-b px-8 py-3 backdrop-blur-xl lg:flex">
            <div className="flex items-center gap-3">
              <span className="font-display text-sm font-bold text-white">{heading.title}</span>
              <span className="text-slate-500">/</span>
              <span className="text-xs text-slate-400">{heading.subtitle}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-cyan-300">
                {activeCollege.shortName}
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-cyan-400/35 hover:text-white"
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-indigo-500" />}
                <span className="hidden xl:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAboutOpen(true)}
                aria-label="About and share CampusVerse"
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-cyan-400/35 hover:text-white"
              >
                <Info className="h-3.5 w-3.5 text-cyan-400" />
                <span className="hidden xl:inline">Share</span>
              </button>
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

          <main id="main-content" className="flex flex-1 flex-col px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-20">
            <div className="flex-1">
              {/* Preview Mode Callout (hidden on standalone auth pages) */}
              {isSignedOut && !['login', 'signup', 'forgot_password', 'reset_password'].includes(activeTab) && (
                <div className="mx-auto mb-5 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 px-5 py-3 text-xs">
                  <div className="flex items-center gap-2 text-cyan-200">
                    <Sparkles className="h-4 w-4 shrink-0 text-cyan-300" />
                    <span>
                      <strong>Interactive Preview Mode:</strong> Exploring CampusVerse demo feed & 3D hackathon poster. Sign in to unlock chats, hubs, and verified prize draws.
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('signup')}
                      className="rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-1.5 font-semibold text-cyan-100 hover:bg-cyan-500/25"
                    >
                      Sign Up
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAuthModalOpen(true)}
                      className="ig-btn-gradient rounded-xl px-4 py-1.5 font-semibold text-white"
                    >
                      Sign In
                    </button>
                  </div>
                </div>
              )}

              {/* Student Verification Status Banner (if signed in & not approved) */}
              {!isSignedOut && currentUser.verificationStatus !== 'approved' && (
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
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                  >
                    <Routes>
                      <Route path="/" element={<Navigate to="/feed" replace />} />
                      <Route path="/feed" element={<FeedView />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/signup" element={<SignupPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                      <Route path="/reset-password" element={<ResetPasswordPage />} />
                      <Route path="/connect" element={<ProtectedRoute><ExplorePeopleView /></ProtectedRoute>} />
                      <Route path="/world-map" element={<ProtectedRoute><WorldSnapMapView /></ProtectedRoute>} />
                      <Route path="/reels" element={<ProtectedRoute><ReelsView /></ProtectedRoute>} />
                      <Route path="/hubs" element={<ProtectedRoute><LearningHubsView /></ProtectedRoute>} />
                      <Route path="/messages" element={<ProtectedRoute><MessagesView /></ProtectedRoute>} />
                      <Route path="/hackathon" element={<ProtectedRoute><HackathonCampaignView /></ProtectedRoute>} />
                      <Route path="/hackathons" element={<ProtectedRoute><HackathonsView /></ProtectedRoute>} />
                      <Route path="/study" element={<ProtectedRoute><StudyProductivityView /></ProtectedRoute>} />
                      <Route path="/campus-hub" element={<ProtectedRoute><CampusHubView /></ProtectedRoute>} />
                      <Route path="/gemini" element={<ProtectedRoute><GeminiAssistantView /></ProtectedRoute>} />
                      <Route path="/profile" element={<ProtectedRoute><ProfileView /></ProtectedRoute>} />
                      <Route path="*" element={<Navigate to="/feed" replace />} />
                    </Routes>
                  </motion.div>
                </AnimatePresence>
              </Suspense>
            </div>

            {/* Global Footer with Live Site Link & About/Share Trigger */}
            <footer className="mx-auto mt-10 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-slate-400 lg:pr-44">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-bold text-white">CampusVerse</span>
                <span>•</span>
                <a
                  href="https://campusverse-five.vercel.app"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-cyan-300 hover:underline"
                >
                  https://campusverse-five.vercel.app
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('world_map')}
                  className="hover:text-white"
                >
                  50 km Radar
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('hackathon')}
                  className="hover:text-white"
                >
                  Hackathon 3D
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('hackathons')}
                  className="hover:text-white"
                >
                  Squads
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('hubs')}
                  className="hover:text-white"
                >
                  Learning Hubs
                </button>
                <button
                  type="button"
                  onClick={() => setAboutOpen(true)}
                  className="font-semibold text-cyan-300 hover:underline"
                >
                  About & Share
                </button>
              </div>
            </footer>
          </main>
        </div>
      </div>

      {/* Floating Gemini AI Trigger */}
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
      <AboutShareModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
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
