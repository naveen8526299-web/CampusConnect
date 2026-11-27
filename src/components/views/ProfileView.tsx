import React, { useState } from 'react';
import { Award, BadgeCheck, Bookmark, Download, Edit3, Lock, RotateCcw, Shield, Sparkles } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { SmartImage } from '../ui/SmartImage';
import { Tilt3DCard } from '../ui/Tilt3DCard';

export const ProfileView: React.FC = () => {
  const {
    currentUser,
    activeCollege,
    posts,
    connectedUserIds,
    updateMyPrivacy,
    updateMyProfile,
    exportMyData,
    resetLocalWorkspace,
    setIsAuthModalOpen,
  } = useCampus();

  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(currentUser.bio);
  const [skillsDraft, setSkillsDraft] = useState(currentUser.skills.join(', '));
  const [galleryTab, setGalleryTab] = useState<'posts' | 'saved' | 'projects'>('posts');

  const myPosts = posts.filter((p) => p.authorId === currentUser.id);
  const savedPosts = posts.filter((p) => p.savedByMe);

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

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* 3D Hero Identity Card */}
      <Tilt3DCard intensity={3.5} className="glass-3d overflow-hidden p-0">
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
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-2xl font-extrabold text-white">
                    {currentUser.fullName}
                  </h2>
                  {currentUser.verified && <BadgeCheck className="h-5 w-5 text-cyan-400" />}
                  <span className="rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-fuchsia-300">
                    {currentUser.role}
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  @{currentUser.handle} • {activeCollege.name} • {currentUser.department}{' '}
                  {currentUser.academicYear ? `• ${currentUser.academicYear}` : ''}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setEditingBio((v) => !v)}
                className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Profile
              </button>
              <button
                onClick={() => setIsAuthModalOpen(true)}
                className="ig-btn-gradient rounded-2xl px-4 py-2 text-xs font-semibold text-white"
              >
                Switch Role / Account
              </button>
            </div>
          </div>

          {/* Bio & Skills Editor or Display */}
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

          {/* Instagram-style Stats */}
          <div className="mt-5 grid grid-cols-4 gap-3 rounded-2xl bg-white/[0.04] p-3 text-center">
            <div>
              <p className="text-base font-extrabold text-white">{myPosts.length}</p>
              <p className="text-[11px] text-slate-400">Posts</p>
            </div>
            <div>
              <p className="text-base font-extrabold text-white">{currentUser.followersCount}</p>
              <p className="text-[11px] text-slate-400">Followers</p>
            </div>
            <div>
              <p className="text-base font-extrabold text-white">{connectedUserIds.length}</p>
              <p className="text-[11px] text-slate-400">Connections</p>
            </div>
            <div>
              <p className="text-base font-extrabold text-amber-300">Lvl {currentUser.level}</p>
              <p className="text-[11px] text-slate-400">{currentUser.xp} XP</p>
            </div>
          </div>
        </div>
      </Tilt3DCard>

      {/* Privacy Controls & Portfolio Gallery */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Granular Privacy & Consent Controls */}
        <div className="glass-3d space-y-3 rounded-3xl p-5 lg:col-span-4">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <Lock className="h-4 w-4 text-emerald-400" />
            Privacy & Consent Controls
          </h3>
          <p className="text-xs text-slate-400">
            Choose exactly what peers and other colleges can see on your profile.
          </p>

          {[
            { key: 'allowCrossCollegeConnect', label: 'Allow Cross-College Discovery' },
            { key: 'showProjectsPublicly', label: 'Show Projects & Achievements' },
            { key: 'showEmail', label: 'Show Institutional Email' },
            { key: 'showAttendance', label: 'Show Attendance Summary' },
            { key: 'showLocation', label: 'Allow Opt-In Campus Check-in' },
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

        {/* Instagram-Style Grid: Posts / Saved / Projects */}
        <div className="glass-3d rounded-3xl p-5 lg:col-span-8">
          <div className="mb-4 flex gap-2 border-b border-white/10 pb-3">
            {[
              { id: 'posts', label: `My Posts (${myPosts.length})`, icon: Sparkles },
              { id: 'projects', label: `Projects (${currentUser.projects.length})`, icon: Award },
              { id: 'saved', label: `Saved (${savedPosts.length})`, icon: Bookmark },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setGalleryTab(t.id as typeof galleryTab)}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    galleryTab === t.id ? 'ig-btn-gradient text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {galleryTab === 'projects' ? (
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
          ) : (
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
