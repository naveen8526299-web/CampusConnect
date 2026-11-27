import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  BellOff,
  Code2,
  FileText,
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
  Pin,
  Search,
  Send,
  Sparkles,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { askGeminiAssistant } from '../../lib/api';
import { SmartImage } from '../ui/SmartImage';

export const MessagesView: React.FC = () => {
  const {
    threads,
    messages,
    activeThreadId,
    setActiveThreadId,
    sendMessage,
    reactToMessage,
    togglePinMessage,
    toggleMuteThread,
    users,
    currentUser,
    colleges,
    showToast,
  } = useCampus();

  const [draft, setDraft] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [suggesting, setSuggesting] = useState(false);

  // Live Collaboration & Explicit Screen Sharing State
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];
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
      // User declined browser picker or unsupported environment -> offer explicit canvas code stage fallback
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

  return (
    <div className="mx-auto grid h-[calc(100vh-8rem)] max-w-6xl grid-cols-1 overflow-hidden rounded-3xl border border-white/10 glass-3d md:grid-cols-12">
      {/* Threads List */}
      <div className="border-b border-white/10 md:col-span-4 md:border-b-0 md:border-r">
        <div className="border-b border-white/10 p-4">
          <h2 className="font-display text-lg font-bold text-white">Chats & Live Rooms</h2>
          <p className="text-xs text-slate-400">1-on-1 DMs, Class Groups & Hackathon Rooms</p>
        </div>

        <div className="max-h-60 overflow-y-auto p-2 md:max-h-[calc(100%-5rem)]">
          {threads.map((th) => {
            const pId = th.participantIds.find((id) => id !== currentUser.id);
            const pUser = users.find((u) => u.id === pId);
            const active = th.id === activeThread?.id;

            return (
              <button
                key={th.id}
                onClick={() => setActiveThreadId(th.id)}
                className={`mb-1 flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ${
                  active ? 'bg-fuchsia-500/20 ring-1 ring-fuchsia-500/40' : 'hover:bg-white/[0.05]'
                }`}
              >
                {th.type !== 'direct' ? (
                  <div className="ig-btn-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
                    <Users className="h-5 w-5 text-white" />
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
                  <div className="flex items-center justify-between">
                    <span className="truncate text-sm font-bold text-white">{th.title}</span>
                    <span className="text-[10px] text-slate-400">{th.lastActivity}</span>
                  </div>
                  <p className="truncate text-xs text-slate-400">
                    {th.type === 'squad'
                      ? 'Hackathon Squad'
                      : th.type === 'class_group'
                      ? 'Class / Dept Group'
                      : `@${pUser?.handle || 'peer'}`}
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
        </div>
      </div>

      {/* Active Conversation & Live Study Room */}
      <div className="flex flex-col md:col-span-8">
        {activeThread ? (
          <>
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-3">
                {activeThread.type !== 'direct' ? (
                  <div className="ig-btn-gradient flex h-10 w-10 items-center justify-center rounded-full">
                    <Users className="h-5 w-5 text-white" />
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
                      ? `${activeThread.participantIds.length} Collaborators`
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
                    className="w-32 rounded-full border border-white/10 bg-slate-900 py-1 pl-8 pr-3 text-xs text-white focus:outline-none"
                  />
                </div>
                <button
                  onClick={() => setMeetingOpen((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    meetingOpen
                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                      : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  {meetingOpen ? 'Close Call' : 'Live Call'}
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
                  {isScreenSharing ? 'Stop Share' : 'Share Screen'}
                </button>
                <button
                  onClick={() => toggleMuteThread(activeThread.id)}
                  title="Mute / Unmute thread"
                  className={`rounded-full p-2 ${
                    activeThread.muted ? 'bg-amber-500/20 text-amber-300' : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <BellOff className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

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
                      onClick={() => setMicOn((m) => !m)}
                      className={`rounded-xl p-2 text-xs ${
                        micOn ? 'bg-white/10 text-white' : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => setCamOn((c) => !c)}
                      className={`rounded-xl p-2 text-xs ${
                        camOn ? 'bg-white/10 text-white' : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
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
                    Voice room connected. Click <strong>Share Screen</strong> above to start explicit screen sharing with a live privacy indicator.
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

            {/* Message Feed */}
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {threadMessages.map((msg) => {
                const isMine = msg.senderId === currentUser.id;
                const sender = users.find((u) => u.id === msg.senderId);
                return (
                  <div
                    key={msg.id}
                    className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    {!isMine && (
                      <span className="mb-1 text-[10px] font-semibold text-slate-400">
                        {sender?.fullName}
                      </span>
                    )}
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        isMine
                          ? 'ig-btn-gradient text-white rounded-br-sm'
                          : 'border border-white/10 bg-white/[0.06] text-slate-100 rounded-bl-sm'
                      }`}
                    >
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
                      {msg.reactions && msg.reactions.length > 0 && (
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
                          {msg.reactions.join(' ')}
                        </span>
                      )}
                      <div className="hidden gap-1 group-hover:flex">
                        <button
                          onClick={() => reactToMessage(msg.id, '🔥')}
                          className="text-[11px] hover:scale-125"
                        >
                          🔥
                        </button>
                        <button
                          onClick={() => reactToMessage(msg.id, '❤️')}
                          className="text-[11px] hover:scale-125"
                        >
                          ❤️
                        </button>
                        <button
                          onClick={() => togglePinMessage(msg.id)}
                          className="text-[10px] text-slate-400 hover:text-amber-300"
                          title="Pin message"
                        >
                          <Pin className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(activeThread.id, draft);
                setDraft('');
              }}
              className="flex flex-wrap items-center gap-2 border-t border-white/10 p-4"
            >
              <label
                title="Attach PDF, Code, or Document"
                className="cursor-pointer rounded-full border border-white/10 bg-white/5 p-2.5 text-slate-300 hover:bg-white/15"
              >
                <FileText className="h-4 w-4" />
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const ext = file.name.split('.').pop()?.toLowerCase() || '';
                    const kind = ['ts', 'tsx', 'js', 'py', 'c', 'cpp', 'json'].includes(ext)
                      ? 'code'
                      : ['png', 'jpg', 'jpeg', 'webp'].includes(ext)
                      ? 'image'
                      : 'pdf';
                    sendMessage(activeThread.id, `Shared file: ${file.name}`, {
                      name: file.name,
                      kind,
                    });
                    e.target.value = '';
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
                className="min-w-[160px] flex-1 rounded-full border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-500 focus:outline-none"
              />
              <button
                type="submit"
                className="ig-btn-gradient flex h-10 w-10 items-center justify-center rounded-full text-white"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
            Select a thread to start collaborating
          </div>
        )}
      </div>
    </div>
  );
};
