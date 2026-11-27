import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  Compass,
  EyeOff,
  Flame,
  Globe,
  Hand,
  HeartHandshake,
  Layers,
  MapPin,
  Maximize2,
  MessageCircle,
  Minus,
  Plus,
  Radar,
  Search,
  Star,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import type { SnapVisibilityMode } from '../../types/campus';
import { SmartImage } from '../ui/SmartImage';

interface RegionPreset {
  id: string;
  label: string;
  zoom: number;
  centerX: number; // 0..100 world pct
  centerY: number; // 0..100 world pct
}

const REGION_PRESETS: RegionPreset[] = [
  { id: 'world', label: 'World View', zoom: 1, centerX: 50, centerY: 45 },
  { id: 'india', label: 'India Campuses', zoom: 3.4, centerX: 71.5, centerY: 41.5 },
  { id: 'col-horizon', label: 'Horizon • Bengaluru', zoom: 6.2, centerX: 71.5, centerY: 42.8 },
  { id: 'col-aurora', label: 'Aurora • Pune', zoom: 6.2, centerX: 69.8, centerY: 39.5 },
  { id: 'col-nexus', label: 'Nexus • Hyderabad', zoom: 6.2, centerX: 72.4, centerY: 39.8 },
  { id: 'col-apex', label: 'Apex • Chennai', zoom: 6.2, centerX: 73.1, centerY: 42.9 },
];

export const WorldSnapMapView: React.FC = () => {
  const {
    users,
    colleges,
    currentUser,
    activeCollege,
    connectedUserIds,
    toggleConnectUser,
    friendIds,
    toggleFriendUser,
    nearbyPresences,
    updateMySnapPresence,
    sendMeetupWave,
    openDirectChatWithUser,
  } = useCampus();

  const [zoom, setZoom] = useState<number>(3.4);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: -21.5, y: 8.5 });
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'same_college' | 'friends' | 'hack_ready'>('all');
  const [selectedUserId, setSelectedUserId] = useState<string | null>('usr-ananya');
  const [showListDrawer, setShowListDrawer] = useState(true);

  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const myPresence = nearbyPresences.find((p) => p.userId === currentUser.id);
  const isGhostMode = !myPresence || myPresence.visibilityScope === 'ghost';

  const flyTo = (centerX: number, centerY: number, targetZoom: number) => {
    setZoom(targetZoom);
    // Keep target point centered: offset in % relative to 50,50
    setPan({
      x: 50 - centerX,
      y: 50 - centerY,
    });
  };

  const handleRegionClick = (preset: RegionPreset) => {
    flyTo(preset.centerX, preset.centerY, preset.zoom);
  };

  const visibleEntries = useMemo(() => {
    return nearbyPresences
      .map((presence) => {
        const user = users.find((u) => u.id === presence.userId);
        const college = user ? colleges.find((c) => c.id === user.collegeId) : undefined;
        return user && college ? { presence, user, college } : null;
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .filter(({ presence, user, college }) => {
        if (presence.visibilityScope === 'ghost') return false;
        if (filterMode === 'same_college' && user.collegeId !== currentUser.collegeId) return false;
        if (filterMode === 'friends' && !friendIds.includes(user.id) && user.id !== currentUser.id) {
          return false;
        }
        if (filterMode === 'hack_ready' && !user.openToHackathons) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const match =
            user.fullName.toLowerCase().includes(q) ||
            user.department.toLowerCase().includes(q) ||
            (user.academicYear || '').toLowerCase().includes(q) ||
            college.name.toLowerCase().includes(q) ||
            college.shortName.toLowerCase().includes(q) ||
            presence.approxCity.toLowerCase().includes(q) ||
            presence.approxZone.toLowerCase().includes(q) ||
            user.skills.some((s) => s.toLowerCase().includes(q));
          if (!match) return false;
        }
        return true;
      });
  }, [nearbyPresences, users, colleges, filterMode, searchQuery, currentUser.collegeId, currentUser.id, friendIds]);

  // Group into college clusters when zoomed far out (< 2.2x)
  const collegeClusters = useMemo(() => {
    const groups = new Map<
      string,
      { college: (typeof colleges)[number]; count: number; avgX: number; avgY: number }
    >();
    for (const item of visibleEntries) {
      const prev = groups.get(item.college.id);
      if (!prev) {
        groups.set(item.college.id, {
          college: item.college,
          count: 1,
          avgX: item.presence.worldX,
          avgY: item.presence.worldY,
        });
      } else {
        const nextCount = prev.count + 1;
        groups.set(item.college.id, {
          college: item.college,
          count: nextCount,
          avgX: (prev.avgX * prev.count + item.presence.worldX) / nextCount,
          avgY: (prev.avgY * prev.count + item.presence.worldY) / nextCount,
        });
      }
    }
    return Array.from(groups.values());
  }, [visibleEntries]);

  const selectedEntry = visibleEntries.find((e) => e.user.id === selectedUserId) || null;

  const toggleGhostMode = () => {
    const nextScope: SnapVisibilityMode = isGhostMode ? 'same_college_nearby' : 'ghost';
    updateMySnapPresence({
      approxZone: myPresence?.approxZone || 'Innovation Center & AI Lab',
      xPct: myPresence?.xPct || 54,
      yPct: myPresence?.yPct || 44,
      moodStatus: myPresence?.moodStatus || 'Building CampusVerse 3D 🚀',
      visibilityScope: nextScope,
      durationMinutes: 60,
    });
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-7.5rem)] max-w-7xl flex-col gap-4">
      {/* Top Snap World HUD */}
      <div className="glass-3d flex flex-wrap items-center justify-between gap-3 rounded-3xl px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="ig-btn-gradient flex h-10 w-10 items-center justify-center rounded-2xl shadow-lg">
            <Globe className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="font-display text-lg font-extrabold text-white">
              CampusVerse World Snap Map
            </h2>
            <p className="text-[11px] text-slate-400">
              Explore {visibleEntries.length} opted-in students across verified campuses • Approximate zones only
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student, city, college, skill..."
              className="w-56 rounded-full border border-white/10 bg-slate-900/85 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-fuchsia-500 focus:outline-none"
            />
          </div>

          {[
            { id: 'all', label: 'All Students' },
            { id: 'same_college', label: 'My College' },
            { id: 'friends', label: 'Friends' },
            { id: 'hack_ready', label: 'Hack Ready' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterMode(f.id as typeof filterMode)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                filterMode === f.id
                  ? 'ig-btn-gradient text-white'
                  : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {f.label}
            </button>
          ))}

          <button
            onClick={toggleGhostMode}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              isGhostMode
                ? 'bg-slate-700 text-white ring-1 ring-white/25'
                : 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {isGhostMode ? <EyeOff className="h-3.5 w-3.5" /> : <Radar className="h-3.5 w-3.5" />}
            {isGhostMode ? 'Ghost Mode On' : 'Sharing Approx. Zone'}
          </button>
        </div>
      </div>

      {/* Interactive World Map Stage */}
      <div className="relative flex-1 overflow-hidden rounded-3xl border border-white/15 bg-[#050814] shadow-2xl">
        {/* Quick Region Fly-To Bar */}
        <div className="no-scrollbar absolute left-4 right-4 top-4 z-30 flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setShowListDrawer((v) => !v)}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/85 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-slate-900"
          >
            <Users className="h-3.5 w-3.5 text-cyan-400" />
            {showListDrawer ? 'Hide List' : `Students (${visibleEntries.length})`}
          </button>
          {REGION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => handleRegionClick(preset)}
              className="shrink-0 rounded-full border border-white/15 bg-slate-950/80 px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-md transition hover:border-fuchsia-400/60 hover:text-white"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Zoom Controls */}
        <div className="absolute right-4 top-16 z-30 flex flex-col gap-1.5">
          <button
            onClick={() => setZoom((z) => Math.min(8, Number((z + 0.9).toFixed(2))))}
            title="Zoom In"
            className="rounded-2xl border border-white/15 bg-slate-950/85 p-2.5 text-white backdrop-blur-md hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.9).toFixed(2))))}
            title="Zoom Out"
            className="rounded-2xl border border-white/15 bg-slate-950/85 p-2.5 text-white backdrop-blur-md hover:bg-slate-800"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            onClick={() => flyTo(50, 45, 1)}
            title="Reset World View"
            className="rounded-2xl border border-white/15 bg-slate-950/85 p-2.5 text-cyan-300 backdrop-blur-md hover:bg-slate-800"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <div className="rounded-xl bg-black/60 px-2 py-1 text-center text-[10px] font-bold text-slate-300 backdrop-blur-md">
            {zoom.toFixed(1)}x
          </div>
        </div>

        {/* Pannable & Zoomable World Surface */}
        <div
          onMouseDown={(e) => {
            dragRef.current = {
              active: true,
              startX: e.clientX,
              startY: e.clientY,
              origX: pan.x,
              origY: pan.y,
            };
          }}
          onMouseMove={(e) => {
            if (!dragRef.current.active) return;
            const dx = ((e.clientX - dragRef.current.startX) / window.innerWidth) * (100 / zoom);
            const dy = ((e.clientY - dragRef.current.startY) / window.innerHeight) * (100 / zoom);
            setPan({
              x: Math.max(-45, Math.min(45, dragRef.current.origX + dx)),
              y: Math.max(-40, Math.min(40, dragRef.current.origY + dy)),
            });
          }}
          onMouseUp={() => {
            dragRef.current.active = false;
          }}
          onMouseLeave={() => {
            dragRef.current.active = false;
          }}
          className="relative h-full w-full cursor-grab overflow-hidden active:cursor-grabbing"
        >
          <div
            style={{
              transform: `scale(${zoom}) translate(${pan.x}%, ${pan.y}%)`,
              transformOrigin: 'center center',
              transition: dragRef.current.active ? 'none' : 'transform 450ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="relative h-full w-full"
          >
            {/* World Ocean Graticule & Continents Vector SVG */}
            <svg
              viewBox="0 0 1000 500"
              preserveAspectRatio="none"
              className="pointer-events-none h-full w-full"
            >
              <defs>
                <radialGradient id="oceanGlow" cx="65%" cy="42%" r="60%">
                  <stop offset="0%" stopColor="rgba(56, 189, 248, 0.14)" />
                  <stop offset="50%" stopColor="rgba(139, 92, 246, 0.08)" />
                  <stop offset="100%" stopColor="rgba(5, 8, 20, 1)" />
                </radialGradient>
                <linearGradient id="landGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="rgba(30, 41, 78, 0.92)" />
                  <stop offset="100%" stopColor="rgba(18, 25, 48, 0.96)" />
                </linearGradient>
              </defs>

              <rect width="1000" height="500" fill="url(#oceanGlow)" />

              {/* Latitude & Longitude Grid */}
              {[100, 200, 300, 400].map((y) => (
                <line key={`lat-${y}`} x1="0" y1={y} x2="1000" y2={y} stroke="rgba(148,163,184,0.08)" strokeWidth="0.8" />
              ))}
              {[150, 300, 450, 600, 750, 900].map((x) => (
                <line key={`lng-${x}`} x1={x} y1="0" x2={x} y2="500" stroke="rgba(148,163,184,0.08)" strokeWidth="0.8" />
              ))}

              {/* Simplified Stylized World Continents */}
              <g fill="url(#landGrad)" stroke="rgba(99, 102, 241, 0.32)" strokeWidth="1.1">
                {/* North America */}
                <path d="M90,72 L175,58 L258,72 L292,108 L268,148 L225,188 L196,225 L168,214 L152,182 L114,158 L84,118 Z" />
                {/* Greenland */}
                <path d="M295,38 L355,32 L365,65 L318,74 Z" />
                {/* South America */}
                <path d="M220,248 L272,248 L314,284 L322,334 L286,392 L254,442 L232,422 L222,348 L206,292 Z" />
                {/* Europe */}
                <path d="M448,84 L518,72 L568,88 L572,126 L532,146 L486,144 L452,126 Z" />
                {/* Africa */}
                <path d="M454,162 L528,162 L578,196 L594,252 L564,332 L524,382 L496,356 L476,288 L442,232 Z" />
                {/* Asia + India Subcontinent */}
                <path d="M568,78 L684,64 L816,74 L894,108 L874,166 L822,202 L774,218 L742,238 L718,266 L692,226 L654,202 L608,192 L574,156 Z" />
                {/* Japan / East Islands */}
                <path d="M882,134 L902,126 L908,158 L886,168 Z" />
                {/* Southeast Asia */}
                <path d="M778,242 L826,248 L846,278 L792,282 Z" />
                {/* Australia */}
                <path d="M808,322 L886,314 L916,354 L892,402 L826,396 L798,358 Z" />
              </g>

              {/* Active Campus Heatmap Pulses */}
              {collegeClusters.map((cl) => (
                <circle
                  key={`heat-${cl.college.id}`}
                  cx={cl.avgX * 10}
                  cy={cl.avgY * 5}
                  r={zoom < 2 ? 24 : 12}
                  fill="rgba(236, 72, 153, 0.24)"
                />
              ))}
            </svg>

            {/* Campus Cluster Badges (Zoom < 2.2) OR Individual Student Pins (Zoom >= 2.2) */}
            {zoom < 2.2
              ? collegeClusters.map((cl) => (
                  <button
                    key={cl.college.id}
                    onClick={() => flyTo(cl.avgX, cl.avgY, 5.5)}
                    style={{
                      left: `${cl.avgX}%`,
                      top: `${cl.avgY}%`,
                      transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                    }}
                    className="ig-btn-gradient absolute z-20 flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold text-white shadow-2xl ring-2 ring-white/30"
                  >
                    <Flame className="h-3.5 w-3.5 text-amber-300" />
                    <span>{cl.college.shortName}</span>
                    <span className="rounded-full bg-black/35 px-1.5 py-0.5 text-[10px]">
                      {cl.count}
                    </span>
                  </button>
                ))
              : visibleEntries.map(({ presence, user, college }) => {
                  const isMe = user.id === currentUser.id;
                  const isFriend = friendIds.includes(user.id);
                  const isSameCollege = user.collegeId === currentUser.collegeId;
                  const selected = selectedUserId === user.id;

                  return (
                    <button
                      key={user.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedUserId(user.id);
                      }}
                      style={{
                        left: `${presence.worldX}%`,
                        top: `${presence.worldY}%`,
                        transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                      }}
                      className={`absolute flex flex-col items-center transition ${
                        selected ? 'z-30 scale-110' : 'z-20 hover:z-30'
                      }`}
                    >
                      <span className="mb-1 whitespace-nowrap rounded-full border border-white/20 bg-slate-950/90 px-2 py-0.5 text-[10px] font-semibold text-white shadow-lg">
                        {isMe ? 'You' : user.fullName.split(' ')[0]} • {presence.moodStatus}
                      </span>
                      <div
                        className={`h-11 w-11 rounded-full p-[2.5px] shadow-2xl ${
                          isMe
                            ? 'bg-gradient-to-tr from-cyan-400 to-emerald-400'
                            : isFriend
                            ? 'ig-story-ring'
                            : isSameCollege
                            ? 'bg-gradient-to-tr from-violet-400 to-fuchsia-500'
                            : 'bg-gradient-to-tr from-emerald-400 to-cyan-500'
                        } ${selected ? 'ring-2 ring-white' : ''}`}
                      >
                        <SmartImage
                          src={user.avatarUrl}
                          alt={user.fullName}
                          className="h-full w-full rounded-full object-cover ring-2 ring-[#070a14]"
                        />
                      </div>
                      <span className="mt-0.5 whitespace-nowrap rounded-md bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-cyan-200">
                        {college.code} • {presence.approxCity}
                      </span>
                    </button>
                  );
                })}
          </div>
        </div>

        {/* Left Floating Directory Drawer */}
        {showListDrawer && (
          <div className="glass-3d absolute bottom-4 left-4 top-16 z-30 hidden w-72 flex-col overflow-hidden rounded-3xl lg:flex">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                <Layers className="h-3.5 w-3.5 text-fuchsia-400" />
                Live Students ({visibleEntries.length})
              </span>
              <span className="text-[10px] text-slate-400">Click to Fly</span>
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
              {visibleEntries.map(({ presence, user, college }) => {
                const isSelected = selectedUserId === user.id;
                const isFriend = friendIds.includes(user.id);
                return (
                  <button
                    key={user.id}
                    onClick={() => {
                      setSelectedUserId(user.id);
                      flyTo(presence.worldX, presence.worldY, 5.8);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-2xl p-2 text-left transition ${
                      isSelected ? 'bg-fuchsia-500/20 ring-1 ring-fuchsia-400/50' : 'hover:bg-white/[0.06]'
                    }`}
                  >
                    <SmartImage
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="h-9 w-9 shrink-0 rounded-full object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <p className="truncate text-xs font-bold text-white">{user.fullName}</p>
                        {isFriend && <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />}
                      </div>
                      <p className="truncate text-[10px] text-cyan-300">
                        {college.shortName} • {user.department} {user.academicYear || ''}
                      </p>
                      <p className="truncate text-[10px] text-slate-400">
                        {presence.approxCity} • {presence.approxZone}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected Student Floating 3D Card */}
        {selectedEntry && (
          <motion.div
            key={selectedEntry.user.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-3d absolute bottom-4 right-4 z-30 w-[calc(100%-2rem)] max-w-sm rounded-3xl p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="ig-story-ring rounded-full p-[2px]">
                  <SmartImage
                    src={selectedEntry.user.avatarUrl}
                    alt={selectedEntry.user.fullName}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-display text-sm font-bold text-white">
                      {selectedEntry.user.fullName}
                    </h4>
                    {selectedEntry.user.verified && <BadgeCheck className="h-4 w-4 text-cyan-400" />}
                  </div>
                  <p className="text-xs text-cyan-300">
                    {selectedEntry.college.shortName} • {selectedEntry.user.department}{' '}
                    {selectedEntry.user.academicYear || ''}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedUserId(null)}
                className="rounded-full bg-white/10 p-1 text-slate-300 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-1 rounded-2xl bg-white/[0.04] p-2.5 text-xs">
              <p className="flex items-center gap-1.5 font-medium text-white">
                <MapPin className="h-3.5 w-3.5 text-fuchsia-400" />
                {selectedEntry.presence.approxZone} • {selectedEntry.presence.approxCity}
              </p>
              <p className="text-[11px] text-slate-300">
                Mood: {selectedEntry.presence.moodStatus} • {selectedEntry.presence.expiresAtLabel}
              </p>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1">
              {selectedEntry.user.skills.slice(0, 4).map((sk) => (
                <span
                  key={sk}
                  className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] font-medium text-cyan-200"
                >
                  {sk}
                </span>
              ))}
            </div>

            {selectedEntry.user.id !== currentUser.id && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => sendMeetupWave(selectedEntry.user.id)}
                  className="ig-btn-gradient flex flex-1 items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold text-white"
                >
                  <Hand className="h-3.5 w-3.5" /> Wave 👋
                </button>
                <button
                  onClick={() => openDirectChatWithUser(selectedEntry.user.id)}
                  className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> Chat
                </button>
                <button
                  onClick={() => toggleFriendUser(selectedEntry.user.id)}
                  title="Close Friend"
                  className={`rounded-xl px-2.5 py-2 text-xs font-semibold ${
                    friendIds.includes(selectedEntry.user.id)
                      ? 'bg-amber-500/25 text-amber-300'
                      : 'border border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  <HeartHandshake className="h-4 w-4" />
                </button>
                <button
                  onClick={() => toggleConnectUser(selectedEntry.user.id)}
                  title="Connect"
                  className={`rounded-xl px-2.5 py-2 text-xs font-semibold ${
                    connectedUserIds.includes(selectedEntry.user.id)
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'border border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  {connectedUserIds.includes(selectedEntry.user.id) ? (
                    <UserCheck className="h-4 w-4" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* Bottom Privacy Legend */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-black/70 px-3.5 py-1 text-[10px] text-slate-300 backdrop-blur-md md:flex">
          <Compass className="h-3 w-3 text-cyan-400" />
          <span>Drag to pan • Zoom in/out • Active Campus: {activeCollege.shortName}</span>
        </div>
      </div>
    </div>
  );
};
