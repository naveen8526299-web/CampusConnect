import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  BellOff,
  BookOpen,
  Check,
  Code2,
  FileText,
  Globe,
  HandHelping,
  MessageSquarePlus,
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
  Pin,
  Rocket,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { askGeminiAssistant } from '../../lib/api';
import { compressImageFile } from '../../lib/imageUtils';
import { useDialogFocusTrap } from '../../lib/useDialogFocusTrap';
import type { DirectMessage, MessageThread } from '../../types/campus';
import { SmartImage } from '../ui/SmartImage';

type ThreadCategoryFilter = 'all' | 'direct' | 'groups' | 'hubs' | 'hackathons';

const NEED_STYLE: Record<NonNullable<DirectMessage['needType']>, { label: string; badge: string }> = {
  general: { label: 'Message', badge: '' },
  need_help: { label: 'Need / Request', badge: 'bg-amber-500/20 text-amber-300 border-amber-400/35' },
  can_offer: { label: 'Can Offer / Help', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35' },
  milestone: { label: 'Milestone Done', badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/35' },
};

export const MessagesView: React.FC = () => {
  const {
    threads,
    messages,
    activeThreadId,
    setActiveThreadId,
    sendMessage,
    retrySendMessage,
    reactToMessage,
    togglePinMessage,
    toggleMuteThread,
    openDirectChatWithUser,
    createGroupDiscussion,
    createTeamFromChat,
    setActiveTab,
    users,
    currentUser,
    colleges,
    learningHubs,
    hackathonEvents,
    showToast,
  } = useCampus();

  const [draft, setDraft] = useState('');
  const [needType, setNeedType] = useState<NonNullable<DirectMessage['needType']>>('general');
  const [searchQuery, setSearchQuery] = useState('');
  const [threadFilter, setThreadFilter] = useState<ThreadCategoryFilter>('all');
  const [suggesting, setSuggesting] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  // New Chat / Group Discussion / Make Team modals
  const [showNewModal, setShowNewModal] = useState(false);
  const [newRoomType, setNewRoomType] = useState<'direct' | 'group_discussion' | 'hackathon_all'>('group_discussion');
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [newNeedsRaw, setNewNeedsRaw] = useState('Notes Needed, Team Role, Hardware Swap');
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<string[]>(['usr-ananya', 'usr-maya']);
  const [selectedHackName, setSelectedHackName] = useState(hackathonEvents[0]?.name || 'National MedTech AI Challenge 2026');
  const [selectedDirectUserId, setSelectedDirectUserId] = useState(
    users.find((u) => u.id !== currentUser.id)?.id || ''
  );

  // Convert chat to Hackathon Team form
  const [showTeamForm, setShowTeamForm] = useState(false);
  const [teamTitleDraft, setTeamTitleDraft] = useState('');
  const [teamHackDraft, setTeamHackDraft] = useState(hackathonEvents[0]?.name || 'National MedTech AI Challenge 2026');

  // Live Collaboration & Explicit Screen Sharing State
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const visibleThreads = threads.filter((th) => {
    if (threadFilter === 'direct') return th.type === 'direct';
    if (threadFilter === 'groups') return th.type === 'group_discussion' || th.type === 'class_group';
    if (threadFilter === 'hubs') return th.type === 'hub_room';
    if (threadFilter === 'hackathons') return th.type === 'squad' || th.type === 'hackathon_all';
    return true;
  });

  const activeThread = threads.find((t) => t.id === activeThreadId) || visibleThreads[0] || threads[0];
  const threadMessages = messages.filter(
    (m) =>
      m.threadId === activeThread?.id &&
      (!searchQuery.trim() || m.body.toLowerCase().includes(searchQuery.toLowerCase()))
  );
  const pinnedMessage = messages.find((m) => m.threadId === activeThread?.id && m.pinned);

  const peerId = activeThread?.participantIds.find((id) => id !== currentUser.id);
  const peer = users.find((u) => u.id === peerId);
  const peerCollege = peer ? colleges.find((c) => c.id === peer.collegeId) : null;

  useEffect(() => {
    if (videoRef.current && screenStream) {
      videoRef.current.srcObject = screenStream;
    }
  }, [screenStream]);

  const newModalRef = useRef<HTMLFormElement>(null);
  useDialogFocusTrap(showNewModal, newModalRef, () => setShowNewModal(false));

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.id, threadMessages.length]);

  const stopScreenShare = () => {
    screenStream?.getTracks().forEach((t) => t.stop());
    setScreenStream(null);
    setIsScreenSharing(false);
    showToast('Screen sharing stopped.');
  };

  const startExplicitScreenShare = async () => {
    try {
      if (navigator.mediaDevices?.getDisplayMedia) {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        stream.getVideoTracks()[0].onended = () => {
          setScreenStream(null);
          setIsScreenSharing(false);
        };
        setScreenStream(stream);
        setIsScreenSharing(true);
        setMeetingOpen(true);
        showToast('Live screen sharing started (explicit consent active).');
        return;
      }
    } catch {
      // Fallback stage when display capture is declined or unsupported
    }
    setIsScreenSharing(true);
    setMeetingOpen(true);
    showToast('Live Code & Presentation Stage active.');
  };

  const handleSuggestReply = async () => {
    setSuggesting(true);
    const lastMsg = threadMessages[threadMessages.length - 1]?.body || 'Hey!';
    const res = await askGeminiAssistant({
      mode: 'general',
      prompt: `Write a friendly, concise 1-sentence student reply to this campus message: "${lastMsg}"`,
      context: { userName: currentUser.fullName },
    });
    const clean = res.reply.replace(/[#*`>-]/g, '').trim().split('\n')[0];
    setDraft(clean.slice(0, 180));
    setSuggesting(false);
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (newRoomType === 'direct') {
      if (selectedDirectUserId) openDirectChatWithUser(selectedDirectUserId);
      setShowNewModal(false);
      return;
    }
    if (newRoomType === 'hackathon_all') {
      createGroupDiscussion({
        title: `${selectedHackName} — Open Chat`,
        type: 'hackathon_all',
        participantIds: selectedParticipantIds,
        hackathonName: selectedHackName,
        needsTags: newNeedsRaw.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setShowNewModal(false);
      return;
    }
    if (!newRoomTitle.trim()) return;
    createGroupDiscussion({
      title: newRoomTitle.trim(),
      type: 'group_discussion',
      participantIds: selectedParticipantIds,
      needsTags: newNeedsRaw.split(',').map((s) => s.trim()).filter(Boolean),
    });
    setNewRoomTitle('');
    setShowNewModal(false);
  };

  const threadIcon = (type: MessageThread['type']) => {
    if (type === 'hub_room') return <BookOpen className="h-5 w-5 text-white" />;
    if (type === 'hackathon_all' || type === 'squad') return <Rocket className="h-5 w-5 text-white" />;
    if (type === 'group_discussion') return <Globe className="h-5 w-5 text-white" />;
    return <Users className="h-5 w-5 text-white" />;
  };

  const threadSubtitle = (th: MessageThread, handle?: string) => {
    switch (th.type) {
      case 'squad':
        return 'Hackathon Squad';
      case 'hackathon_all':
        return 'All-Participants Hackathon Chat';
      case 'group_discussion':
        return 'Group Discussion & Needs';
      case 'hub_room':
        return 'Learning Hub Room';
      case 'class_group':
        return 'Class / Dept Group';
      default:
        return `@${handle || 'peer'}`;
    }
  };

  return (
    <div className="mx-auto grid h-[calc(100dvh-11rem)] max-w-6xl grid-cols-1 overflow-hidden rounded-3xl border border-white/10 glass-3d md:h-[calc(100dvh-8.5rem)] md:grid-cols-12">
      {/* Threads List & Room Categories */}
      <div
        className={`${
          mobileShowChat ? 'hidden md:flex' : 'flex'
        } min-h-0 flex-col border-b border-white/10 md:col-span-4 md:border-b-0 md:border-r`}
      >
        <div className="space-y-2.5 border-b border-white/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-lg font-bold text-white">Chats &amp; Live Rooms</h1>
              <p className="text-[11px] text-slate-400">Personal, Groups, Hubs &amp; Hackathons</p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              aria-label="Create new chat or discussion room"
              className="ig-btn-gradient flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold text-white"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New</span>
            </button>
          </div>

          <div className="no-scrollbar flex gap-1 overflow-x-auto">
            {[
              { id: 'all', label: 'All' },
              { id: 'direct', label: 'Personal' },
              { id: 'groups', label: 'Groups' },
              { id: 'hubs', label: 'Hubs' },
              { id: 'hackathons', label: 'Hackathons' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setThreadFilter(tab.id as ThreadCategoryFilter)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                  threadFilter === tab.id
                    ? 'bg-fuchsia-500/25 text-white ring-1 ring-fuchsia-400/50'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {visibleThreads.map((th) => {
            const pId = th.participantIds.find((id) => id !== currentUser.id);
            const pUser = users.find((u) => u.id === pId);
            const active = th.id === activeThread?.id;
            const lastMsg = [...messages].reverse().find((m) => m.threadId === th.id);

            return (
              <button
                key={th.id}
                onClick={() => {
                  setActiveThreadId(th.id);
                  setMobileShowChat(true);
                }}
                className={`mb-1 flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ${
                  active ? 'bg-fuchsia-500/20 ring-1 ring-fuchsia-500/40' : 'hover:bg-white/[0.05]'
                }`}
              >
                {th.type !== 'direct' ? (
                  <div className="ig-btn-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                    {threadIcon(th.type)}
                  </div>
                ) : (
                  <div className="relative shrink-0">
                    <SmartImage
                      src={pUser?.avatarUrl || ''}
                      alt={th.title}
                      className="h-11 w-11 rounded-full object-cover"
                    />
                    {pUser?.isOnline && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-[#0b0f1e]" />
                    )}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-sm font-bold text-white">{th.title}</span>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {lastMsg?.createdAt || th.lastActivity}
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-400">
                    {lastMsg ? lastMsg.body : threadSubtitle(th, pUser?.handle)}
                    {th.muted ? ' • Muted' : ''}
                  </p>
                </div>

                {th.unreadCount > 0 && (
                  <span className="rounded-full bg-fuchsia-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {th.unreadCount}
                  </span>
                )}
              </button>
            );
          })}

          {visibleThreads.length === 0 && (
            <div className="p-4 text-center text-xs text-slate-400">
              No rooms in this filter yet. Click <strong>New</strong> to start one!
            </div>
          )}
        </div>
      </div>

      {/* Active Conversation & Live Study Room */}
      <div className={`${mobileShowChat ? 'flex' : 'hidden md:flex'} min-h-0 flex-col md:col-span-8`}>
        {activeThread ? (
          <>
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setMobileShowChat(false)}
                  className="rounded-full bg-white/10 p-1.5 text-slate-200 md:hidden"
                  aria-label="Back to chats"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                {activeThread.type !== 'direct' ? (
                  <div className="ig-btn-gradient flex h-10 w-10 items-center justify-center rounded-full">
                    {threadIcon(activeThread.type)}
                  </div>
                ) : (
                  <SmartImage
                    src={peer?.avatarUrl || ''}
                    alt={activeThread.title}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                )}
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-white">{activeThread.title}</h3>
                    {peer?.verified && <BadgeCheck className="h-4 w-4 text-cyan-400" />}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {activeThread.type !== 'direct'
                      ? `${activeThread.participantIds.length} Members • ${threadSubtitle(activeThread)}`
                      : `${peerCollege?.shortName || ''} • ${peer?.department || ''}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative hidden sm:block">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search chat..."
                    className="w-28 rounded-full border border-white/10 bg-slate-900 py-1 pl-8 pr-3 text-xs text-white focus:outline-none"
                  />
                </div>

                {(activeThread.type === 'direct' || activeThread.type === 'group_discussion') && (
                  <button
                    onClick={() => {
                      setTeamTitleDraft(`${activeThread.title} Squad`);
                      setShowTeamForm((v) => !v);
                    }}
                    className="flex items-center gap-1 rounded-full border border-fuchsia-400/35 bg-fuchsia-500/15 px-3 py-1.5 text-xs font-semibold text-fuchsia-200 hover:bg-fuchsia-500/25"
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    Make Team
                  </button>
                )}

                {(activeThread.type === 'squad' || activeThread.type === 'hackathon_all') && (
                  <button
                    onClick={() => setActiveTab('hackathons')}
                    className="flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    Tracker
                  </button>
                )}

                {activeThread.type === 'hub_room' && (
                  <button
                    onClick={() => setActiveTab('hubs')}
                    className="flex items-center gap-1 rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Hub Board
                  </button>
                )}

                <button
                  onClick={() => setMeetingOpen((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    meetingOpen
                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                      : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  {meetingOpen ? 'Close Call' : 'Call'}
                </button>
                <button
                  onClick={isScreenSharing ? stopScreenShare : startExplicitScreenShare}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    isScreenSharing
                      ? 'bg-rose-600 text-white'
                      : 'border border-cyan-400/30 bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25'
                  }`}
                >
                  {isScreenSharing ? <MonitorOff className="h-3.5 w-3.5" /> : <Monitor className="h-3.5 w-3.5" />}
                  {isScreenSharing ? 'Stop' : 'Share'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleMuteThread(activeThread.id)}
                  aria-label={activeThread.muted ? 'Unmute conversation' : 'Mute conversation'}
                  title="Mute / Unmute thread"
                  className={`rounded-full p-2 ${
                    activeThread.muted ? 'bg-amber-500/20 text-amber-300' : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <BellOff className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Needs & Tags Strip for Group Discussions / Hackathon Rooms / Hubs */}
            {activeThread.needsTags && activeThread.needsTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 bg-white/[0.02] px-5 py-2 text-[10px]">
                <span className="flex items-center gap-1 font-bold uppercase text-cyan-300">
                  <HandHelping className="h-3 w-3" /> Topics & Needs:
                </span>
                {activeThread.needsTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setDraft((d) => (d ? `${d} #${tag}` : `[${tag}] `))}
                    className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-slate-200 hover:border-cyan-400/50"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            )}

            {/* Quick Convert Personal / Group Chat to Hackathon Team */}
            {showTeamForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createTeamFromChat(activeThread.id, teamTitleDraft, teamHackDraft);
                  setShowTeamForm(false);
                }}
                className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-fuchsia-950/35 px-5 py-3 text-xs"
              >
                <input
                  required
                  value={teamTitleDraft}
                  onChange={(e) => setTeamTitleDraft(e.target.value)}
                  placeholder="Squad Project Title..."
                  className="min-w-[160px] flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-1.5 text-white"
                />
                <input
                  value={teamHackDraft}
                  onChange={(e) => setTeamHackDraft(e.target.value)}
                  placeholder="Hackathon Name..."
                  className="min-w-[160px] flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-1.5 text-white"
                />
                <button type="submit" className="ig-btn-gradient rounded-xl px-4 py-1.5 font-semibold text-white">
                  Create Squad
                </button>
                <button
                  type="button"
                  onClick={() => setShowTeamForm(false)}
                  className="rounded-xl bg-white/10 px-2.5 py-1.5 text-slate-300"
                >
                  Cancel
                </button>
              </form>
            )}

            {/* Live Audio/Video & Screen Sharing Stage */}
            {meetingOpen && (
              <div className="border-b border-white/10 bg-slate-950/75 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
                    <span className="text-xs font-bold text-white">
                      Live Collaboration Room • {activeThread.title}
                    </span>
                    {isScreenSharing && (
                      <span className="rounded-full bg-rose-500/25 px-2.5 py-0.5 text-[10px] font-bold uppercase text-rose-300">
                        LIVE SCREEN SHARING ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
                      onClick={() => setMicOn((m) => !m)}
                      className={`rounded-xl p-2 text-xs ${
                        micOn ? 'bg-white/10 text-white' : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {micOn ? <Mic className="h-4 w-4" aria-hidden="true" /> : <MicOff className="h-4 w-4" aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      aria-label={camOn ? 'Turn camera off' : 'Turn camera on'}
                      onClick={() => setCamOn((c) => !c)}
                      className={`rounded-xl p-2 text-xs ${
                        camOn ? 'bg-white/10 text-white' : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {camOn ? <Video className="h-4 w-4" aria-hidden="true" /> : <VideoOff className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                {isScreenSharing ? (
                  screenStream ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      muted
                      playsInline
                      className="h-44 w-full rounded-2xl border border-cyan-500/30 bg-black object-contain"
                    />
                  ) : (
                    <div className="rounded-2xl border border-cyan-500/30 bg-slate-900 p-4 font-mono text-xs text-cyan-200">
                      <p className="mb-1 text-[10px] font-bold uppercase text-fuchsia-300">
                        Shared Code Walkthrough • triage-api.ts
                      </p>
                      <pre className="overflow-x-auto text-[11px] leading-relaxed text-slate-200">
{`export async function evaluateVitals(ecgStream: number[]) {
  const anomalyScore = computeRPeakVariance(ecgStream);
  return { status: anomalyScore > 0.72 ? 'ALERT' : 'STABLE', anomalyScore };
}`}
                      </pre>
                    </div>
                  )
                ) : (
                  <p className="text-xs text-slate-400">
                    Voice room connected. Click <strong>Share</strong> above to start explicit screen sharing with a live privacy indicator.
                  </p>
                )}
              </div>
            )}

            {/* Pinned Message Banner */}
            {pinnedMessage && (
              <div className="flex items-center gap-2 border-b border-white/10 bg-amber-500/10 px-5 py-2 text-xs text-amber-200">
                <Pin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate font-medium">Pinned: {pinnedMessage.body}</span>
              </div>
            )}

            {/* Message Feed with Smooth Transitions, Typing Indicator & Delivery/Retry Status */}
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              <AnimatePresence initial={false}>
                {threadMessages.map((msg) => {
                  const isMine = msg.senderId === currentUser.id;
                  const sender = users.find((u) => u.id === msg.senderId);
                  const needBadge = msg.needType && msg.needType !== 'general' ? NEED_STYLE[msg.needType] : null;
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      {!isMine && (
                        <div className="mb-1 flex items-center gap-1.5">
                          <SmartImage
                            src={sender?.avatarUrl || ''}
                            alt={sender?.fullName || 'Peer'}
                            className="h-4 w-4 rounded-full object-cover"
                          />
                          <span className="text-[10px] font-semibold text-slate-400">
                            {sender?.fullName} {sender?.department ? `• ${sender.department}` : ''}
                          </span>
                        </div>
                      )}
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          isMine
                            ? 'ig-btn-gradient text-white rounded-br-sm'
                            : 'border border-white/10 bg-white/[0.06] text-slate-100 rounded-bl-sm'
                        }`}
                      >
                        {needBadge && (
                          <span className={`mb-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${needBadge.badge}`}>
                            {needBadge.label}
                          </span>
                        )}
                        {msg.attachment?.kind === 'image' && msg.attachment.previewUrl && (
                          <img
                            src={msg.attachment.previewUrl}
                            alt={msg.attachment.name}
                            loading="lazy"
                            className="mb-2 max-h-56 w-full rounded-xl object-cover"
                          />
                        )}
                        <p>{msg.body}</p>
                        {msg.attachment && (
                          <div className="mt-2 flex items-center gap-2 rounded-xl bg-black/30 px-3 py-1.5 text-xs">
                            {msg.attachment.kind === 'code' ? (
                              <Code2 className="h-4 w-4 text-cyan-300" />
                            ) : (
                              <FileText className="h-4 w-4 text-amber-300" />
                            )}
                            <span>{msg.attachment.name}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-[10px] text-slate-500">{msg.createdAt}</span>
                        {isMine && msg.deliveryStatus === 'sending' && (
                          <span className="font-mono text-[10px] text-cyan-300">Sending...</span>
                        )}
                        {isMine && (!msg.deliveryStatus || msg.deliveryStatus === 'sent') && (
                          <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-emerald-400">
                            <Check className="h-2.5 w-2.5" /> Sent
                          </span>
                        )}
                        {isMine && msg.deliveryStatus === 'failed' && (
                          <button
                            type="button"
                            onClick={() => retrySendMessage(msg.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold text-rose-300 hover:bg-rose-500/35"
                          >
                            <AlertCircle className="h-3 w-3" />
                            Failed • Retry
                            <RotateCcw className="h-2.5 w-2.5" />
                          </button>
                        )}
                        {msg.reactions && msg.reactions.length > 0 && (
                          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
                            {msg.reactions.join(' ')}
                          </span>
                        )}
                        <div className="flex gap-1 opacity-75 sm:opacity-0 sm:group-hover:opacity-100">
                          <button type="button" aria-label="React with fire emoji" onClick={() => reactToMessage(msg.id, '🔥')} className="text-[11px] hover:scale-125">
                            🔥
                          </button>
                          <button type="button" aria-label="React with heart emoji" onClick={() => reactToMessage(msg.id, '❤️')} className="text-[11px] hover:scale-125">
                            ❤️
                          </button>
                          <button type="button" aria-label="React with thumbs up emoji" onClick={() => reactToMessage(msg.id, '👍')} className="text-[11px] hover:scale-125">
                            👍
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePinMessage(msg.id)}
                            aria-label="Pin message"
                            className="text-[10px] text-slate-400 hover:text-amber-300"
                            title="Pin message"
                          >
                            <Pin className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {(suggesting || draft.trim().length > 0 || peer?.isOnline) && (
                <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
                    {suggesting
                      ? 'Gemini AI is composing a reply...'
                      : draft.trim().length > 0
                      ? 'Composing message...'
                      : `${peer?.fullName || 'Squad members'} active in room`}
                  </span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer with Need/Offer Type Selector */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(activeThread.id, draft, undefined, needType);
                setDraft('');
                setNeedType('general');
              }}
              className="space-y-2 border-t border-white/10 p-3.5"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {(['general', 'need_help', 'can_offer', 'milestone'] as const).map((nt) => (
                  <button
                    key={nt}
                    type="button"
                    onClick={() => setNeedType(nt)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                      needType === nt
                        ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                        : 'bg-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {NEED_STYLE[nt].label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label
                  title="Attach Photo, PDF, Code, or Document"
                  className="cursor-pointer rounded-full border border-white/10 bg-white/5 p-2.5 text-slate-300 hover:bg-white/15"
                >
                  <FileText className="h-4 w-4" />
                  <input
                    type="file"
                    className="sr-only"
                    onChange={async (e) => {
                      const inputEl = e.currentTarget;
                      const file = inputEl.files?.[0];
                      if (!file) return;
                      const ext = file.name.split('.').pop()?.toLowerCase() || '';
                      const isImg =
                        file.type.startsWith('image/') ||
                        ['png', 'jpg', 'jpeg', 'webp'].includes(ext);
                      const kind = ['ts', 'tsx', 'js', 'py', 'c', 'cpp', 'json'].includes(ext)
                        ? 'code'
                        : isImg
                        ? 'image'
                        : 'pdf';
                      let previewUrl: string | undefined;
                      if (isImg) {
                        try {
                          previewUrl = await compressImageFile(file, 720, 0.7);
                        } catch {
                          showToast('Could not process image file.');
                          inputEl.value = '';
                          return;
                        }
                      }
                      sendMessage(
                        activeThread.id,
                        isImg ? `Sent photo: ${file.name}` : `Shared file: ${file.name}`,
                        { name: file.name, kind, previewUrl },
                        needType
                      );
                      inputEl.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={handleSuggestReply}
                  disabled={suggesting}
                  className="flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {suggesting ? '...' : 'AI Reply'}
                </button>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${activeThread.title}...`}
                  className="min-w-[160px] flex-1 rounded-full border border-white/10 bg-slate-900/80 px-4 py-2 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-500 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="ig-btn-gradient flex h-11 w-11 items-center justify-center rounded-full text-white"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
            Select a thread to start collaborating
          </div>
        )}
      </div>

      {/* Create Personal / Group Discussion / Hackathon Chat Modal */}
      {showNewModal && (
        <div
          onClick={() => setShowNewModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Start chat or group discussion"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <form
            ref={newModalRef}
            tabIndex={-1}
            onSubmit={handleCreateRoom}
            onClick={(e) => e.stopPropagation()}
            className="glass-3d w-full max-w-lg space-y-4 rounded-3xl p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Start Chat, Group Discussion or Hack Room</h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                aria-label="Close new room modal"
                className="rounded-full bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-900 p-1 text-xs">
              {[
                { id: 'direct', label: 'Personal DM' },
                { id: 'group_discussion', label: 'Group Discussion' },
                { id: 'hackathon_all', label: 'Hackathon Room' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setNewRoomType(m.id as typeof newRoomType)}
                  className={`rounded-xl py-2 font-semibold transition ${
                    newRoomType === m.id ? 'ig-btn-gradient text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {newRoomType === 'direct' ? (
              <select
                value={selectedDirectUserId}
                onChange={(e) => setSelectedDirectUserId(e.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-2.5 text-sm text-white"
              >
                {users
                  .filter((u) => u.id !== currentUser.id)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} • {u.department} {u.academicYear || ''}
                    </option>
                  ))}
              </select>
            ) : (
              <>
                {newRoomType === 'group_discussion' ? (
                  <input
                    required
                    value={newRoomTitle}
                    onChange={(e) => setNewRoomTitle(e.target.value)}
                    placeholder="Group Topic (e.g. Hostel Hardware & Book Exchange)"
                    className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-2.5 text-sm text-white"
                  />
                ) : (
                  <select
                    value={selectedHackName}
                    onChange={(e) => setSelectedHackName(e.target.value)}
                    className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-2.5 text-sm text-white"
                  >
                    {hackathonEvents.map((ev) => (
                      <option key={ev.id} value={ev.name}>
                        {ev.name}
                      </option>
                    ))}
                  </select>
                )}

                <input
                  value={newNeedsRaw}
                  onChange={(e) => setNewNeedsRaw(e.target.value)}
                  placeholder="Needs / Topics Tags (comma-separated)"
                  className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-2.5 text-xs text-white"
                />

                <div>
                  <p className="mb-1.5 text-xs text-slate-400">Select Members ({selectedParticipantIds.length} picked)</p>
                  <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                    {users
                      .filter((u) => u.id !== currentUser.id)
                      .map((u) => {
                        const checked = selectedParticipantIds.includes(u.id);
                        return (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() =>
                              setSelectedParticipantIds((prev) =>
                                checked ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                              )
                            }
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                              checked
                                ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400'
                                : 'bg-white/5 text-slate-400'
                            }`}
                          >
                            {u.fullName}
                          </button>
                        );
                      })}
                  </div>
                </div>
              </>
            )}

            <button type="submit" className="ig-btn-gradient w-full rounded-2xl py-2.5 text-sm font-bold text-white">
              {newRoomType === 'direct' ? 'Open Personal Chat' : 'Launch Room'}
            </button>

            {learningHubs.length > 0 && newRoomType === 'group_discussion' && (
              <p className="text-center text-[11px] text-slate-400">
                Tip: You can also open any Learning Hub’s chat directly from <strong>Learning Hubs</strong>!
              </p>
            )}
          </form>
        </div>
      )}
    </div>
  );
};
