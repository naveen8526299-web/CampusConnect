import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  Clock,
  Copy,
  Heart,
  Link2,
  MessageSquare,
  Sparkles,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { computeEventCountdown } from '../../lib/countdown';
import { HackathonToyStage } from './HackathonToyStage';
import { TeamInviteBoard } from './TeamInviteBoard';

export async function copyJoinLinkSafely(url: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = url;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const HackathonPosterCard: React.FC = () => {
  const {
    hackathonCampaign,
    currentUser,
    connectedUserIds,
    enterCampaignPrizeDraw,
    drawCampaignWinner,
    toggleJoinCampaignHub,
    sendCampaignConnectRequest,
    withdrawCampaignConnectRequest,
    setActiveTab,
    showToast,
  } = useCampus();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [liking, setLiking] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [invitesOpen, setInvitesOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = computeEventCountdown(hackathonCampaign.endDateIso, nowMs);
  const isJoinedHub =
    hackathonCampaign.joinedHubByMe || hackathonCampaign.hubMemberIds.includes(currentUser.id);
  const isLikedByMe =
    hackathonCampaign.likedByMe ||
    hackathonCampaign.likedEntries.some((entry) => entry.userId === currentUser.id);

  // Target co-lead Maya when signed in as host Aarav so Connect always targets another student
  const connectTargetId =
    currentUser.id === hackathonCampaign.hostUserId ? 'usr-maya' : hackathonCampaign.hostUserId;
  const connectTargetName =
    currentUser.id === hackathonCampaign.hostUserId ? 'Maya Deshmukh' : hackathonCampaign.hostName;
  const isTargetConnected = connectedUserIds.includes(connectTargetId);
  const pendingConnectRequest = hackathonCampaign.connectRequests.find(
    (r) => r.fromUserId === currentUser.id && r.targetUserId === connectTargetId && r.status === 'pending'
  );
  const hasConnectRequest = Boolean(pendingConnectRequest);

  const joinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/hackathon?invite=${encodeURIComponent(hackathonCampaign.id)}`
      : `https://campusverse-five.vercel.app/hackathon?invite=${encodeURIComponent(hackathonCampaign.id)}`;

  const handleCopyLink = async () => {
    const ok = await copyJoinLinkSafely(joinUrl);
    if (ok) {
      setCopiedLink(true);
      showToast('Hackathon join link copied to clipboard!');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } else {
      showToast(joinUrl);
    }
  };

  const handleLikeDraw = async () => {
    if (liking) return;
    setLiking(true);
    await enterCampaignPrizeDraw();
    setLiking(false);
  };

  const handleDrawWinner = async () => {
    if (drawing) return;
    setDrawing(true);
    await drawCampaignWinner(false);
    setDrawing(false);
  };

  return (
    <section
      aria-label="Featured Hackathon Poster"
      className="glass-3d relative overflow-hidden rounded-3xl border border-cyan-400/25 p-4 sm:p-5"
    >
      {/* Hackathon Alert Banner */}
      <div
        role="status"
        className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 via-rose-500/10 to-cyan-500/15 px-3.5 py-2.5 text-xs"
      >
        <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
            <AlertTriangle className="h-3 w-3" />
            Hackathon alert
          </span>
          <p className="font-semibold leading-snug text-amber-100">{hackathonCampaign.alertBanner}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-bold text-cyan-200">
          <Clock className="h-3.5 w-3.5 text-cyan-300" />
          <span>{countdown.label}</span>
        </div>
      </div>

      {/* Main Split: Interactive R3F 3D Toy Character + Campaign Poster Actions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <HackathonToyStage
            compact
            onCelebrate={() => showToast('Buildathon Toy Student celebrating!')}
          />
        </div>

        <div className="flex flex-col justify-between space-y-3.5 lg:col-span-7">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-400/35 bg-fuchsia-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-fuchsia-200">
                <Trophy className="h-3 w-3 text-amber-300" />
                {hackathonCampaign.prizePool}
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] text-slate-300">
                {hackathonCampaign.location}
              </span>
            </div>

            <h2 className="font-display text-xl font-extrabold leading-tight text-white sm:text-2xl">
              Build. Team up. <span className="ig-gradient-text">Win the prize.</span>
            </h2>
            <p className="text-xs leading-relaxed text-slate-300">
              48 hours, Coimbatore campuses, one stage ({hackathonCampaign.title}). Form a squad, ship a project, like once as a verified student for the server prize draw, and connect with {connectTargetName}.
            </p>
          </div>

          {/* Live Server Winner Banner (when picked server-side) */}
          {hackathonCampaign.winner && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2 text-xs text-emerald-100">
              <span className="flex items-center gap-2 font-semibold">
                <Award className="h-4 w-4 text-amber-300" />
                Server Draw Winner: <strong className="text-white">{hackathonCampaign.winner.fullName}</strong> (@
                {hackathonCampaign.winner.handle})
              </span>
              <span className="font-mono text-[10px] text-emerald-300">
                Draw #{hackathonCampaign.winner.drawId}
              </span>
            </div>
          )}

          {/* Action Buttons Row */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleLikeDraw()}
              disabled={liking || isLikedByMe}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isLikedByMe
                  ? 'border border-pink-400/40 bg-pink-500/20 text-pink-200'
                  : 'ig-btn-gradient text-white hover:brightness-110'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isLikedByMe ? 'fill-pink-400 text-pink-300' : ''}`} />
              <span>
                {isLikedByMe ? 'Entered Draw' : liking ? 'Entering...' : 'Like to Enter Draw'}
              </span>
              <span className="rounded-full bg-black/30 px-1.5 py-0.5 font-mono text-[10px]">
                {hackathonCampaign.likesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void toggleJoinCampaignHub()}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isJoinedHub
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-white/15 bg-white/[0.06] text-white hover:bg-white/15'
              }`}
            >
              <Users className="h-3.5 w-3.5 text-cyan-300" />
              <span>{isJoinedHub ? 'Joined Hub' : 'Join Hub'}</span>
              <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
                {hackathonCampaign.hubMemberCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (isTargetConnected) {
                  setActiveTab('hackathon');
                } else if (hasConnectRequest) {
                  void withdrawCampaignConnectRequest(connectTargetId);
                } else {
                  void sendCampaignConnectRequest(
                    connectTargetId,
                    `Hi ${connectTargetName.split(' ')[0]}, excited to build together at ${hackathonCampaign.title}!`
                  );
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isTargetConnected
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : hasConnectRequest
                  ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-rose-500/15 hover:text-rose-200'
                  : 'border-white/15 bg-white/[0.06] text-slate-200 hover:bg-white/15'
              }`}
            >
              {isTargetConnected || hasConnectRequest ? (
                <UserCheck className="h-3.5 w-3.5 text-cyan-300" />
              ) : (
                <UserPlus className="h-3.5 w-3.5 text-fuchsia-300" />
              )}
              <span>
                {isTargetConnected
                  ? `Connected • ${connectTargetName.split(' ')[0]}`
                  : hasConnectRequest
                  ? 'Requested • Withdraw'
                  : `Connect ${connectTargetName.split(' ')[0]}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setInvitesOpen((v) => !v)}
              aria-expanded={invitesOpen}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <MessageSquare className="h-3.5 w-3.5 text-fuchsia-300" />
              <span>Team Invites ({hackathonCampaign.teamInvites.length})</span>
            </button>

            {!hackathonCampaign.winner && (
              <button
                type="button"
                onClick={() => void handleDrawWinner()}
                disabled={drawing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{drawing ? 'Picking...' : 'Draw Winner'}</span>
              </button>
            )}
          </div>

          {/* Copyable Join Link + Open /hackathon CTA */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <Link2 className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
            <input
              type="text"
              readOnly
              value={joinUrl}
              aria-label="Copyable hackathon join link"
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-slate-300 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {copiedLink ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
              <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('hackathon')}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <span>Open Hackathon</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Inline Team-Up Invites & Quick Replies Drawer */}
      {invitesOpen && (
        <div className="mt-4 border-t border-white/10 pt-4">
          <TeamInviteBoard compact />
        </div>
      )}
    </section>
  );
};
