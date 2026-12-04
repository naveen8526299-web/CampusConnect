import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Film,
  Heart,
  MessageCircle,
  Pause,
  Play,
  PlusSquare,
  Send,
  UserPlus,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { SmartImage } from '../ui/SmartImage';

export const ReelsView: React.FC = () => {
  const {
    posts,
    users,
    colleges,
    connectedUserIds,
    toggleConnectUser,
    toggleLikePost,
    toggleSavePost,
    addComment,
    openDirectChatWithUser,
    setIsCreateModalOpen,
  } = useCampus();

  const reelPosts = posts.filter((p) => p.postType === 'reel' || p.postType === 'project');
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    if (activeIndex >= reelPosts.length && reelPosts.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, reelPosts.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(Math.max(0, reelPosts.length - 1), i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reelPosts.length]);

  const currentReel = reelPosts[activeIndex] || posts[0];
  const author = users.find((u) => u.id === currentReel?.authorId);
  const college = colleges.find((c) => c.id === currentReel?.collegeId);

  if (!currentReel || !author) {
    return (
      <div className="mx-auto max-w-xl glass-3d space-y-3 rounded-3xl p-10 text-center">
        <Film className="mx-auto h-10 w-10 text-cyan-400" aria-hidden="true" />
        <h1 className="font-display text-xl font-bold text-white">No Campus Reels yet</h1>
        <p className="text-xs text-slate-400">
          Share a prototype clip, hackathon build showcase, or lab walkthrough for peers across colleges.
        </p>
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="ig-btn-gradient inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-semibold text-white"
        >
          <PlusSquare className="h-4 w-4" />
          Upload First Reel
        </button>
      </div>
    );
  }

  const isConnected = connectedUserIds.includes(author.id);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="font-display text-lg font-bold text-white">Campus Reels &amp; Demo Showcase</h1>
      <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-center">
      {/* 3D Vertical Reel Stage */}
      <div className="relative flex items-center gap-4">
        <motion.div
          key={currentReel.id}
          data-preserve-dark="true"
          initial={{ opacity: 0, rotateY: -8, scale: 0.96 }}
          animate={{ opacity: 1, rotateY: 0, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="perspective-1200 relative h-[620px] w-[350px] overflow-hidden rounded-[2rem] border border-white/15 bg-slate-950 shadow-[0_30px_80px_-15px_rgba(168,85,247,0.45)] sm:w-[390px]"
        >
          <div
            onClick={() => setPlaying((p) => !p)}
            className="relative h-full w-full cursor-pointer"
          >
            <SmartImage
              src={currentReel.mediaUrl}
              alt={currentReel.projectTitle || 'Campus Reel'}
              className={`h-full w-full object-cover transition duration-700 ${
                playing ? 'scale-105' : 'scale-100 brightness-75'
              }`}
              fallbackText={currentReel.projectTitle || 'CAMPUS REEL'}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/45" />

            {/* Top HUD */}
            <div className="absolute inset-x-4 top-4 flex items-center justify-between">
              <span className="rounded-full border border-white/20 bg-black/45 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                Campus Reels • 3D
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsCreateModalOpen(true);
                }}
                className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/25"
              >
                <PlusSquare className="h-3.5 w-3.5" />
                Upload Reel
              </button>
            </div>

            {/* Play/Pause Center Indicator */}
            {!playing && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="rounded-full bg-black/60 p-5 text-white backdrop-blur-md">
                  <Play className="h-10 w-10 fill-white" />
                </div>
              </div>
            )}

            {/* Animated Reel Progress Bar */}
            <div className="absolute inset-x-4 bottom-2 flex items-center gap-2">
              <button
                type="button"
                aria-label={playing ? 'Pause reel preview' : 'Play reel preview'}
                onClick={(e) => {
                  e.stopPropagation();
                  setPlaying((p) => !p);
                }}
                className="text-white"
              >
                {playing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
              </button>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
                <motion.div
                  key={`${currentReel.id}-${playing}`}
                  initial={{ width: '0%' }}
                  animate={{ width: playing ? '100%' : '45%' }}
                  transition={{ duration: playing ? 12 : 0.3, ease: 'linear' }}
                  className="ig-btn-gradient h-full rounded-full"
                />
              </div>
              <span className="text-[10px] font-semibold text-slate-300">
                {currentReel.videoDuration || '0:30'}
              </span>
            </div>

            {/* Bottom Author & Caption */}
            <div className="absolute bottom-7 left-4 right-16 space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="ig-story-ring rounded-full p-[2px]">
                  <SmartImage
                    src={author.avatarUrl}
                    alt={author.fullName}
                    className="h-9 w-9 rounded-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-white">@{author.handle}</span>
                    {author.verified && <BadgeCheck className="h-3.5 w-3.5 text-cyan-400" />}
                  </div>
                  <p className="text-[10px] text-slate-300">{college?.shortName}</p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleConnectUser(author.id);
                  }}
                  className="ml-1 rounded-full border border-white/30 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md hover:bg-white/25"
                >
                  {isConnected ? 'Following' : 'Follow'}
                </button>
              </div>
              {currentReel.projectTitle && (
                <h3 className="font-display text-sm font-bold text-white">
                  {currentReel.projectTitle}
                </h3>
              )}
              <p className="line-clamp-2 text-xs text-slate-200">{currentReel.caption}</p>
            </div>
          </div>

          {/* Right Vertical Action Rail */}
          <div className="absolute bottom-14 right-3 z-20 flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={() => toggleLikePost(currentReel.id)}
              aria-label="Like reel"
              className="flex flex-col items-center gap-1 text-white"
            >
              <div className="rounded-full bg-black/45 p-2.5 backdrop-blur-md">
                <Heart
                  className={`h-6 w-6 ${
                    currentReel.likedByMe ? 'fill-pink-500 text-pink-500' : 'text-white'
                  }`}
                />
              </div>
              <span className="text-[11px] font-semibold">{currentReel.likes}</span>
            </button>

            <button
              type="button"
              onClick={() => document.getElementById('reel-comment-input')?.focus()}
              aria-label="Jump to reel comments"
              className="flex flex-col items-center gap-1 text-white"
            >
              <div className="rounded-full bg-black/45 p-2.5 backdrop-blur-md">
                <MessageCircle className="h-6 w-6" />
              </div>
              <span className="text-[11px] font-semibold">{currentReel.comments.length}</span>
            </button>

            <button
              type="button"
              onClick={() => openDirectChatWithUser(author.id)}
              aria-label="Message reel creator"
              className="flex flex-col items-center gap-1 text-white"
            >
              <div className="rounded-full bg-black/45 p-2.5 backdrop-blur-md">
                <Send className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-semibold">DM</span>
            </button>

            <button
              type="button"
              onClick={() => toggleSavePost(currentReel.id)}
              aria-label="Save reel"
              className="flex flex-col items-center gap-1 text-white"
            >
              <div className="rounded-full bg-black/45 p-2.5 backdrop-blur-md">
                <Bookmark
                  className={`h-5 w-5 ${
                    currentReel.savedByMe ? 'fill-amber-400 text-amber-400' : 'text-white'
                  }`}
                />
              </div>
            </button>
          </div>
        </motion.div>

        {/* Up / Down Reel Switchers (Desktop vertical + Mobile accessible bar) */}
        <div className="hidden flex-col gap-3 sm:flex">
          <button
            type="button"
            disabled={activeIndex === 0}
            aria-label="Previous reel"
            onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            className="rounded-full border border-white/15 bg-white/10 p-3 text-white transition hover:bg-white/20 disabled:opacity-30"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <span className="text-center font-mono text-[10px] text-slate-400">
            {activeIndex + 1}/{Math.max(1, reelPosts.length)}
          </span>
          <button
            type="button"
            disabled={activeIndex >= reelPosts.length - 1}
            aria-label="Next reel"
            onClick={() => setActiveIndex((i) => Math.min(reelPosts.length - 1, i + 1))}
            className="rounded-full border border-white/15 bg-white/10 p-3 text-white transition hover:bg-white/20 disabled:opacity-30"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile Reel Switcher Pill */}
      <div className="flex w-full max-w-[350px] items-center justify-between gap-3 sm:hidden">
        <button
          type="button"
          disabled={activeIndex === 0}
          onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
          className="flex flex-1 items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/10 py-2 text-xs font-semibold text-white disabled:opacity-35"
        >
          <ChevronUp className="h-4 w-4" /> Prev
        </button>
        <span className="font-mono text-xs text-slate-300">
          {activeIndex + 1} / {Math.max(1, reelPosts.length)}
        </span>
        <button
          type="button"
          disabled={activeIndex >= reelPosts.length - 1}
          onClick={() => setActiveIndex((i) => Math.min(reelPosts.length - 1, i + 1))}
          className="flex flex-1 items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/10 py-2 text-xs font-semibold text-white disabled:opacity-35"
        >
          Next <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {/* Comments & Up Next Drawer */}
      <div className="glass-3d w-full max-w-sm rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-white">Reel Discussion</h3>
          <button
            onClick={() => toggleConnectUser(author.id)}
            className="flex items-center gap-1 text-xs font-semibold text-fuchsia-400"
          >
            <UserPlus className="h-3.5 w-3.5" />
            {isConnected ? 'Connected' : 'Connect'}
          </button>
        </div>

        <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
          {currentReel.comments.length === 0 ? (
            <p className="text-xs text-slate-400">Be the first peer to drop feedback on this reel!</p>
          ) : (
            currentReel.comments.map((c) => {
              const commenter = users.find((u) => u.id === c.authorId);
              return (
                <div key={c.id} className="rounded-2xl bg-white/[0.04] p-2.5 text-xs">
                  <span className="font-bold text-white">@{commenter?.handle} </span>
                  <span className="text-slate-300">{c.text}</span>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addComment(currentReel.id, commentText);
            setCommentText('');
          }}
          className="mt-4 flex gap-2"
        >
          <input
            id="reel-comment-input"
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Comment on reel..."
            className="flex-1 rounded-full border border-white/10 bg-slate-900/80 px-3.5 py-2 text-xs text-white focus:border-fuchsia-500 focus:outline-none"
          />
          <button type="submit" className="ig-btn-gradient rounded-full px-4 py-2 text-xs font-semibold text-white">
            Send
          </button>
        </form>

        <div className="mt-5 border-t border-white/10 pt-4">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Up Next ({reelPosts.length})
          </p>
          <div className="space-y-2">
            {reelPosts.map((rp, idx) => (
              <button
                key={rp.id}
                onClick={() => setActiveIndex(idx)}
                className={`flex w-full items-center gap-3 rounded-2xl p-2 text-left transition ${
                  idx === activeIndex ? 'bg-fuchsia-500/20 ring-1 ring-fuchsia-500/50' : 'hover:bg-white/5'
                }`}
              >
                <SmartImage
                  src={rp.mediaUrl}
                  alt={rp.projectTitle || 'Reel'}
                  className="h-10 w-10 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-white">
                    {rp.projectTitle || 'Campus Moment'}
                  </p>
                  <p className="truncate text-[10px] text-slate-400">{rp.locationLabel}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};
