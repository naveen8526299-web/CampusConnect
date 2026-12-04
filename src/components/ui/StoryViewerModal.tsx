import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Heart, Send, X } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { useDialogFocusTrap } from '../../lib/useDialogFocusTrap';
import { SmartImage } from './SmartImage';

export const StoryViewerModal: React.FC = () => {
  const {
    stories,
    viewingStoryId,
    setViewingStoryId,
    users,
    colleges,
    markStorySeen,
    openDirectChatWithUser,
    sendMessage,
    threads,
    showToast,
  } = useCampus();

  const [replyText, setReplyText] = useState('');
  const replyDraftRef = useRef('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  const currentIndex = stories.findIndex((s) => s.id === viewingStoryId);
  const activeStory = currentIndex >= 0 ? stories[currentIndex] : null;

  useDialogFocusTrap(Boolean(activeStory), dialogRef, () => setViewingStoryId(null));
  const author = activeStory ? users.find((u) => u.id === activeStory.authorId) : null;
  const college = activeStory ? colleges.find((c) => c.id === activeStory.collegeId) : null;

  useEffect(() => {
    replyDraftRef.current = replyText;
  }, [replyText]);

  useEffect(() => {
    if (!activeStory) return;
    markStorySeen(activeStory.id);
    setProgress(0);
    const interval = setInterval(() => {
      if (replyDraftRef.current.trim()) return;
      setProgress((prev) => {
        if (prev >= 100) {
          if (currentIndex < stories.length - 1) {
            setViewingStoryId(stories[currentIndex + 1].id);
          } else {
            setViewingStoryId(null);
          }
          return 0;
        }
        return prev + 2;
      });
    }, 120);
    return () => clearInterval(interval);
  }, [activeStory?.id]);

  useEffect(() => {
    if (!activeStory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.key === 'Escape') {
        setViewingStoryId(null);
      } else if (target?.tagName === 'INPUT') {
        return;
      } else if (e.key === 'ArrowRight' && currentIndex < stories.length - 1) {
        setViewingStoryId(stories[currentIndex + 1].id);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        setViewingStoryId(stories[currentIndex - 1].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeStory?.id, currentIndex, stories, setViewingStoryId]);

  if (!activeStory || !author) return null;

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const msgText = `Replied to story "${activeStory.title}": ${replyText.trim()}`;
    const existing = threads.find(
      (t) => t.type === 'direct' && t.participantIds.includes(author.id)
    );
    if (existing) {
      sendMessage(existing.id, msgText);
    } else {
      openDirectChatWithUser(author.id, msgText);
    }
    setReplyText('');
    setViewingStoryId(null);
    showToast(`Reply sent to ${author.fullName}!`);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setViewingStoryId(null)}
        role="dialog"
        aria-modal="true"
        aria-label={`Story by ${author.fullName}`}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xl"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          data-preserve-dark="true"
          onClick={(e) => e.stopPropagation()}
          className="relative flex w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-950 shadow-2xl"
        >
          {/* Progress bars */}
          <div className="absolute inset-x-3 top-3 z-20 flex gap-1.5">
            {stories.map((st, idx) => (
              <div key={st.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                <div
                  className="h-full rounded-full bg-white transition-all duration-100"
                  style={{
                    width: idx < currentIndex ? '100%' : idx === currentIndex ? `${progress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          {/* Header */}
          <div className="absolute inset-x-0 top-6 z-20 flex items-center justify-between px-4 py-2">
            <div className="flex items-center gap-2.5">
              <SmartImage
                src={author.avatarUrl}
                alt={author.fullName}
                className="h-9 w-9 rounded-full object-cover ring-2 ring-fuchsia-500"
              />
              <div>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                  <span>{author.fullName}</span>
                  <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px]">
                    {college?.code}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">{activeStory.timestamp} • {activeStory.title}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setViewingStoryId(null)}
              aria-label="Close story viewer"
              className="rounded-full bg-black/45 p-1.5 text-white hover:bg-black/75"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Story media */}
          <div className="relative h-[540px] w-full bg-slate-900">
            <SmartImage
              src={activeStory.mediaUrl}
              alt={activeStory.title}
              className="h-full w-full object-cover"
              fallbackText={activeStory.title}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/55" />

            {/* Left/Right Navigation */}
            {currentIndex > 0 && (
              <button
                type="button"
                aria-label="Previous story"
                onClick={() => setViewingStoryId(stories[currentIndex - 1].id)}
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white hover:bg-black/75"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            {currentIndex < stories.length - 1 && (
              <button
                type="button"
                aria-label="Next story"
                onClick={() => setViewingStoryId(stories[currentIndex + 1].id)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white hover:bg-black/75"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}

            <div className="absolute inset-x-4 bottom-20 z-20">
              <span className="mb-1 inline-block rounded-full bg-fuchsia-500/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                {activeStory.category.replace('_', ' ')}
              </span>
              <h3 className="text-lg font-bold text-white">{activeStory.title}</h3>
              <p className="text-sm text-slate-200">{activeStory.subtitle}</p>
            </div>
          </div>

          {/* Reply Bar */}
          <form
            onSubmit={handleSendReply}
            className="absolute inset-x-3 bottom-3 z-20 flex items-center gap-2"
          >
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Message ${author.fullName.split(' ')[0]}...`}
              className="flex-1 rounded-full border border-white/25 bg-black/60 px-4 py-2 text-sm text-white placeholder:text-slate-400 focus:border-fuchsia-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => showToast(`Sent ❤️ reaction to ${author.fullName}`)}
              className="rounded-full bg-white/15 p-2 text-pink-400 hover:bg-white/25"
            >
              <Heart className="h-5 w-5" />
            </button>
            <button
              type="submit"
              className="ig-btn-gradient rounded-full p-2 text-white"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
