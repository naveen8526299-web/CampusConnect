import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Bell,
  Bookmark,
  Compass,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Play,
  Plus,
  RefreshCw,
  Reply,
  Rocket,
  Send,
  Share2,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { askGeminiAssistant } from '../../lib/api';
import { CampusOrbit3D } from '../ui/CampusOrbit3D';
import { HackathonPosterCard } from '../ui/HackathonPosterCard';
import { AnimatedCounter, MagneticButton } from '../ui/MotionPrimitives';
import { SmartImage } from '../ui/SmartImage';
import { Tilt3DCard } from '../ui/Tilt3DCard';

export const FeedView: React.FC = () => {
  const {
    stories,
    setViewingStoryId,
    posts,
    users,
    colleges,
    currentUser,
    activeCollege,
    connectedUserIds,
    friendIds,
    hackathonCampaign,
    nearbyPresences,
    serverHydrated,
    serverSyncError,
    retryServerSync,
    toggleConnectUser,
    withdrawCampaignConnectRequest,
    toggleLikePost,
    toggleSavePost,
    reportPost,
    deletePost,
    addComment,
    blockedUserIds,
    notifications,
    markAllNotificationsRead,
    openDirectChatWithUser,
    setIsCreateModalOpen,
    setActiveTab,
    showToast,
    announcements,
  } = useCampus();

  const [feedFilter, setFeedFilter] = useState<'all' | 'campus' | 'projects' | 'reels'>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showHeroBanner, setShowHeroBanner] = useState(true);
  const [visibleLimit, setVisibleLimit] = useState<number>(3);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [replyTargets, setReplyTargets] = useState<Record<string, string | undefined>>({});
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [burstPostId, setBurstPostId] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const livePeersCount = nearbyPresences.filter((p) => p.visibilityScope !== 'ghost').length;

  const visiblePosts = useMemo(
    () =>
      posts.filter((post) => {
        if (blockedUserIds.includes(post.authorId)) return false;
        if (post.visibility === 'campus_only' && post.collegeId !== activeCollege.id) return false;
        if (feedFilter === 'campus' && post.collegeId !== activeCollege.id) return false;
        if (feedFilter === 'projects' && post.postType !== 'project' && post.postType !== 'achievement') {
          return false;
        }
        if (feedFilter === 'reels' && post.postType !== 'reel') return false;
        if (
          selectedTag &&
          !post.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [posts, blockedUserIds, activeCollege.id, feedFilter, selectedTag]
  );

  useEffect(() => {
    setVisibleLimit(3);
  }, [feedFilter, selectedTag, activeCollege.id]);

  const displayedPosts = visiblePosts.slice(0, visibleLimit);
  const hasMorePosts = visibleLimit < visiblePosts.length;

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasMorePosts || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleLimit((prev) => prev + 3);
        }
      },
      { rootMargin: '140px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMorePosts]);

  const suggestedPeers = users.filter((u) => u.id !== currentUser.id).slice(0, 4);

  const pinnedNotice =
    announcements.find((a) => a.collegeId === activeCollege.id && a.pinned) ||
    announcements.find((a) => a.collegeId === activeCollege.id) ||
    announcements[0];

  const handleDoubleTap = (postId: string) => {
    toggleLikePost(postId, true);
    setBurstPostId(postId);
    setTimeout(() => setBurstPostId(null), 700);
  };

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-7 xl:grid-cols-12">
      {/* Main Instagram-Style Feed Column */}
      <div className="space-y-6 xl:col-span-8">
        {/* Interactive 3D Campus Constellation Hero Strip */}
        {showHeroBanner && (
          <div className="glass-3d relative overflow-hidden rounded-3xl border border-cyan-400/20 p-5 sm:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-cyan-500/10 blur-3xl"
            />
            <button
              type="button"
              onClick={() => setShowHeroBanner(false)}
              aria-label="Collapse Campus Constellation banner"
              className="absolute right-3.5 top-3.5 z-20 rounded-full bg-white/10 p-1.5 text-slate-400 hover:bg-white/20 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
              <div className="space-y-3 md:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  <Compass className="h-3.5 w-3.5" />
                  {activeCollege.shortName} • {colleges.length} Campuses Synced
                </div>
                <h1 className="font-display text-2xl font-bold leading-tight text-white sm:text-[26px]">
                  Build, Verify &amp; Ship Together Across <span className="ig-gradient-text">Coimbatore Campuses</span>
                </h1>
                <p className="text-xs leading-relaxed text-slate-300 sm:text-[13px]">
                  Explore live student builds, find hackathon teammates, drop 24-hour stories, and check opted-in study spots on the 50 km Rathinam campus radar.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <MagneticButton
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="ig-btn-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Share Update
                  </MagneticButton>
                  <button
                    type="button"
                    onClick={() => setActiveTab('world_map')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Open 50 km Radar ({livePeersCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('hackathons')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                  >
                    <Rocket className="h-3.5 w-3.5 text-fuchsia-300" />
                    Hackathon Squads
                  </button>
                </div>
              </div>

              <div className="h-44 sm:h-48 md:col-span-5">
                <CampusOrbit3D
                  colleges={colleges}
                  livePeersCount={livePeersCount}
                  className="h-full w-full rounded-2xl border border-white/10 bg-[#050814]/80"
                />
              </div>
            </div>
          </div>
        )}

        {/* Stories Rail */}
        <div className="glass-3d-subtle rounded-3xl p-4">
          <div className="no-scrollbar flex items-center gap-4 overflow-x-auto pb-1">
            {/* Add Your Story */}
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              aria-label="Your Story — create or add 24h campus story"
              className="group flex shrink-0 flex-col items-center gap-1.5"
            >
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-fuchsia-400/60 bg-slate-900/80 transition group-hover:scale-105 group-hover:border-fuchsia-400">
                <SmartImage
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  width={56}
                  height={56}
                  eager
                  className="h-14 w-14 rounded-full object-cover opacity-75"
                />
                <span className="ig-btn-gradient absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full ring-2 ring-[#070a14]">
                  <Plus className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                </span>
              </div>
              <span className="max-w-[68px] truncate text-[11px] font-medium text-slate-300">
                Your Story
              </span>
            </button>

            {stories
              .filter((st) => st.authorId !== currentUser.id)
              .map((story) => {
              const author = users.find((u) => u.id === story.authorId);
              const col = colleges.find((c) => c.id === story.collegeId);
              if (!author) return null;
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setViewingStoryId(story.id)}
                  className="group flex shrink-0 flex-col items-center gap-1.5"
                >
                  <div
                    className={`rounded-full p-[2.5px] transition-transform duration-200 group-hover:scale-105 ${
                      story.seen ? 'ig-story-ring-seen' : 'ig-story-ring shadow-lg shadow-fuchsia-500/20'
                    }`}
                  >
                    <div className="rounded-full bg-[#070a14] p-[2px]">
                      <SmartImage
                        src={author.avatarUrl}
                        alt={author.fullName}
                        width={56}
                        height={56}
                        eager
                        className="h-14 w-14 rounded-full object-cover"
                      />
                    </div>
                  </div>
                  <span className="max-w-[74px] truncate text-[11px] font-medium text-slate-200">
                    {author.fullName.split(' ')[0]}
                    <span className="ml-1 text-[9px] text-cyan-400">{col?.code}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured 3D Toy Hackathon Poster Card */}
        <HackathonPosterCard />

        {/* Feed Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All Campuses' },
              { id: 'campus', label: `${activeCollege.shortName} Only` },
              { id: 'projects', label: 'Projects & Wins' },
              { id: 'reels', label: 'Campus Reels' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFeedFilter(tab.id as typeof feedFilter)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  feedFilter === tab.id
                    ? 'ig-btn-gradient text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
            {selectedTag && (
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-500/20 px-3 py-1.5 font-mono text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/30"
              >
                #{selectedTag}
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="relative flex items-center gap-3">
            <button
              onClick={() => {
                setNotifOpen((v) => !v);
                if (!notifOpen) markAllNotificationsRead();
              }}
              className="relative flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <Bell className="h-3.5 w-3.5 text-amber-300" />
              <span>Activity</span>
              {unreadNotifs > 0 && (
                <span className="rounded-full bg-pink-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unreadNotifs}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('explore')}
              className="flex items-center gap-1.5 text-xs font-semibold text-fuchsia-400 hover:text-fuchsia-300"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Discover Peers
            </button>

            {notifOpen && (
              <div className="glass-3d absolute left-0 top-10 z-40 w-[min(20rem,calc(100vw-2rem))] space-y-2 rounded-2xl p-3.5 shadow-2xl sm:left-auto sm:right-0">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-bold text-white">Recent Campus Activity</span>
                  <button
                    type="button"
                    aria-label="Close recent campus activity"
                    onClick={() => setNotifOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="max-h-60 space-y-1.5 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        setNotifOpen(false);
                        setActiveTab(n.targetTab);
                      }}
                      className="w-full rounded-xl bg-white/[0.04] p-2.5 text-left text-xs hover:bg-white/10"
                    >
                      <p className="font-bold text-white">{n.title}</p>
                      <p className="text-[11px] text-slate-300">{n.body}</p>
                      <span className="text-[10px] text-slate-500">{n.createdAt}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sync Error Retry State */}
        {serverSyncError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-300" />
              Unable to reach CampusVerse cloud sync. Showing cached campus feed.
            </span>
            <button
              type="button"
              onClick={() => void retryServerSync()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/20 px-3 py-1 font-semibold text-amber-100 hover:bg-amber-500/30"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Sync
            </button>
          </div>
        )}

        {/* Feed Posts with Skeleton Loading, Animated Entrance & Infinite Scroll */}
        <div className="space-y-6">
          {!serverHydrated && posts.length === 0 ? (
            <div className="space-y-5" aria-label="Loading campus feed posts">
              {[0, 1].map((idx) => (
                <div key={idx} className="glass-3d space-y-4 rounded-3xl p-5">
                  <div className="flex items-center gap-3">
                    <div className="skeleton-shimmer h-10 w-10 rounded-full" />
                    <div className="space-y-1.5">
                      <div className="skeleton-shimmer h-3.5 w-36 rounded-lg" />
                      <div className="skeleton-shimmer h-2.5 w-24 rounded-lg" />
                    </div>
                  </div>
                  <div className="skeleton-shimmer h-56 w-full rounded-2xl" />
                  <div className="skeleton-shimmer h-3 w-4/5 rounded-lg" />
                </div>
              ))}
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className="glass-3d space-y-3 rounded-3xl p-10 text-center">
              <Sparkles className="mx-auto h-9 w-9 text-cyan-400" />
              <h2 className="font-display text-lg font-bold text-white">No posts match this filter yet</h2>
              <p className="mx-auto max-w-md text-xs text-slate-400">
                Reset the feed filter or be the first student from {activeCollege.shortName} to drop a build update or campus story.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setFeedFilter('all');
                    setSelectedTag(null);
                  }}
                  className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15"
                >
                  Show All Campuses
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="ig-btn-gradient rounded-xl px-4 py-2 text-xs font-semibold text-white"
                >
                  Create First Drop
                </button>
              </div>
            </div>
          ) : (
            visiblePosts.length > 0 &&
            displayedPosts.map((post) => {
            const author = users.find((u) => u.id === post.authorId);
            const college = colleges.find((c) => c.id === post.collegeId);
            if (!author) return null;
            const isConnected = connectedUserIds.includes(author.id);
            const isOwn = author.id === currentUser.id;
            const showComments = Boolean(expandedComments[post.id]);

            return (
              <article key={post.id} className="cv-page-enter">
              <Tilt3DCard intensity={3.5} className="glass-3d p-0">
                {/* Post Header */}
                <div className="flex items-center justify-between px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="ig-story-ring rounded-full p-[2px]">
                      <SmartImage
                        src={author.avatarUrl}
                        alt={author.fullName}
                        className="h-10 w-10 rounded-full object-cover ring-2 ring-[#090d1a]"
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-white">{author.fullName}</span>
                        {author.verified && <BadgeCheck className="h-4 w-4 text-cyan-400" />}
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-fuchsia-300">
                          {college?.shortName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span>@{author.handle}</span>
                        {post.locationLabel && (
                          <span className="flex items-center gap-0.5 text-slate-400">
                            • <MapPin className="h-3 w-3 text-cyan-400" /> {post.locationLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isOwn && (
                      <button
                        onClick={() => toggleConnectUser(author.id)}
                        className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          isConnected
                            ? 'border border-white/15 bg-white/10 text-slate-200 hover:bg-white/15'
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
                    )}
                    <button
                      type="button"
                      onClick={() => reportPost(post.id)}
                      aria-label={post.reported ? 'Reported for moderation' : 'Report content for moderation'}
                      title="Report content for moderation"
                      className={`min-h-[36px] min-w-[36px] rounded-full p-2 transition ${
                        post.reported
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'text-slate-400 hover:bg-white/10 hover:text-slate-200'
                      }`}
                    >
                      <Flag className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Visual Media Stage with Double-Tap Heart */}
                <div
                  data-preserve-dark="true"
                  onDoubleClick={() => handleDoubleTap(post.id)}
                  className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-slate-900"
                >
                  <SmartImage
                    src={post.mediaUrl}
                    alt={post.projectTitle || post.caption}
                    className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]"
                    fallbackText={post.projectTitle || post.postType.toUpperCase()}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090d1a]/80 via-transparent to-transparent" />

                  {/* Post Type Floating 3D Badge */}
                  <div className="absolute left-4 top-4 flex items-center gap-2">
                    <span className="rounded-full border border-white/20 bg-black/55 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                      {post.postType === 'reel' ? 'Campus Reel' : post.postType}
                    </span>
                    {post.videoDuration && (
                      <span className="flex items-center gap-1 rounded-full bg-fuchsia-600/80 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                        <Play className="h-3 w-3 fill-white" />
                        {post.videoDuration}
                      </span>
                    )}
                  </div>

                  {post.projectTitle && (
                    <div className="absolute bottom-4 left-4 right-4">
                      <h2 className="font-display text-lg font-bold text-white drop-shadow">
                        {post.projectTitle}
                      </h2>
                    </div>
                  )}

                  {burstPostId === post.id && (
                    <div className="pointer-events-none absolute inset-0 flex scale-110 items-center justify-center transition-transform duration-200">
                      <Heart className="h-24 w-24 fill-pink-500 text-pink-500 drop-shadow-[0_0_25px_rgba(236,72,153,0.9)]" />
                    </div>
                  )}
                </div>

                {/* Actions & Caption */}
                <div className="space-y-3 px-5 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => toggleLikePost(post.id)}
                        aria-label={`${post.likes} ${post.likes === 1 ? 'like' : 'likes'} — ${post.likedByMe ? 'unlike' : 'like'} post`}
                        className="flex items-center gap-1.5 text-sm font-semibold text-slate-200 transition hover:scale-105"
                      >
                        <Heart
                          aria-hidden="true"
                          className={`h-5 w-5 transition ${
                            post.likedByMe ? 'fill-pink-500 text-pink-500' : 'text-slate-300 hover:text-pink-400'
                          }`}
                        />
                        <span>{post.likes}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                        }
                        aria-label={`${post.comments.length} ${post.comments.length === 1 ? 'comment' : 'comments'} — toggle comments`}
                        aria-expanded={showComments}
                        className="flex items-center gap-1.5 text-sm font-semibold text-slate-200 hover:text-cyan-300"
                      >
                        <MessageCircle className="h-5 w-5" aria-hidden="true" />
                        <span>{post.comments.length}</span>
                      </button>

                      {!isOwn && (
                        <button
                          type="button"
                          onClick={() => openDirectChatWithUser(author.id)}
                          aria-label={`Direct message ${author.fullName}`}
                          className="flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-fuchsia-300"
                          title="Direct Message"
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                          <span className="hidden text-xs sm:inline">Message</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          const shareUrl = `${window.location.origin}/feed#${post.id}`;
                          void navigator.clipboard?.writeText(shareUrl);
                          showToast('Post link copied to share!');
                        }}
                        aria-label="Share post link"
                        className="rounded-lg p-1.5 text-slate-300 hover:text-cyan-300"
                        title="Share Post"
                      >
                        <Share2 className="h-4 w-4" aria-hidden="true" />
                      </button>

                      {isOwn && (
                        <button
                          type="button"
                          onClick={() => deletePost(post.id)}
                          aria-label="Delete your post"
                          className="rounded-lg p-1.5 text-slate-400 hover:text-rose-400"
                          title="Delete your post"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSavePost(post.id)}
                      aria-label={post.savedByMe ? 'Remove bookmark' : 'Bookmark post'}
                      aria-pressed={post.savedByMe}
                      className="rounded-lg p-1.5 text-slate-300 transition hover:scale-110 hover:text-amber-300"
                    >
                      <Bookmark
                        aria-hidden="true"
                        className={`h-5 w-5 ${post.savedByMe ? 'fill-amber-400 text-amber-400' : ''}`}
                      />
                    </button>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-200">
                    <span className="mr-1.5 font-bold text-white">@{author.handle}</span>
                    {post.caption}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {post.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag((cur) => (cur === tag ? null : tag))}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                          selectedTag === tag
                            ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                            : 'bg-white/[0.06] text-cyan-300 hover:bg-cyan-500/15'
                        }`}
                      >
                        #{tag}
                      </button>
                    ))}
                    <span className="ml-auto text-[11px] text-slate-500">{post.createdAt}</span>
                  </div>

                  {/* Comments & Best Reply Drawer */}
                  {(showComments || post.comments.length > 0) && (
                    <div className="space-y-2 border-t border-white/10 pt-3">
                      {(showComments ? post.comments : post.comments.slice(-2)).map((comment) => {
                        const commenter = users.find((u) => u.id === comment.authorId);
                        return (
                          <div key={comment.id} className="group flex items-start gap-2 text-xs">
                            <span className="font-semibold text-white">
                              @{commenter?.handle || 'peer'}
                            </span>
                            <span className="flex-1 text-slate-300">
                              {comment.replyToHandle && (
                                <span className="mr-1 font-semibold text-cyan-300">
                                  @{comment.replyToHandle}
                                </span>
                              )}
                              {comment.text}
                            </span>
                            <button
                              onClick={() => {
                                setExpandedComments((prev) => ({ ...prev, [post.id]: true }));
                                setReplyTargets((prev) => ({
                                  ...prev,
                                  [post.id]: commenter?.handle || 'peer',
                                }));
                              }}
                              className="flex items-center gap-0.5 text-[10px] font-semibold text-fuchsia-300 opacity-80 hover:opacity-100"
                            >
                              <Reply className="h-3 w-3" /> Reply
                            </button>
                            <span className="text-[10px] text-slate-500">{comment.createdAt}</span>
                          </div>
                        );
                      })}

                      {/* Quick Emoji & AI Reply Bar */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {replyTargets[post.id] && (
                          <span className="flex items-center gap-1 rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200">
                            Replying to @{replyTargets[post.id]}
                            <button
                              type="button"
                              aria-label="Cancel reply target"
                              onClick={() =>
                                setReplyTargets((prev) => ({ ...prev, [post.id]: undefined }))
                              }
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        )}
                        {['🔥', '👏', '🚀', '❤️'].map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() =>
                              setCommentInputs((prev) => ({
                                ...prev,
                                [post.id]: `${prev[post.id] || ''}${em} `,
                              }))
                            }
                            className="rounded-full bg-white/5 px-2 py-0.5 text-xs hover:bg-white/15"
                          >
                            {em}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await askGeminiAssistant({
                              mode: 'general',
                              prompt: `Write a friendly 1-sentence student comment on "${post.projectTitle || post.caption.slice(0, 80)}"`,
                              context: { userName: currentUser.fullName },
                            });
                            const clean = res.reply.replace(/[#*`>-]/g, '').trim().split('\n')[0].slice(0, 140);
                            setCommentInputs((prev) => ({ ...prev, [post.id]: clean }));
                          }}
                          className="ml-auto flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/25"
                        >
                          <Sparkles className="h-3 w-3" /> AI Reply
                        </button>
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          addComment(post.id, commentInputs[post.id] || '', replyTargets[post.id]);
                          setCommentInputs((prev) => ({ ...prev, [post.id]: '' }));
                          setReplyTargets((prev) => ({ ...prev, [post.id]: undefined }));
                        }}
                        className="flex items-center gap-2 pt-0.5"
                      >
                        <input
                          type="text"
                          value={commentInputs[post.id] || ''}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder={
                            replyTargets[post.id]
                              ? `Reply to @${replyTargets[post.id]}...`
                              : 'Add a comment or ask to collaborate...'
                          }
                          className="flex-1 rounded-full border border-white/10 bg-slate-900/70 px-3.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-fuchsia-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-fuchsia-300 hover:bg-fuchsia-500/20"
                        >
                          Post
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </Tilt3DCard>
              </article>
            );
          })
          )}

          {hasMorePosts && (
            <div ref={loadMoreRef} className="flex flex-col items-center gap-2 py-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 4)}
                className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
              >
                Load More Drops ({visiblePosts.length - displayedPosts.length} remaining)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right Sidebar: Connect & Campus Pulse */}
      <div className="space-y-5 xl:col-span-4">
        {/* 3D Identity & Gamified XP Card */}
        <Tilt3DCard intensity={6} className="glass-3d p-5">
          <div className="flex items-center gap-3.5">
            <div className="ig-story-ring rounded-full p-[2.5px]">
              <SmartImage
                src={currentUser.avatarUrl}
                alt={currentUser.fullName}
                className="h-14 w-14 rounded-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate font-display text-base font-bold text-white">
                  {currentUser.fullName}
                </h2>
                <BadgeCheck className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="text-xs text-slate-400">
                {activeCollege.shortName} • {currentUser.department}
              </p>
              <div className="mt-1.5 flex items-center gap-2 text-[11px] font-semibold">
                <span className="rounded-full bg-fuchsia-500/20 px-2 py-0.5 text-fuchsia-300">
                  Lvl {currentUser.level}
                </span>
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-amber-300">
                  {currentUser.xp} XP • {currentUser.coins} Coins
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 rounded-2xl bg-white/[0.04] p-2.5 text-center">
            <div>
              <p className="text-sm font-bold text-white">
                <AnimatedCounter value={currentUser.followersCount} />
              </p>
              <p className="text-[10px] text-slate-400">Followers</p>
            </div>
            <button onClick={() => setActiveTab('profile')} className="rounded-lg hover:bg-white/5">
              <p className="text-sm font-bold text-cyan-300">
                <AnimatedCounter value={connectedUserIds.length} />
              </p>
              <p className="text-[10px] text-slate-400">Connections</p>
            </button>
            <button onClick={() => setActiveTab('profile')} className="rounded-lg hover:bg-white/5">
              <p className="text-sm font-bold text-fuchsia-300">
                <AnimatedCounter value={friendIds.length} />
              </p>
              <p className="text-[10px] text-slate-400">Friends</p>
            </button>
            <button onClick={() => setActiveTab('profile')} className="rounded-lg hover:bg-white/5">
              <p className="text-sm font-bold text-emerald-300">
                <AnimatedCounter
                  value={
                    nearbyPresences.filter(
                      (p) => p.userId !== currentUser.id && p.collegeId === currentUser.collegeId
                    ).length
                  }
                />
              </p>
              <p className="text-[10px] text-slate-400">Near You</p>
            </button>
          </div>
        </Tilt3DCard>

        {/* Suggested People Across Campuses */}
        <div className="glass-3d-subtle rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-white">Connect Across Campuses</h2>
            <button
              onClick={() => setActiveTab('explore')}
              className="text-xs font-semibold text-cyan-400 hover:underline"
            >
              See all
            </button>
          </div>
          <div className="space-y-3">
            {suggestedPeers.map((peer) => {
              const col = colleges.find((c) => c.id === peer.collegeId);
              const isConnected = connectedUserIds.includes(peer.id);
              const isPendingConnect = Boolean(
                hackathonCampaign.connectRequests?.some(
                  (r) => r.fromUserId === currentUser.id && r.targetUserId === peer.id && r.status === 'pending'
                )
              );
              return (
                <div key={peer.id} className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <SmartImage
                      src={peer.avatarUrl}
                      alt={peer.fullName}
                      className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-white/20"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">{peer.fullName}</p>
                      <p className="truncate text-[11px] text-slate-400">
                        {col?.code} • {peer.department}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      isPendingConnect
                        ? void withdrawCampaignConnectRequest(peer.id)
                        : toggleConnectUser(peer.id)
                    }
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      isConnected
                        ? 'bg-white/10 text-slate-300'
                        : isPendingConnect
                          ? 'border border-amber-400/35 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                          : 'bg-fuchsia-500/20 text-fuchsia-300 hover:bg-fuchsia-500/35'
                    }`}
                  >
                    {isConnected ? 'Connected' : isPendingConnect ? 'Requested' : 'Follow'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* World Snap Map Pulse Card */}
        <Tilt3DCard
          intensity={5}
          className="glass-3d p-0"
        >
          <button
            type="button"
            onClick={() => setActiveTab('world_map')}
            className="w-full p-5 text-left"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-cyan-400" aria-hidden="true" />
                <h2 className="font-display text-sm font-bold text-white">World Snap Map</h2>
              </div>
              <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                {nearbyPresences.filter((p) => p.visibilityScope !== 'ghost').length} Live
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-300">
              See opted-in classmates near your campus &amp; friends across verified colleges.
            </p>
          </button>
        </Tilt3DCard>

        {/* Pinned Campus Notice */}
        {pinnedNotice && (
          <button
            type="button"
            onClick={() => setActiveTab('campus_hub')}
            className="glass-3d-subtle w-full rounded-3xl border border-amber-500/25 p-5 text-left transition hover:border-amber-400/50"
          >
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                Campus Notice
              </span>
              <span className="text-[10px] text-slate-400">{pinnedNotice.createdAt}</span>
            </div>
            <h2 className="text-sm font-bold text-white">{pinnedNotice.title}</h2>
            <p className="mt-1 line-clamp-2 text-xs text-slate-300">{pinnedNotice.body}</p>
            <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300">
              <Sparkles className="h-3 w-3" aria-hidden="true" /> Summarize with Gemini AI →
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
