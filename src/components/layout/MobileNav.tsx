import React from 'react';
import {
  BookOpen,
  Building2,
  Compass,
  Globe,
  Home,
  MessageCircle,
  PlusSquare,
  Rocket,
  Sparkles,
  User,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import type { NavTab } from '../../types/campus';
import { SmartImage } from '../ui/SmartImage';

export const MobileNav: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    setIsCreateModalOpen,
    setIsAuthModalOpen,
    activeCollege,
  } = useCampus();

  const bottomItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'feed', label: 'Feed', icon: Home },
    { id: 'explore', label: 'Connect', icon: Compass },
    { id: 'world_map', label: 'Map', icon: Globe },
    { id: 'hubs', label: 'Hubs', icon: BookOpen },
    { id: 'hackathons', label: 'Hacks', icon: Rocket },
    { id: 'campus_hub', label: 'Campus', icon: Building2 },
    { id: 'gemini_ai', label: 'AI', icon: Sparkles },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#070a14]/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2.5" onClick={() => setActiveTab('feed')}>
          <div className="ig-btn-gradient flex h-8 w-8 items-center justify-center rounded-xl">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <span className="font-display text-base font-extrabold text-white">
              Campus<span className="ig-gradient-text">Verse</span>
            </span>
            <p className="text-[10px] text-slate-400">{activeCollege.shortName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="rounded-xl bg-white/10 p-2 text-white"
            aria-label="Create"
          >
            <PlusSquare className="h-5 w-5" />
          </button>
          <button
            onClick={() => setActiveTab('messages')}
            className="rounded-xl bg-white/10 p-2 text-white"
            aria-label="Messages"
          >
            <MessageCircle className="h-5 w-5" />
          </button>
          <button onClick={() => setIsAuthModalOpen(true)} className="ig-story-ring rounded-full p-[2px]">
            <SmartImage
              src={currentUser.avatarUrl}
              alt={currentUser.fullName}
              className="h-7 w-7 rounded-full object-cover"
            />
          </button>
        </div>
      </header>

      <nav className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-2xl border border-white/15 bg-[#0b1020]/90 px-2 py-2 shadow-2xl backdrop-blur-2xl lg:hidden">
        {bottomItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-medium transition ${
                active ? 'text-fuchsia-400' : 'text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
