import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  BadgeCheck,
  Bookmark,
  Compass,
  Download,
  Edit3,
  ExternalLink,
  EyeOff,
  Flame,
  Globe,
  Hand,
  HeartHandshake,
  KeyRound,
  Lock,
  MapPin,
  MessageCircle,
  Radar,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { changePasswordApi } from '../../lib/api';
import type { SnapVisibilityMode } from '../../types/campus';
import { HolographicIdCard3D } from '../ui/HolographicIdCard3D';
import { SmartImage } from '../ui/SmartImage';
import { Tilt3DCard } from '../ui/Tilt3DCard';

const SNAP_ZONES = [
  { name: 'Innovation Center & AI Lab', xPct: 54, yPct: 44 },
  { name: 'Central 24x7 Library', xPct: 28, yPct: 52 },
  { name: 'Main Auditorium & Quad', xPct: 48, yPct: 74 },
  { name: 'Campus Café & Makerspace', xPct: 74, yPct: 32 },
  { name: 'Sports & Wellness Arena', xPct: 20, yPct: 26 },
];

const QUICK_MOODS = [
  'Building Project 🚀',
  'Library Focus 📚',
  'Coffee Break ☕',
  'Open to Study 🤝',
  'Hackathon Prep ⚡',
];

export const ProfileView: React.FC = () => {
  const {
    authToken,
    isSignedOut,
    signOut,
    currentUser,
    setActiveTab,
    activeCollege,
    colleges,
    users,
    posts,
    connectedUserIds,
    toggleConnectUser,
    friendIds,
    toggleFriendUser,
    nearbyPresences,
    updateMySnapPresence,
    sendMeetupWave,
    openDirectChatWithUser,
    updateMyPrivacy,
    updateMyProfile,
    exportMyData,
    resetLocalWorkspace,
    switchAccountFlow,
    showToast,
  } = useCampus();

  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(currentUser.bio);
  const [skillsDraft, setSkillsDraft] = useState(currentUser.skills.join(', '));

  useEffect(() => {
    setBioDraft(currentUser.bio);
    setSkillsDraft(currentUser.skills.join(', '));
  }, [currentUser.id, currentUser.bio, currentUser.skills]);
  const [currentPassInput, setCurrentPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    return () => {
      setCurrentPassInput('');
      setNewPassInput('');
    };
  }, []);
  const [galleryTab, setGalleryTab] = useState<
    'posts' | 'projects' | 'saved' | 'network' | 'snap_radar'
  >('snap_radar');

  // Snap Radar controls
  const myPresence = nearbyPresences.find((p) => p.userId === currentUser.id);
  const [snapMode, setSnapMode] = useState<SnapVisibilityMode>(
    myPresence?.visibilityScope || 'same_college_nearby'
  );
  const [snapZone, setSnapZone] = useState(SNAP_ZONES[0]);
  const [snapMood, setSnapMood] = useState(myPresence?.moodStatus || QUICK_MOODS[0]);
  const [snapDuration, setSnapDuration] = useState(60);
  const [focusedPinUserId, setFocusedPinUserId] = useState<string | null>(null);

  const myPosts = posts.filter((p) => p.authorId === currentUser.id);
  const savedPosts = posts.filter((p) => p.savedByMe);

  const myConnections = users.filter(
    (u) => u.id !== currentUser.id && connectedUserIds.includes(u.id)
  );
  const myFriends = users.filter(
    (u) => u.id !== currentUser.id && friendIds.includes(u.id)
  );

  // Same-college students available nearby (excluding self)
  const sameCollegeNearby = nearbyPresences
    .filter((p) => p.userId !== currentUser.id && p.collegeId === currentUser.collegeId)
    .map((presence) => {
      const user = users.find((u) => u.id === presence.userId);
      return user ? { presence, user } : null;
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  // Opted-in approximate locations of connections & close friends
  const connectionPresences = nearbyPresences
    .filter(
      (p) =>
        p.userId !== currentUser.id &&
        (connectedUserIds.includes(p.userId) || friendIds.includes(p.userId))
    )
    .map((presence) => {
      const user = users.find((u) => u.id === presence.userId);
      const col = user ? colleges.find((c) => c.id === user.collegeId) : null;
      return user ? { presence, user, col } : null;
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  // Pins visible on the Snap Map (own pin + friends + same-college opted-in peers)
  const mapPins = nearbyPresences
    .filter((p) => {
      if (p.userId === currentUser.id) return snapMode !== 'ghost';
      if (p.collegeId === currentUser.collegeId && p.visibilityScope === 'same_college_nearby') return true;
      return friendIds.includes(p.userId) || connectedUserIds.includes(p.userId);
    })
    .map((presence) => {
      const user = users.find((u) => u.id === presence.userId);
      return user ? { presence, user } : null;
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateMyProfile({
      bio: bioDraft.trim(),
      skills: skillsDraft
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setEditingBio(false);
  };

  const applySnapUpdate = (nextMode: SnapVisibilityMode, nextZone = snapZone, nextMood = snapMood) => {
    setSnapMode(nextMode);
    updateMySnapPresence({
      approxZone: nextZone.name,
      xPct: nextZone.xPct,
      yPct: nextZone.yPct,
      moodStatus: nextMood,
      visibilityScope: nextMode,
      durationMinutes: snapDuration,
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* 3D Hero Identity Card */}
      <Tilt3DCard intensity={3} className="glass-3d overflow-hidden p-0">
        <div className={`h-36 w-full bg-gradient-to-r ${currentUser.coverGradient}`} />
        <div className="px-6 pb-6">
          <div className="-mt-14 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex items-end gap-4">
              <div className="ig-story-ring rounded-full p-[3px] shadow-2xl">
                <SmartImage
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  className="h-24 w-24 rounded-full object-cover ring-4 ring-[#0b0f1e]"
                />
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-extrabold text-white">
                    {currentUser.fullName}
                  </h1>
                  {currentUser.verified && <BadgeCheck className="h-5 w-5 text-cyan-400" />}
                  <span className="rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-fuchsia-300">
                    {currentUser.role.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  @{currentUser.handle} • {activeCollege.name} • {currentUser.department}{' '}
                  {currentUser.academicYear ? `• ${currentUser.academicYear}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setEditingBio((v) => !v)}
                className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Profile
              </button>
              <button
                type="button"
                onClick={() => switchAccountFlow('/profile')}
                className="ig-btn-gradient rounded-2xl px-4 py-2 text-xs font-semibold text-white"
              >
                Switch Role / Account
              </button>
              <button
                type="button"
                onClick={signOut}
                className="rounded-2xl border border-rose-500/35 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Sign Out
              </button>
            </div>
          </div>

          {editingBio ? (
            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3 rounded-2xl bg-white/[0.04] p-4">
              <textarea
                rows={2}
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
              />
              <input
                value={skillsDraft}
                onChange={(e) => setSkillsDraft(e.target.value)}
                placeholder="Skills (comma separated)"
                className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
              />
              <button type="submit" className="ig-btn-gradient rounded-xl px-5 py-2 text-xs font-semibold text-white">
                Save Changes
              </button>
            </form>
          ) : (
            <div className="mt-4 space-y-3">
              <p className="text-sm text-slate-200">{currentUser.bio}</p>
              <div className="flex flex-wrap gap-1.5">
                {currentUser.skills.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-full bg-white/[0.07] px-3 py-1 text-xs font-semibold text-cyan-200"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 5-Column Profile Stats: Posts, Followers, Connections, Close Friends, Level */}
          <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-white/[0.04] p-3 text-center sm:grid-cols-5">
            <button onClick={() => setGalleryTab('posts')} className="rounded-xl py-1 hover:bg-white/5">
              <p className="text-base font-extrabold text-white">{myPosts.length}</p>
              <p className="text-[11px] text-slate-400">Posts</p>
            </button>
            <div className="py-1">
              <p className="text-base font-extrabold text-white">{currentUser.followersCount}</p>
              <p className="text-[11px] text-slate-400">Followers</p>
            </div>
            <button onClick={() => setGalleryTab('network')} className="rounded-xl py-1 hover:bg-white/5">
              <p className="text-base font-extrabold text-cyan-300">{connectedUserIds.length}</p>
              <p className="text-[11px] text-slate-400">Connections</p>
            </button>
            <button onClick={() => setGalleryTab('snap_radar')} className="rounded-xl py-1 hover:bg-white/5">
              <p className="text-base font-extrabold text-fuchsia-300">{friendIds.length}</p>
              <p className="text-[11px] text-slate-400">Close Friends</p>
            </button>
            <div className="col-span-2 py-1 sm:col-span-1">
              <p className="text-base font-extrabold text-amber-300">Lvl {currentUser.level}</p>
              <p className="text-[11px] text-slate-400">{currentUser.xp} XP</p>
            </div>
          </div>
        </div>
      </Tilt3DCard>

      {/* Main Split: 3D Campus Pass + Privacy Controls + Campus Snap Radar / Network / Gallery */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive 3D Student Pass & Privacy Controls */}
        <div className="space-y-5 lg:col-span-4">
          <HolographicIdCard3D
            user={currentUser}
            college={activeCollege}
            connectionsCount={connectedUserIds.length}
          />
          <div className="glass-3d h-fit space-y-3 rounded-3xl p-5">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <Lock className="h-4 w-4 text-emerald-400" />
            Privacy & Consent Controls
          </h3>
          <p className="text-xs text-slate-400">
            Control profile visibility and Snap Radar sharing. Precise GPS is never shown publicly.
          </p>

          {[
            { key: 'allowCrossCollegeConnect', label: 'Allow Cross-College Discovery' },
            { key: 'showProjectsPublicly', label: 'Show Projects & Achievements' },
            { key: 'showEmail', label: 'Show Institutional Email' },
            { key: 'showLocation', label: 'Allow Opt-In Campus Snap Radar' },
          ].map((item) => {
            const k = item.key as keyof typeof currentUser.privacy;
            const checked = currentUser.privacy[k];
            return (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-200"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => updateMyPrivacy({ [k]: e.target.checked })}
                  className="h-4 w-4 accent-fuchsia-500"
                />
              </label>
            );
          })}

          {currentUser.certifications.length > 0 && (
            <div className="pt-2">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Shield className="h-3.5 w-3.5" /> Verified Certifications
              </p>
              <div className="space-y-1.5">
                {currentUser.certifications.map((cert) => (
                  <div key={cert} className="rounded-xl bg-white/[0.04] px-3 py-2 text-xs text-slate-200">
                    {cert}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2 border-t border-white/10 pt-3">
            <p className="flex items-center gap-1.5 text-xs font-bold text-white">
              <KeyRound className="h-3.5 w-3.5 text-amber-300" /> Change Account Password
            </p>
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassInput}
              onChange={(e) => setCurrentPassInput(e.target.value)}
              placeholder="Current password"
              aria-label="Current account password"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <input
              type="password"
              autoComplete="new-password"
              value={newPassInput}
              onChange={(e) => setNewPassInput(e.target.value)}
              placeholder="New password (8+ chars, upper, lower, number)"
              aria-label="New account password"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              disabled={changingPass || isSignedOut || newPassInput.length < 8}
              onClick={async () => {
                const curPw = currentPassInput;
                const nextPw = newPassInput;
                setCurrentPassInput('');
                setNewPassInput('');
                if (isSignedOut) {
                  showToast('Sign in with your account to update password.');
                  return;
                }
                setChangingPass(true);
                const res = await changePasswordApi(authToken, curPw, nextPw);
                setChangingPass(false);
                if (!res.ok) {
                  showToast(res.error || 'Could not update password');
                  return;
                }
                showToast('Password updated securely in vault!');
              }}
              className="w-full rounded-xl bg-amber-500/20 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/30 disabled:opacity-40"
            >
              {changingPass ? 'Updating Password...' : 'Update Password'}
            </button>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-3">
            <button
              onClick={exportMyData}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
            >
              <Download className="h-3.5 w-3.5" />
              Export My Data (JSON)
            </button>
            <button
              onClick={resetLocalWorkspace}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Local Cache / Account Data
            </button>
          </div>
          </div>
        </div>

        {/* Right: Snap Radar, Friends & Connections, Posts, Projects, Saved */}
        <div className="glass-3d rounded-3xl p-5 lg:col-span-8">
          <div className="mb-5 flex flex-wrap gap-2 border-b border-white/10 pb-3">
            {[
              { id: 'snap_radar', label: `Campus Snap Radar (${sameCollegeNearby.length} Near)`, icon: Radar },
              { id: 'network', label: `Friends & Connections (${connectedUserIds.length})`, icon: Users },
              { id: 'posts', label: `Posts (${myPosts.length})`, icon: Sparkles },
              { id: 'projects', label: `Projects (${currentUser.projects.length})`, icon: Award },
              { id: 'saved', label: `Saved (${savedPosts.length})`, icon: Bookmark },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setGalleryTab(t.id as typeof galleryTab)}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    galleryTab === t.id ? 'ig-btn-gradient text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* TAB: CAMPUS SNAP RADAR (Friend Tracker + Same-College Nearby + Approx Connections) */}
          {galleryTab === 'snap_radar' && (
            <div className="space-y-6">
              {/* Visibility & Mood Control Bar */}
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="flex items-center gap-2 font-display text-sm font-bold text-white">
                      <Compass className="h-4 w-4 text-cyan-400" />
                      Snap Campus Radar • {activeCollege.shortName}
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Share your approximate campus zone with Close Friends or same-college peers, or switch to Ghost Mode anytime.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('world_map')}
                    className="ig-btn-gradient flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold text-white"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Open Full World Snap Map
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'ghost', label: 'Ghost Mode', icon: EyeOff },
                      { id: 'friends_only', label: 'Friends Only', icon: HeartHandshake },
                      { id: 'same_college_nearby', label: 'Same College Nearby', icon: Radar },
                    ].map((m) => {
                      const Icon = m.icon;
                      const active = snapMode === m.id;
                      return (
                        <button
                          key={m.id}
                          onClick={() => applySnapUpdate(m.id as SnapVisibilityMode)}
                          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                            active
                              ? m.id === 'ghost'
                                ? 'bg-slate-700 text-white ring-1 ring-white/30'
                                : 'ig-btn-gradient text-white'
                              : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          <Icon className="h-3 w-3" />
                          {m.label}
                        </button>
                      );
                    })}
                  </div>

                {snapMode !== 'ghost' && (
                  <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3">
                    <select
                      aria-label="Snap Radar approximate zone"
                      value={snapZone.name}
                      onChange={(e) => {
                        const found = SNAP_ZONES.find((z) => z.name === e.target.value) || SNAP_ZONES[0];
                        setSnapZone(found);
                        applySnapUpdate(snapMode, found, snapMood);
                      }}
                      className="min-w-0 truncate rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
                    >
                      {SNAP_ZONES.map((z) => (
                        <option key={z.name} value={z.name}>
                          Zone: {z.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Snap Radar study mood"
                      value={snapMood}
                      onChange={(e) => {
                        setSnapMood(e.target.value);
                        applySnapUpdate(snapMode, snapZone, e.target.value);
                      }}
                      className="min-w-0 truncate rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
                    >
                      {QUICK_MOODS.map((mood) => (
                        <option key={mood} value={mood}>
                          Mood: {mood}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Snap Radar auto-expire duration"
                      value={snapDuration}
                      onChange={(e) => setSnapDuration(Number(e.target.value))}
                      className="min-w-0 truncate rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
                    >
                      <option value={30}>Auto-expire: 30m</option>
                      <option value={60}>Auto-expire: 1h</option>
                      <option value={120}>Auto-expire: 2h</option>
                    </select>
                  </div>
                )}
              </div>

              {/* 3D Interactive Snap Campus Map */}
              <div className="relative h-80 w-full overflow-hidden rounded-3xl border border-white/15 bg-[radial-gradient(circle_at_35%_35%,rgba(168,85,247,0.18),rgba(8,12,26,0.96))]">
                {/* Campus Map Grid */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.18) 1px, transparent 1px)',
                    backgroundSize: '40px 40px',
                  }}
                />

                {/* Campus Hotspot Heatmap Glows */}
                <div className="pointer-events-none absolute left-[48%] top-[36%] h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuchsia-500/20 blur-2xl" />
                <div className="pointer-events-none absolute left-[28%] top-[52%] h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/20 blur-2xl" />

                {/* Top Map Legend */}
                <div className="absolute left-3 top-3 z-20 flex flex-wrap gap-1.5">
                  <span className="flex items-center gap-1 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[10px] font-bold text-cyan-300 backdrop-blur-md">
                    <Flame className="h-3 w-3 text-amber-400" />
                    {activeCollege.shortName} Live Campus Map
                  </span>
                  <span className="rounded-full bg-black/60 px-2.5 py-1 text-[10px] text-slate-300 backdrop-blur-md">
                    Approx. Zones Only
                  </span>
                </div>

                {/* Zone Labels */}
                {SNAP_ZONES.map((z) => (
                  <span
                    key={z.name}
                    style={{ left: `${z.xPct}%`, top: `${z.yPct}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 translate-y-6 rounded-full bg-slate-950/80 px-2 py-0.5 text-[9px] font-medium text-slate-400"
                  >
                    {z.name.split('&')[0].trim()}
                  </span>
                ))}

                {/* Floating Snap-Style Avatar Pins */}
                {mapPins.map(({ presence, user }) => {
                  const isMe = user.id === currentUser.id;
                  const isFriend = friendIds.includes(user.id);
                  const isFocused = focusedPinUserId === user.id;
                  return (
                    <motion.button
                      key={user.id}
                      whileHover={{ scale: 1.12, y: -3 }}
                      onClick={() => setFocusedPinUserId(isFocused ? null : user.id)}
                      style={{ left: `${presence.xPct}%`, top: `${presence.yPct}%` }}
                      className="group absolute z-10 -translate-x-1/2 -translate-y-1/2"
                    >
                      {/* Mood Speech Bubble */}
                      <div className="mb-1 whitespace-nowrap rounded-full border border-white/20 bg-slate-950/90 px-2 py-0.5 text-[9px] font-semibold text-white shadow-lg">
                        {isMe ? 'You' : user.fullName.split(' ')[0]} • {presence.moodStatus}
                      </div>
                      <div
                        className={`mx-auto h-10 w-10 rounded-full p-[2px] shadow-xl ${
                          isMe
                            ? 'bg-gradient-to-tr from-cyan-400 to-emerald-400'
                            : isFriend
                            ? 'ig-story-ring'
                            : 'bg-gradient-to-tr from-indigo-400 to-violet-500'
                        }`}
                      >
                        <SmartImage
                          src={user.avatarUrl}
                          alt={user.fullName}
                          className="h-full w-full rounded-full object-cover ring-2 ring-[#090d1a]"
                        />
                      </div>
                    </motion.button>
                  );
                })}

                {/* Focused Pin Detail Card */}
                {focusedPinUserId && (() => {
                  const item = mapPins.find((p) => p.user.id === focusedPinUserId);
                  if (!item) return null;
                  const { presence, user } = item;
                  return (
                    <div className="absolute bottom-3 left-3 right-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/20 bg-slate-950/95 p-3 backdrop-blur-xl">
                      <div className="flex items-center gap-3">
                        <SmartImage
                          src={user.avatarUrl}
                          alt={user.fullName}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                        <div>
                          <p className="text-xs font-bold text-white">
                            {user.fullName}{' '}
                            <span className="text-[10px] font-normal text-cyan-300">
                              • {user.department} {user.academicYear || ''}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-300">
                            <MapPin className="mr-1 inline h-3 w-3 text-fuchsia-400" />
                            {presence.approxZone}
                            {presence.approxDistanceMeters > 0
                              ? ` (~${presence.approxDistanceMeters}m away)`
                              : ''}{' '}
                            • {presence.expiresAtLabel}
                          </p>
                        </div>
                      </div>
                      {user.id !== currentUser.id && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => sendMeetupWave(user.id)}
                            className="ig-btn-gradient flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <Hand className="h-3.5 w-3.5" /> Wave 👋
                          </button>
                          <button
                            onClick={() => openDirectChatWithUser(user.id)}
                            className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Chat
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Same-College Students Available Near You (Name, Dept, Year + Distance) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-2 font-display text-sm font-bold text-white">
                    <MapPin className="h-4 w-4 text-fuchsia-400" />
                    Same-College Students Available Near You ({activeCollege.shortName})
                  </h4>
                  <span className="text-[11px] text-slate-400">Name • Dept • Year • Approx. Zone</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {sameCollegeNearby.map(({ presence, user }) => {
                    const isFriend = friendIds.includes(user.id);
                    const isConnected = connectedUserIds.includes(user.id);
                    return (
                      <div
                        key={user.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="ig-story-ring rounded-full p-[2px]">
                              <SmartImage
                                src={user.avatarUrl}
                                alt={user.fullName}
                                className="h-11 w-11 rounded-full object-cover"
                              />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-bold text-white">{user.fullName}</span>
                                <BadgeCheck className="h-3.5 w-3.5 text-cyan-400" />
                              </div>
                              <p className="text-xs font-medium text-cyan-300">
                                {user.department} • {user.academicYear || 'Student'}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                ~{presence.approxDistanceMeters}m away • {presence.approxZone}
                              </p>
                            </div>
                          </div>
                          {isFriend && (
                            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                              Friend
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between rounded-xl bg-black/25 px-3 py-1.5 text-[11px] text-slate-200">
                          <span>{presence.moodStatus}</span>
                          <span className="text-[10px] text-slate-400">{presence.updatedAt}</span>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => sendMeetupWave(user.id)}
                            className="ig-btn-gradient flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-semibold text-white"
                          >
                            <Hand className="h-3.5 w-3.5" /> Wave / Meet
                          </button>
                          <button
                            onClick={() => openDirectChatWithUser(user.id)}
                            className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/15"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> Chat
                          </button>
                          {!isConnected && (
                            <button
                              onClick={() => toggleConnectUser(user.id)}
                              className="rounded-xl border border-cyan-400/30 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-300"
                            >
                              Connect
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Approximate Location of Connections (Across Colleges) */}
              <div className="space-y-2.5 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-white">
                    Approximate Location of Connections ({connectionPresences.length})
                  </h4>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    Approx. Area Only
                  </span>
                </div>

                <div className="space-y-2">
                  {connectionPresences.map(({ presence, user, col }) => (
                    <div
                      key={user.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <SmartImage
                          src={user.avatarUrl}
                          alt={user.fullName}
                          className="h-9 w-9 rounded-full object-cover"
                        />
                        <div>
                          <p className="font-bold text-white">
                            {user.fullName}{' '}
                            <span className="text-[11px] font-normal text-slate-400">
                              • {col?.shortName} • {user.department} {user.academicYear || ''}
                            </span>
                          </p>
                          <p className="text-[11px] text-cyan-300">
                            {presence.approxZone} • {presence.approxCity}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setFocusedPinUserId(user.id)}
                          className="rounded-xl bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                        >
                          Locate on Map
                        </button>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            presence.googleMapsQuery || `${presence.approxCity}, India`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20"
                        >
                          <ExternalLink className="h-3 w-3" /> Google Maps
                        </a>
                        <button
                          onClick={() => toggleFriendUser(user.id)}
                          className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold ${
                            friendIds.includes(user.id)
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-white/5 text-slate-400 hover:text-white'
                          }`}
                        >
                          <Star className="mr-1 inline h-3 w-3" />
                          {friendIds.includes(user.id) ? 'Friend' : 'Add Friend'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: FRIENDS & CONNECTIONS LIST */}
          {galleryTab === 'network' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/10 p-4">
                  <p className="text-xs text-cyan-300">Total Connections</p>
                  <p className="text-2xl font-extrabold text-white">{myConnections.length}</p>
                </div>
                <div className="rounded-2xl border border-fuchsia-500/25 bg-fuchsia-500/10 p-4">
                  <p className="text-xs text-fuchsia-300">Close Friends (Snap Trackable)</p>
                  <p className="text-2xl font-extrabold text-white">{myFriends.length}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                {myConnections.map((peer) => {
                  const col = colleges.find((c) => c.id === peer.collegeId);
                  const isFriend = friendIds.includes(peer.id);
                  const peerPresence = nearbyPresences.find((p) => p.userId === peer.id);
                  return (
                    <div
                      key={peer.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <SmartImage
                          src={peer.avatarUrl}
                          alt={peer.fullName}
                          className="h-11 w-11 rounded-full object-cover"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-white">{peer.fullName}</span>
                            {peer.verified && <BadgeCheck className="h-4 w-4 text-cyan-400" />}
                          </div>
                          <p className="text-xs text-slate-400">
                            {col?.shortName} • {peer.department} {peer.academicYear ? `• ${peer.academicYear}` : ''}
                          </p>
                          {peerPresence && (
                            <p className="text-[11px] text-emerald-300">
                              <MapPin className="mr-1 inline h-3 w-3" />
                              {peerPresence.approxZone}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => toggleFriendUser(peer.id)}
                          className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                            isFriend
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/15'
                          }`}
                        >
                          <Star className={`h-3.5 w-3.5 ${isFriend ? 'fill-amber-300' : ''}`} />
                          {isFriend ? 'Close Friend' : 'Add Friend'}
                        </button>
                        <button
                          onClick={() => openDirectChatWithUser(peer.id)}
                          className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
                        >
                          Message
                        </button>
                        <button
                          onClick={() => toggleConnectUser(peer.id)}
                          className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
                        >
                          <UserCheck className="mr-1 inline h-3.5 w-3.5" />
                          Connected
                        </button>
                      </div>
                    </div>
                  );
                })}
                {myConnections.length === 0 && (
                  <p className="py-8 text-center text-xs text-slate-400">
                    No connections yet — explore the Connect tab to meet peers across colleges!
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB: PROJECTS */}
          {galleryTab === 'projects' && (
            <div className="space-y-3">
              {currentUser.projects.length === 0 ? (
                <p className="text-xs text-slate-400">No projects added yet.</p>
              ) : (
                currentUser.projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-display text-sm font-bold text-white">{proj.title}</h4>
                      {proj.badge && (
                        <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                          {proj.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{proj.summary}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {proj.techStack.map((tech) => (
                        <span key={tech} className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-cyan-300">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB: POSTS / SAVED */}
          {(galleryTab === 'posts' || galleryTab === 'saved') && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {(galleryTab === 'posts' ? myPosts : savedPosts).map((p) => (
                <div
                  key={p.id}
                  className="group relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-slate-900"
                >
                  <SmartImage
                    src={p.mediaUrl}
                    alt={p.projectTitle || p.caption}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-transparent to-transparent p-3 opacity-0 transition group-hover:opacity-100">
                    <p className="line-clamp-2 text-[11px] font-semibold text-white">
                      {p.projectTitle || p.caption}
                    </p>
                    <span className="mt-1 text-[10px] text-pink-300">♥ {p.likes}</span>
                  </div>
                </div>
              ))}
              {(galleryTab === 'posts' ? myPosts : savedPosts).length === 0 && (
                <p className="col-span-full py-10 text-center text-xs text-slate-400">
                  Nothing here yet — create or bookmark posts from the Feed!
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
