import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MessageSquarePlus, Reply, Send, Sparkles, Users } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import type { CampaignTeamInvite } from '../../types/campus';

const QUICK_REPLIES = [
  "I'm in! Let's team up",
  'Can handle Frontend / 3D UI',
  'I build AI / Backend APIs',
  'Meet at Rathinam Hub at 6 PM',
];

interface TeamInviteBoardProps {
  compact?: boolean;
  onAfterSend?: () => void;
}

export const TeamInviteBoard: React.FC<TeamInviteBoardProps> = ({
  compact = false,
  onAfterSend,
}) => {
  const {
    hackathonCampaign,
    sendCampaignTeamInvite,
    replyToCampaignInvite,
    users,
    currentUser,
  } = useCampus();

  const candidatePeers = users.filter((u) => u.id !== currentUser.id).slice(0, 8);
  const [recipientId, setRecipientId] = useState<string>('usr-all');
  const [roleOffered, setRoleOffered] = useState<string>('Frontend / 3D / AI Teammate');
  const [inviteMessage, setInviteMessage] = useState<string>('');
  const [sendingInvite, setSendingInvite] = useState<boolean>(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [activeTypingLabel, setActiveTypingLabel] = useState<string | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, []);

  const triggerSimulatedPeerTyping = (peerName: string) => {
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    setActiveTypingLabel(`${peerName} is typing a response...`);
    typingTimerRef.current = window.setTimeout(() => {
      setActiveTypingLabel(null);
    }, 1800);
  };

  const selectedRecipientName =
    recipientId === 'usr-all'
      ? 'Open Squad Invite'
      : candidatePeers.find((p) => p.id === recipientId)?.fullName || 'Squad Peer';

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteMessage.trim() || sendingInvite) return;
    setSendingInvite(true);
    const ok = await sendCampaignTeamInvite({
      recipientId,
      recipientName: selectedRecipientName,
      roleOffered: roleOffered.trim() || 'Hackathon Builder',
      message: inviteMessage.trim(),
    });
    setSendingInvite(false);
    if (ok) {
      setInviteMessage('');
      triggerSimulatedPeerTyping(
        recipientId === 'usr-all' ? 'Maya Deshmukh & Hub Peers' : selectedRecipientName
      );
      onAfterSend?.();
    }
  };

  const handleQuickOrCustomReply = async (
    invite: CampaignTeamInvite,
    text: string,
    isQuickReply: boolean
  ) => {
    if (!text.trim()) return;
    const ok = await replyToCampaignInvite(invite.id, text.trim(), isQuickReply);
    if (ok) {
      setReplyDrafts((prev) => ({ ...prev, [invite.id]: '' }));
      triggerSimulatedPeerTyping(invite.senderName);
    }
  };

  const activeDraftTyping =
    inviteMessage.trim().length > 0 ||
    Object.values(replyDrafts).some((v) => v.trim().length > 0);

  const visibleInvites = compact
    ? hackathonCampaign.teamInvites.slice(0, 2)
    : hackathonCampaign.teamInvites;

  return (
    <div className="space-y-4">
      {/* Live Typing Indicator Bar */}
      {(activeDraftTyping || activeTypingLabel) && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-medium text-cyan-200"
        >
          <span className="flex items-center gap-1" aria-hidden="true">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300 [animation-delay:-0.2s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300 [animation-delay:-0.1s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300" />
          </span>
          <span>
            {activeTypingLabel ||
              `${currentUser.fullName.split(' ')[0]} is typing a team-up message...`}
          </span>
        </div>
      )}

      {/* Team-Up Invite Composer */}
      <form
        onSubmit={handleSendInvite}
        className="space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-bold text-white">
            <MessageSquarePlus className="h-4 w-4 text-fuchsia-300" />
            Send Team-Up Message Invite
          </span>
          <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-300">
            {hackathonCampaign.teamInvites.length} active invites
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="block text-[11px] text-slate-300">
            <span className="mb-1 block font-medium text-slate-400">Invite Target</span>
            <select
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              aria-label="Choose team invite recipient"
              className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <option value="usr-all">All Verified Builders (Open Squad)</option>
              {candidatePeers.map((peer) => (
                <option key={peer.id} value={peer.id}>
                  {peer.fullName} ({peer.department})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-[11px] text-slate-300">
            <span className="mb-1 block font-medium text-slate-400">Role Needed</span>
            <input
              type="text"
              value={roleOffered}
              onChange={(e) => setRoleOffered(e.target.value)}
              placeholder="e.g. R3F 3D / Node.js / AI Lead"
              aria-label="Role offered for hackathon squad"
              className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            />
          </label>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={inviteMessage}
            onChange={(e) => setInviteMessage(e.target.value)}
            placeholder="Pitch your hackathon idea & invite teammates..."
            aria-label="Team-up invite message"
            className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950/80 px-3.5 py-2 text-xs text-white placeholder-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          />
          <button
            type="submit"
            disabled={!inviteMessage.trim() || sendingInvite}
            className="ig-btn-gradient inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{sendingInvite ? 'Sending...' : 'Send Invite'}</span>
          </button>
        </div>
      </form>

      {/* Invites List + Quick Replies */}
      <div className="space-y-3">
        {visibleInvites.map((invite) => (
          <motion.div
            key={invite.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-xs font-bold text-white">{invite.senderName}</span>
                <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                  {invite.senderCollege}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/15 px-2 py-0.5 text-[10px] font-semibold text-fuchsia-200">
                  <Users className="h-3 w-3" />
                  To: {invite.recipientName}
                </span>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                {invite.roleOffered}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-slate-200">{invite.message}</p>

            {/* Quick Reply Chips */}
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Quick replies for ${invite.senderName}`}>
              {QUICK_REPLIES.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  onClick={() => void handleQuickOrCustomReply(invite, qr, true)}
                  className="inline-flex items-center gap-1 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-semibold text-cyan-200 transition hover:bg-cyan-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  {qr}
                </button>
              ))}
            </div>

            {/* Existing Replies */}
            {invite.replies && invite.replies.length > 0 && (
              <div className="space-y-1.5 border-l-2 border-cyan-400/35 pl-3">
                {invite.replies.map((rep) => (
                  <div key={rep.id} className="rounded-xl bg-white/[0.04] px-2.5 py-1.5 text-[11px]">
                    <span className="font-bold text-white">{rep.authorName}</span>
                    {rep.isQuickReply && (
                      <span className="ml-1.5 rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[9px] text-cyan-300">
                        QUICK REPLY
                      </span>
                    )}
                    <p className="mt-0.5 text-slate-300">{rep.text}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Custom Reply Form */}
            <div className="flex gap-2">
              <input
                type="text"
                value={replyDrafts[invite.id] || ''}
                onChange={(e) =>
                  setReplyDrafts((prev) => ({ ...prev, [invite.id]: e.target.value }))
                }
                placeholder={`Reply to ${invite.senderName.split(' ')[0]}...`}
                aria-label={`Reply to team invite from ${invite.senderName}`}
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-950/75 px-3 py-1.5 text-[11px] text-white placeholder-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              />
              <button
                type="button"
                disabled={!(replyDrafts[invite.id] || '').trim()}
                onClick={() =>
                  void handleQuickOrCustomReply(invite, replyDrafts[invite.id] || '', false)
                }
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Reply className="h-3 w-3" />
                Reply
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
