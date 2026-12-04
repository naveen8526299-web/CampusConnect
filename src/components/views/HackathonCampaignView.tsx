import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeCheck,
  Check,
  Clock,
  Copy,
  Heart,
  Link2,
  MapPin,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useCampus } from '../../context/CampusContext';
import { computeEventCountdown } from '../../lib/countdown';
import { copyJoinLinkSafely } from '../ui/HackathonPosterCard';
import { HackathonToyStage } from '../ui/HackathonToyStage';
import { SmartImage } from '../ui/SmartImage';
import { TeamInviteBoard } from '../ui/TeamInviteBoard';

export const HackathonCampaignView: React.FC = () => {
  const {
    hackathonCampaign,
    refreshHackathonCampaign,
    enterCampaignPrizeDraw,
    drawCampaignWinner,
    toggleJoinCampaignHub,
    sendCampaignConnectRequest,
    withdrawCampaignConnectRequest,
    acceptCampaignConnectRequest,
    connectedUserIds,
    users,
    currentUser,
    colleges,
    setActiveTab,
    showToast,
  } = useCampus();

  const [searchParams] = useSearchParams();
  const invitedCode = searchParams.get('invite');
  const referrerHandle = searchParams.get('ref');

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [liking, setLiking] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const peerOptions = users.filter((u) => u.id !== currentUser.id).slice(0, 6);
  const defaultTargetId =
    peerOptions.find((u) => u.id === hackathonCampaign.hostUserId)?.id ||
    peerOptions[0]?.id ||
    'usr-maya';
  const [connectTargetId, setConnectTargetId] = useState<string>(defaultTargetId);
  const [connectNote, setConnectNote] = useState<string>(
    'Hi! Saw the Buildathon 3D poster — let us connect and brainstorm for the final demo!'
  );
  const [sendingConnect, setSendingConnect] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (connectTargetId === currentUser.id && peerOptions[0]) {
      setConnectTargetId(peerOptions[0].id);
    }
  }, [currentUser.id, connectTargetId, peerOptions]);

  const countdown = computeEventCountdown(hackathonCampaign.endDateIso, nowMs);
  const isJoinedHub =
    hackathonCampaign.joinedHubByMe || hackathonCampaign.hubMemberIds.includes(currentUser.id);
  const isLikedByMe =
    hackathonCampaign.likedByMe ||
    hackathonCampaign.likedEntries.some((entry) => entry.userId === currentUser.id);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://campusverse-five.vercel.app';
  const joinUrl = `${origin}/hackathon?invite=${encodeURIComponent(hackathonCampaign.id)}&ref=${encodeURIComponent(
    currentUser.handle || currentUser.id
  )}`;

  const hubMembers = hackathonCampaign.hubMemberIds
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u));

  const targetUser = users.find((u) => u.id === connectTargetId);
  const isTargetConnected = connectedUserIds.includes(connectTargetId);
  const outgoingPending = hackathonCampaign.connectRequests.find(
    (r) => r.fromUserId === currentUser.id && r.targetUserId === connectTargetId && r.status === 'pending'
  );
  const incomingPendingRequests = hackathonCampaign.connectRequests.filter(
    (r) => r.targetUserId === currentUser.id && r.status === 'pending'
  );

  const handleCopy = async () => {
    const ok = await copyJoinLinkSafely(joinUrl);
    if (ok) {
      setCopied(true);
      showToast('Copied /hackathon join link!');
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      showToast(joinUrl);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshHackathonCampaign();
    setRefreshing(false);
    showToast('Synced latest campaign & prize draw state from database');
  };

  const handleLikeDraw = async () => {
    if (liking) return;
    setLiking(true);
    await enterCampaignPrizeDraw();
    setLiking(false);
  };

  const handleDrawWinner = async (redraw = false) => {
    if (drawing) return;
    setDrawing(true);
    await drawCampaignWinner(redraw);
    setDrawing(false);
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectTargetId || sendingConnect) return;
    setSendingConnect(true);
    if (outgoingPending) {
      await withdrawCampaignConnectRequest(connectTargetId);
    } else if (!isTargetConnected) {
      await sendCampaignConnectRequest(connectTargetId, connectNote.trim());
    }
    setSendingConnect(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Invited via Link Banner */}
      {invitedCode && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-cyan-400/35 bg-cyan-500/15 px-4 py-2.5 text-xs text-cyan-100"
        >
          <span>
            You opened an official Buildathon invite link (<strong>{invitedCode}</strong>
            {referrerHandle ? ` via @${referrerHandle}` : ''}).
          </span>
          <button
            type="button"
            onClick={() => void toggleJoinCampaignHub()}
            className="rounded-lg bg-cyan-400 px-3 py-1 font-bold text-slate-950 hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {isJoinedHub ? 'Already in Hub ✓' : 'Accept & Join Hub'}
          </button>
        </div>
      )}

      {/* Hackathon Alert Banner */}
      <div
        role="region"
        aria-label="Hackathon alert notice"
        className="glass-3d flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 via-rose-500/10 to-cyan-500/15 px-5 py-3.5"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 font-mono text-[11px] font-extrabold uppercase tracking-wider text-slate-950">
            <AlertTriangle className="h-3.5 w-3.5" />
            Hackathon alert
          </span>
          <p className="text-xs font-semibold leading-relaxed text-amber-50 sm:text-sm">
            {hackathonCampaign.alertBanner}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Sync DB</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('hackathons')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Rocket className="h-3.5 w-3.5" />
            <span>Squad Directory</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main 3D Toy Showcase & Database Countdown Hero */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <HackathonToyStage
            onCelebrate={() => showToast('Buildathon Toy Mascot popped 3D confetti!')}
          />
          <p className="px-1 text-center font-mono text-[11px] text-slate-400">
            Move cursor to rotate mascot • Click character or press button to trigger confetti • Orbiting 3D badges
          </p>
        </div>

        <div className="glass-3d flex flex-col justify-between space-y-5 rounded-3xl border border-white/10 p-5 sm:p-6 lg:col-span-7">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/35 bg-fuchsia-500/15 px-3 py-1 font-mono text-[11px] font-bold text-fuchsia-200">
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                {hackathonCampaign.prizePool}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-slate-300">
                <MapPin className="h-3 w-3 text-cyan-300" />
                {hackathonCampaign.location}
              </span>
            </div>

            <h1 className="font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
              {hackathonCampaign.title}
            </h1>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              {hackathonCampaign.subtitle}. Interactive 3D campus poster powered by React Three Fiber, synced live to the CampusVerse database for countdown tracking, verified 1-like prize draw entries, hub membership, connect requests, and instant team invites.
            </p>
          </div>

          {/* 4-Tile Live Countdown to Event End Date (from DB) */}
          <div className="space-y-2 rounded-2xl border border-cyan-400/25 bg-slate-950/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-cyan-300">
                <Clock className="h-4 w-4" />
                Live Countdown to Event End Date (DB Synced)
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                Ends {new Date(hackathonCampaign.endDateIso).toLocaleDateString()} • UTC
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:gap-3" role="timer" aria-live="off">
              {[
                { label: 'Days', value: countdown.days },
                { label: 'Hours', value: countdown.hours },
                { label: 'Mins', value: countdown.minutes },
                { label: 'Secs', value: countdown.seconds },
              ].map((slot) => (
                <div
                  key={slot.label}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2.5 text-center"
                >
                  <p className="font-display text-xl font-extrabold text-white sm:text-2xl">
                    {String(slot.value).padStart(2, '0')}
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    {slot.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Primary Actions: Like-to-Enter-Prize-Draw & Join Hub + Live Member Count */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void handleLikeDraw()}
              disabled={liking || isLikedByMe}
              className={`flex items-center justify-between rounded-2xl px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isLikedByMe
                  ? 'border border-pink-400/45 bg-pink-500/20 text-pink-100'
                  : 'ig-btn-gradient text-white hover:brightness-110'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Heart className={`h-5 w-5 ${isLikedByMe ? 'fill-pink-400 text-pink-300' : ''}`} />
                <div>
                  <p className="text-xs font-bold">
                    {isLikedByMe ? 'Entered Prize Draw ✓' : liking ? 'Submitting...' : 'Like to Enter Prize Draw'}
                  </p>
                  <p className="text-[10px] opacity-85">1 like per verified user (DB)</p>
                </div>
              </div>
              <span className="rounded-full bg-black/30 px-2.5 py-1 font-mono text-xs font-bold">
                {hackathonCampaign.likesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void toggleJoinCampaignHub()}
              className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isJoinedHub
                  ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
                  : 'border-white/15 bg-white/[0.06] text-white hover:bg-white/15'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-cyan-300" />
                <div>
                  <p className="text-xs font-bold">
                    {isJoinedHub ? 'Joined Arena Hub ✓' : `Join ${hackathonCampaign.hubName}`}
                  </p>
                  <p className="text-[10px] text-slate-300">Live synced hub roster</p>
                </div>
              </div>
              <span className="rounded-full bg-white/10 px-2.5 py-1 font-mono text-xs font-bold text-cyan-200">
                {hackathonCampaign.hubMemberCount} Live
              </span>
            </button>
          </div>

          {/* Copyable Join Link */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] p-2.5">
            <Link2 className="ml-1 h-4 w-4 shrink-0 text-cyan-300" />
            <input
              type="text"
              readOnly
              value={joinUrl}
              aria-label="Shareable hackathon join link"
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 bg-transparent font-mono text-xs text-slate-200 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied Link!' : 'Copy Join Link'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Prize Draw Registry & Server Winner Selection + Connect Request + Hub Members */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Verified Prize Draw & Server Winner Picker */}
        <section
          aria-label="Verified prize draw and winner selection"
          className="glass-3d space-y-4 rounded-3xl border border-white/10 p-5 lg:col-span-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <Award className="h-5 w-5 text-amber-300" />
                Verified Prize Draw & Server Winner
              </h2>
              <p className="text-[11px] text-slate-400">
                One verified student entry stored in DB • Picked server-side with crypto RNG
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleDrawWinner(Boolean(hackathonCampaign.winner))}
              disabled={drawing || hackathonCampaign.likesCount === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {drawing
                  ? 'Picking Server Winner...'
                  : hackathonCampaign.winner
                  ? 'Re-Draw Bonus Winner'
                  : 'Pick Winner (Server Draw)'}
              </span>
            </button>
          </div>

          {hackathonCampaign.winner ? (
            <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase text-slate-950">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Official Server Winner
                </span>
                <span className="font-mono text-[10px] text-emerald-200">
                  {hackathonCampaign.winner.method}
                </span>
              </div>
              <p className="mt-2 font-display text-lg font-bold text-white">
                {hackathonCampaign.winner.fullName}{' '}
                <span className="text-xs font-normal text-emerald-200">
                  (@{hackathonCampaign.winner.handle})
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-100/90">
                Selected from {hackathonCampaign.winner.entryCountAtDraw} verified entrants • Draw ID{' '}
                <span className="font-mono">{hackathonCampaign.winner.drawId}</span>
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-4 text-xs text-slate-300">
              <ShieldCheck className="mb-1 h-4 w-4 text-cyan-300" />
              No winner drawn yet. Sign in as the Buildathon Host or a Campus Admin and click{' '}
              <strong>Pick Winner (Server Draw)</strong> to randomly pick a verified student server-side.
            </div>
          )}

          {/* Live Verified Entrants List */}
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-300">
              Verified Entrants ({hackathonCampaign.likedEntries.length})
            </p>
            <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
              {hackathonCampaign.likedEntries.map((entry) => {
                const col = colleges.find((c) => c.id === entry.collegeId);
                return (
                  <span
                    key={entry.userId}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-200"
                  >
                    <BadgeCheck className="h-3 w-3 text-cyan-400" />
                    <span>{entry.fullName}</span>
                    {col && <span className="font-mono text-[9px] text-slate-400">{col.code}</span>}
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* Connect Request & Live Hub Roster */}
        <section
          aria-label="Connect request and live hub members"
          className="glass-3d space-y-4 rounded-3xl border border-white/10 p-5 lg:col-span-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <UserPlus className="h-5 w-5 text-fuchsia-300" />
              Connect with Builders & Hub Roster
            </h2>
            <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-cyan-200">
              {hackathonCampaign.hubMemberCount} in Hub
            </span>
          </div>

          <form onSubmit={handleConnectSubmit} className="space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="block text-[11px] text-slate-300">
                <span className="mb-1 block font-medium text-slate-400">Select Builder</span>
                <select
                  value={connectTargetId}
                  onChange={(e) => setConnectTargetId(e.target.value)}
                  aria-label="Select peer to send connect request"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  {peerOptions.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.department})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-[11px] text-slate-300">
                <span className="mb-1 block font-medium text-slate-400">Intro Note</span>
                <input
                  type="text"
                  value={connectNote}
                  onChange={(e) => setConnectNote(e.target.value)}
                  placeholder="Quick collab intro..."
                  aria-label="Connect request note"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={sendingConnect || isTargetConnected}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isTargetConnected
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                  : outgoingPending
                  ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-100 hover:bg-rose-500/15 hover:text-rose-200'
                  : 'border-fuchsia-400/40 bg-fuchsia-500/20 text-white hover:bg-fuchsia-500/30'
              }`}
            >
              {isTargetConnected || outgoingPending ? (
                <UserCheck className="h-4 w-4 text-cyan-300" />
              ) : (
                <UserPlus className="h-4 w-4 text-fuchsia-300" />
              )}
              <span>
                {sendingConnect
                  ? 'Updating...'
                  : isTargetConnected
                  ? `Connected with ${targetUser?.fullName || 'Peer'} ✓`
                  : outgoingPending
                  ? `Requested ${targetUser?.fullName || 'Peer'} • Click to Withdraw`
                  : `Send Connect Request to ${targetUser?.fullName || 'Peer'}`}
              </span>
            </button>
          </form>

          {incomingPendingRequests.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">
                Incoming Connect Requests ({incomingPendingRequests.length})
              </p>
              {incomingPendingRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-white">{req.fromName}</p>
                    <p className="truncate text-[11px] text-slate-300">{req.note}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void acceptCampaignConnectRequest(req.fromUserId, req.id)}
                    className="ig-btn-gradient rounded-lg px-3 py-1 text-[11px] font-bold text-white"
                  >
                    Accept Request
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Hub Members Avatar Strip */}
          <div className="space-y-2 border-t border-white/10 pt-3">
            <p className="text-xs font-semibold text-slate-300">
              Active {hackathonCampaign.hubName} Members ({hackathonCampaign.hubMemberCount})
            </p>
            <div className="flex flex-wrap gap-2">
              {hubMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-3 text-[11px] text-slate-200"
                >
                  <SmartImage
                    src={member.avatarUrl}
                    alt={member.fullName}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                  <span>{member.fullName.split(' ')[0]}</span>
                </div>
              ))}
              {hackathonCampaign.hubMemberCount > hubMembers.length && (
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-cyan-300">
                  +{hackathonCampaign.hubMemberCount - hubMembers.length} more verified
                </span>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Team-Up Message Invites with Quick Replies & Typing Indicator */}
      <section
        aria-label="Team-up message invites and quick replies"
        className="glass-3d space-y-4 rounded-3xl border border-white/10 p-5 sm:p-6"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Team-Up Message Invites & Quick Replies
          </h2>
          <p className="text-xs text-slate-400">
            Invite students into your buildathon squad, use one-tap quick replies, and watch live typing status.
          </p>
        </div>

        <TeamInviteBoard />
      </section>
    </div>
  );
};

export default HackathonCampaignView;
