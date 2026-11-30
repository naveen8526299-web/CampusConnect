import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Clock, ShieldCheck, Sparkles } from 'lucide-react';
import { MobileNav } from './components/layout/MobileNav';
import { SidebarNav } from './components/layout/SidebarNav';
import { AuthModal } from './components/ui/AuthModal';
import { CreatePostModal } from './components/ui/CreatePostModal';
import { StoryViewerModal } from './components/ui/StoryViewerModal';
import { FeedView } from './components/views/FeedView';
import { MessagesView } from './components/views/MessagesView';
import { CampusProvider, useCampus } from './context/CampusContext';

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

const CampusShell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    toastMessage,
    currentUser,
    resubmitVerification,
    setIsAuthModalOpen,
  } = useCampus();

  return (
    <div className="relative min-h-screen bg-[#060812] text-slate-100">
      {/* Lightweight GPU-friendly Ambient Depth Backdrop */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            'radial-gradient(620px circle at 10% 10%, rgba(192,38,211,0.12), transparent 65%), radial-gradient(680px circle at 92% 20%, rgba(124,58,237,0.11), transparent 65%), radial-gradient(600px circle at 45% 95%, rgba(6,182,212,0.10), transparent 65%)',
        }}
      />

      <div className="relative z-10 flex min-h-screen flex-col lg:flex-row">
        <SidebarNav />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileNav />
          <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-8">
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
                    onClick={() => setIsAuthModalOpen(true)}
                    className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 font-semibold text-white"
                  >
                    Switch Account
                  </button>
                </div>
              </div>
            )}

            <Suspense
              fallback={
                <div className="mx-auto max-w-6xl rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center text-xs text-slate-400">
                  Loading view...
                </div>
              }
            >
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

      {/* Floating 3D Gemini AI Orb */}
      {activeTab !== 'gemini_ai' && (
        <motion.button
          whileHover={{ scale: 1.07, rotate: 3 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setActiveTab('gemini_ai')}
          className="ig-btn-gradient fixed bottom-20 right-5 z-40 flex items-center gap-2 rounded-full px-4 py-3 text-xs font-bold text-white shadow-2xl lg:bottom-6 lg:right-6"
        >
          <Sparkles className="h-4 w-4" />
          <span className="hidden sm:inline">Ask Gemini AI</span>
        </motion.button>
      )}

      {/* Security Pill Badge (Bottom Left on Desktop? Keep unobtrusive in modals) */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/20 bg-slate-900/95 px-5 py-2.5 text-xs font-semibold text-white shadow-2xl backdrop-blur-xl lg:bottom-6"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      <StoryViewerModal />
      <CreatePostModal />
      <AuthModal />
    </div>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <CampusProvider>
        <CampusShell />
      </CampusProvider>
    </BrowserRouter>
  );
}
