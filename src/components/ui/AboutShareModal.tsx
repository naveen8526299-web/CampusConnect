import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, ExternalLink, Globe, Share2, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';

const LIVE_URL = 'https://campusverse-five.vercel.app';

interface AboutShareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutShareModal: React.FC<AboutShareModalProps> = ({ isOpen, onClose }) => {
  const { colleges, showToast } = useCampus();
  const [copied, setCopied] = React.useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const copyWebsiteLink = async () => {
    try {
      await navigator.clipboard?.writeText(LIVE_URL);
      setCopied(true);
      showToast('Copied https://campusverse-five.vercel.app');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(LIVE_URL);
    }
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'CampusVerse — Smart Campus Ecosystem',
          text: 'Join verified students, hackathon squads, learning hubs & Coimbatore 50 km campus radar on CampusVerse.',
          url: LIVE_URL,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    void copyWebsiteLink();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="About and Share CampusVerse"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-3d w-full max-w-lg space-y-4 rounded-3xl p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="ig-btn-gradient flex h-10 w-10 items-center justify-center rounded-2xl">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-white">About & Share CampusVerse</h2>
                  <p className="text-xs text-slate-400">
                    {colleges.length} partner campuses • Verified Student Networking
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close about dialog"
                className="rounded-full bg-white/10 p-2 text-slate-300 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-slate-300">
              CampusVerse unifies verified campus social feeds, 24h stories, cross-college peer discovery, instant DMs & squad chats, hackathon deadline trackers, learning hubs with resource bookmarks, Gemini AI assistance, and the 50 km Rathinam/Coimbatore interactive radar.
            </p>

            <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-cyan-200">
                <span className="flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" /> Live CampusVerse Website
                </span>
                <span className="flex items-center gap-1 text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" /> Production
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={LIVE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1 truncate rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 font-mono text-xs text-cyan-300 hover:underline"
                >
                  {LIVE_URL}
                </a>
                <button
                  type="button"
                  onClick={copyWebsiteLink}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <a
                href={LIVE_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Live Site
              </a>
              <button
                type="button"
                onClick={nativeShare}
                className="ig-btn-gradient inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold text-white"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share CampusVerse
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
