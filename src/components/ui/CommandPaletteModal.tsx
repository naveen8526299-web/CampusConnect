import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Building2,
  CalendarCheck,
  Compass,
  Film,
  Home,
  MapPin,
  MessageCircle,
  PlusSquare,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { useDialogFocusTrap } from '../../lib/useDialogFocusTrap';
import type { NavTab } from '../../types/campus';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CommandItem {
  id: string;
  label: string;
  subtitle: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

const ROUTE_ENTRIES: { id: NavTab; label: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'feed', label: 'Campus Feed & Stories', subtitle: 'Posts, 24h stories, project wins', icon: Home },
  { id: 'explore', label: 'Discover Peers & Faculty', subtitle: 'Filter by skills, college & department', icon: Compass },
  { id: 'world_map', label: 'Coimbatore 50 km Campus Map', subtitle: 'Live campus radar & Rathinam corridor', icon: MapPin },
  { id: 'reels', label: 'Campus Reels', subtitle: 'Short-form demos & build highlights', icon: Film },
  { id: 'messages', label: 'Chats & Live Collaboration', subtitle: 'Direct DMs, squad rooms & voice stage', icon: MessageCircle },
  { id: 'hubs', label: 'Learning Hubs', subtitle: 'Study channels, polls & shared tasks', icon: BookOpen },
  { id: 'hackathon', label: 'Featured Hackathon Event (/hackathon)', subtitle: '3D toy poster, prize draw, hub & team invites', icon: Trophy },
  { id: 'hackathons', label: 'Hackathons & Squads', subtitle: 'Teammates, milestones & AI problem analyzer', icon: Rocket },
  { id: 'study', label: 'Study & Quizzes', subtitle: 'Deadlines, quiet hours & AI practice tests', icon: CalendarCheck },
  { id: 'campus_hub', label: 'Smart Campus Command Hub', subtitle: 'Notices, safety check-ins & admin portal', icon: Building2 },
  { id: 'gemini_ai', label: 'Ask Gemini AI Assistant', subtitle: 'Doubts, code help & study plans', icon: Sparkles },
  { id: 'profile', label: 'Profile & 3D Campus Pass', subtitle: 'Bio, skills, Snap Radar & privacy', icon: User },
];

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({ isOpen, onClose }) => {
  const {
    setActiveTab,
    setIsCreateModalOpen,
    setIsAuthModalOpen,
    colleges,
    setActiveCollegeId,
    users,
    currentUser,
    openDirectChatWithUser,
  } = useCampus();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useDialogFocusTrap(isOpen, dialogRef, onClose, inputRef);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const items: CommandItem[] = useMemo(() => {
    const base: CommandItem[] = [
      ...ROUTE_ENTRIES.map((r) => ({
        id: `route-${r.id}`,
        label: r.label,
        subtitle: r.subtitle,
        group: 'Navigate',
        icon: r.icon,
        action: () => {
          setActiveTab(r.id);
          onClose();
        },
      })),
      {
        id: 'act-create',
        label: 'Create New Post, Reel or Story',
        subtitle: 'Publish update or project showcase across campuses',
        group: 'Quick Actions',
        icon: PlusSquare,
        action: () => {
          onClose();
          setIsCreateModalOpen(true);
        },
      },
      {
        id: 'act-auth',
        label: 'Account, Sign In & ID Verification',
        subtitle: 'Switch account or register with verified campus ID',
        group: 'Quick Actions',
        icon: ShieldCheck,
        action: () => {
          onClose();
          setIsAuthModalOpen(true);
        },
      },
      ...colleges.map((col) => ({
        id: `col-${col.id}`,
        label: `Switch Campus → ${col.shortName}`,
        subtitle: `${col.name} • ${col.city}`,
        group: 'Campuses',
        icon: Building2,
        action: () => {
          setActiveCollegeId(col.id);
          onClose();
        },
      })),
      ...users
        .filter((u) => u.id !== currentUser.id && u.verificationStatus === 'approved')
        .slice(0, 8)
        .map((peer) => ({
          id: `peer-${peer.id}`,
          label: `Message ${peer.fullName}`,
          subtitle: `@${peer.handle} • ${peer.department}`,
          group: 'Verified Peers',
          icon: MessageCircle,
          action: () => {
            openDirectChatWithUser(peer.id);
            onClose();
          },
        })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return base.slice(0, 14);
    return base
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [
    query,
    colleges,
    users,
    currentUser.id,
    setActiveTab,
    onClose,
    setIsCreateModalOpen,
    setIsAuthModalOpen,
    setActiveCollegeId,
    openDirectChatWithUser,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((idx) => (items.length ? (idx + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((idx) => (items.length ? (idx - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].action();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, items, selectedIndex, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Quick navigation and search"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-16 backdrop-blur-md sm:pt-24"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-3d w-full max-w-xl overflow-hidden rounded-3xl border border-cyan-400/25 shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-cyan-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to view, campus, peer, or quick action..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
              />
              <kbd className="hidden rounded-lg border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                ESC
              </kbd>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close command palette"
                className="rounded-xl p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-2">
              {items.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No matching views, campuses, or peers for "{query}".
                </div>
              ) : (
                items.map((item, idx) => {
                  const Icon = item.icon;
                  const selected = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.action}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition ${
                        selected
                          ? 'bg-gradient-to-r from-cyan-500/20 via-violet-500/15 to-transparent text-white ring-1 ring-cyan-400/35'
                          : 'text-slate-300 hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                            selected
                              ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-300'
                              : 'border-white/10 bg-white/[0.04] text-slate-400'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-white">{item.label}</p>
                          <p className="truncate text-[11px] text-slate-400">{item.subtitle}</p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-400">
                        {item.group}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
