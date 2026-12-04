import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  FileCode2,
  FileText,
  Hash,
  Lock,
  Plus,
  Search,
  Send,
  Users,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import type { LearningHub } from '../../types/campus';
import { Tilt3DCard } from '../ui/Tilt3DCard';

const ProgressRing: React.FC<{ pct: number; size?: number }> = ({ pct, size = 40 }) => {
  const stroke = 3.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.max(0, Math.min(100, pct)) / 100) * c;

  return (
    <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(148, 163, 184, 0.2)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#22d3ee"
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 400ms ease' }}
        />
      </svg>
      <span className="absolute font-mono text-[9px] font-bold text-white">{pct}%</span>
    </div>
  );
};

export const LearningHubsView: React.FC = () => {
  const {
    learningHubs,
    currentUser,
    users,
    toggleJoinHub,
    sendHubMessage,
    voteHubPoll,
    toggleHubTask,
    toggleBookmarkHubResource,
    createLearningHub,
    openHubChat,
  } = useCampus();

  const [selectedHubId, setSelectedHubId] = useState<string>(learningHubs[0]?.id || '');
  const [activeChannel, setActiveChannel] = useState<string>('general');
  const [hubQuery, setHubQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [msgDraft, setMsgDraft] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('AI & ML');
  const [newAccess, setNewAccess] = useState<LearningHub['accessType']>('public');
  const [newDesc, setNewDesc] = useState('');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(learningHubs.map((h) => h.category)))],
    [learningHubs]
  );

  const filteredHubs = useMemo(
    () =>
      learningHubs.filter((hub) => {
        if (categoryFilter !== 'All' && hub.category !== categoryFilter) return false;
        if (hubQuery.trim()) {
          const q = hubQuery.toLowerCase();
          return (
            hub.name.toLowerCase().includes(q) ||
            hub.category.toLowerCase().includes(q) ||
            hub.description.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [learningHubs, categoryFilter, hubQuery]
  );

  const activeHub =
    filteredHubs.find((h) => h.id === selectedHubId) || filteredHubs[0] || learningHubs[0];
  const isMember = activeHub?.memberIds.includes(currentUser.id);
  const channelMessages = activeHub?.messages.filter((m) => m.channel === activeChannel) || [];
  const totalVotes = activeHub?.poll.options.reduce((a, o) => a + o.votes, 0) || 0;

  const hubProgressPct = (hub: LearningHub) => {
    if (!hub.tasks.length) return 100;
    const doneCount = hub.tasks.filter((t) => t.status === 'done').length;
    return Math.round((doneCount / hub.tasks.length) * 100);
  };

  const visibleResources = activeHub
    ? savedOnly
      ? activeHub.resources.filter((r) => r.bookmarked)
      : activeHub.resources
    : [];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDesc.trim()) return;
    createLearningHub({
      name: newName.trim(),
      category: newCategory,
      accessType: newAccess,
      description: newDesc.trim(),
    });
    setNewName('');
    setNewDesc('');
    setShowCreate(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="glass-3d space-y-4 rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/20 px-3 py-1 text-[11px] font-bold text-violet-300">
              <BookOpen className="h-3.5 w-3.5" />
              Focused Learning Communities
            </span>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-white">
              Learning Hubs &amp; Study Spaces
            </h1>
            <p className="text-sm text-slate-400">
              Topic channels, progress rings, bookmarked study notes, live polls, and task boards across campuses.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="ig-btn-gradient flex shrink-0 items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            {showCreate ? 'Close' : 'Create Learning Hub'}
          </button>
        </div>

        {/* Search & Category Filters */}
        <div className="flex flex-col gap-3 border-t border-white/10 pt-3 md:flex-row md:items-center md:justify-between">
          <div className="relative md:w-72">
            <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={hubQuery}
              onChange={(e) => setHubQuery(e.target.value)}
              placeholder="Search hubs or subjects..."
              className="w-full rounded-2xl border border-white/10 bg-slate-900/80 py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  categoryFilter === cat
                    ? 'ig-btn-gradient text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="glass-3d space-y-3 rounded-3xl p-6">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Hub Name (e.g. Cybersecurity CTF Hub)"
              className="rounded-2xl border border-white/10 bg-slate-900 px-4 py-2.5 text-sm text-white"
            />
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Category"
              className="rounded-2xl border border-white/10 bg-slate-900 px-4 py-2.5 text-sm text-white"
            />
            <select
              value={newAccess}
              onChange={(e) => setNewAccess(e.target.value as LearningHub['accessType'])}
              className="rounded-2xl border border-white/10 bg-slate-900 px-4 py-2.5 text-sm text-white"
            >
              <option value="public">Public Hub</option>
              <option value="private">Private (College)</option>
              <option value="invite_only">Invite-Only</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-3">
            <input
              required
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="What will students learn and build together?"
              className="min-w-[200px] flex-1 rounded-2xl border border-white/10 bg-slate-900 px-4 py-2.5 text-sm text-white"
            />
            <button type="submit" className="ig-btn-gradient rounded-2xl px-6 py-2.5 text-sm font-semibold text-white">
              Create Hub
            </button>
          </div>
        </form>
      )}

      {/* Hub Cards Row with Progress Rings */}
      {filteredHubs.length === 0 ? (
        <div className="glass-3d rounded-3xl p-8 text-center text-xs text-slate-400">
          No learning hubs matched "{hubQuery || categoryFilter}".{' '}
          <button
            type="button"
            onClick={() => {
              setHubQuery('');
              setCategoryFilter('All');
            }}
            className="font-semibold text-cyan-300 hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredHubs.map((hub) => {
            const selected = hub.id === activeHub?.id;
            const pct = hubProgressPct(hub);
            return (
              <Tilt3DCard
                key={hub.id}
                intensity={5}
                onClick={() => {
                  setSelectedHubId(hub.id);
                  setActiveChannel(hub.channels[0] || 'general');
                }}
                className={`glass-3d cursor-pointer p-4 transition ${
                  selected ? 'ring-2 ring-cyan-400/70' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1.5">
                    <div className={`h-1.5 w-14 rounded-full bg-gradient-to-r ${hub.accentGradient}`} />
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                        {hub.category}
                      </span>
                      {hub.accessType !== 'public' && <Lock className="h-3.5 w-3.5 text-amber-300" />}
                    </div>
                  </div>
                  <ProgressRing pct={pct} size={38} />
                </div>
                <h3 className="mt-2 font-display text-sm font-bold text-white">{hub.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-400">{hub.description}</p>
                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-300">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-fuchsia-400" />
                    {hub.memberIds.length} members
                  </span>
                  <span className="font-semibold text-cyan-300">
                    {hub.memberIds.includes(currentUser.id) ? 'Joined' : 'Explore →'}
                  </span>
                </div>
              </Tilt3DCard>
            );
          })}
        </div>
      )}

      {/* Active Hub Workspace */}
      {activeHub && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Discussion Channels & Feed */}
          <div className="glass-3d flex flex-col rounded-3xl p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <ProgressRing pct={hubProgressPct(activeHub)} size={46} />
                <div>
                  <h3 className="font-display text-lg font-bold text-white">{activeHub.name}</h3>
                  <p className="text-xs text-slate-400">{activeHub.description}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openHubChat(activeHub.id)}
                  className="rounded-2xl border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  Open Live Chat →
                </button>
                <button
                  type="button"
                  onClick={() => toggleJoinHub(activeHub.id)}
                  className={`rounded-2xl px-4 py-2 text-xs font-semibold transition ${
                    isMember
                      ? 'border border-white/15 bg-white/10 text-slate-200'
                      : 'ig-btn-gradient text-white'
                  }`}
                >
                  {isMember ? 'Joined ✓' : 'Join Hub'}
                </button>
              </div>
            </div>

            <div className="my-3 flex flex-wrap gap-2">
              {activeHub.channels.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setActiveChannel(ch)}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    activeChannel === ch
                      ? 'bg-fuchsia-500/25 text-white ring-1 ring-fuchsia-400/50'
                      : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <Hash className="h-3 w-3" />
                  {ch}
                </button>
              ))}
            </div>

            <div className="min-h-[220px] flex-1 space-y-2.5 overflow-y-auto rounded-2xl bg-black/25 p-4">
              {channelMessages.length === 0 ? (
                <p className="text-xs text-slate-400">No messages in #{activeChannel} yet. Start the discussion!</p>
              ) : (
                channelMessages.map((m) => {
                  const sender = users.find((u) => u.id === m.authorId);
                  return (
                    <div key={m.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-white">{sender?.fullName || 'Peer'}</span>
                        <span className="text-slate-500">{m.timestamp}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-200">{m.body}</p>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendHubMessage(activeHub.id, activeChannel, msgDraft);
                setMsgDraft('');
              }}
              className="mt-3 flex gap-2"
            >
              <input
                value={msgDraft}
                onChange={(e) => setMsgDraft(e.target.value)}
                placeholder={`Post in #${activeChannel}...`}
                className="flex-1 rounded-full border border-white/10 bg-slate-900/80 px-4 py-2 text-xs text-white focus:border-fuchsia-500 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send hub message"
                className="ig-btn-gradient rounded-full px-4 py-2 text-white"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Right Column: Poll + Bookmarked Resources + Task Board */}
          <div className="space-y-5 lg:col-span-5">
            {/* Interactive Poll */}
            <div className="glass-3d rounded-3xl p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Hub Poll
              </p>
              <h4 className="mt-1 text-sm font-bold text-white">{activeHub.poll.question}</h4>
              <div className="mt-3 space-y-2">
                {activeHub.poll.options.map((opt) => {
                  const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                  const voted = activeHub.poll.votedOptionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => voteHubPoll(activeHub.id, opt.id)}
                      className={`relative w-full overflow-hidden rounded-xl border p-2.5 text-left text-xs transition ${
                        voted ? 'border-fuchsia-400 bg-fuchsia-500/15' : 'border-white/10 bg-white/[0.04] hover:bg-white/10'
                      }`}
                    >
                      <div
                        className="absolute inset-y-0 left-0 bg-fuchsia-500/15 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative flex justify-between font-medium text-white">
                        <span>{opt.label}</span>
                        <span className="text-cyan-300">{pct}%</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bookmarked Shared Resources & Task Board */}
            <div className="glass-3d space-y-4 rounded-3xl p-5">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Shared Resources ({activeHub.resources.filter((r) => r.bookmarked).length} saved)
                  </h4>
                  <button
                    type="button"
                    onClick={() => setSavedOnly((v) => !v)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                      savedOnly
                        ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                        : 'bg-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {savedOnly ? 'Bookmarked Only' : 'Show Saved'}
                  </button>
                </div>
                <div className="space-y-1.5">
                  {visibleResources.length === 0 ? (
                    <p className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-center text-xs text-slate-400">
                      {savedOnly ? 'No bookmarked resources yet — tap the bookmark icon to save notes.' : 'No resources added yet.'}
                    </p>
                  ) : (
                    visibleResources.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-xs"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-slate-200">
                          {r.type === 'Code' ? (
                            <FileCode2 className="h-4 w-4 shrink-0 text-cyan-400" />
                          ) : (
                            <FileText className="h-4 w-4 shrink-0 text-fuchsia-400" />
                          )}
                          <span className="truncate">{r.title}</span>
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                            {r.type}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleBookmarkHubResource(activeHub.id, r.id)}
                            aria-label={r.bookmarked ? `Remove bookmark for ${r.title}` : `Bookmark ${r.title}`}
                            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-amber-300"
                          >
                            <Bookmark
                              className={`h-3.5 w-3.5 ${r.bookmarked ? 'fill-amber-400 text-amber-400' : ''}`}
                            />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Project Task Board (Click to Cycle)
                </h4>
                <div className="space-y-1.5">
                  {activeHub.tasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleHubTask(activeHub.id, t.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs hover:bg-white/[0.07]"
                    >
                      <span className="flex items-center gap-2 text-slate-200">
                        <CheckCircle2
                          className={`h-4 w-4 ${
                            t.status === 'done'
                              ? 'text-emerald-400'
                              : t.status === 'doing'
                              ? 'text-amber-400'
                              : 'text-slate-500'
                          }`}
                        />
                        {t.title}
                      </span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase text-cyan-200">
                        {t.status}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
