import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, Film, Globe, Lock, Rocket, Sparkles, Trophy, Upload, X } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { compressImageFile } from '../../lib/imageUtils';
import type { FeedPost, StoryItem } from '../../types/campus';

const PRESET_MEDIA = [
  {
    label: 'AI Robotics Lab',
    url: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80',
  },
  {
    label: '3D Spatial UI',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
  },
  {
    label: 'Campus Hackathon',
    url: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
  },
  {
    label: 'Hardware & PCB',
    url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
  },
];

export const CreatePostModal: React.FC = () => {
  const { isCreateModalOpen, setIsCreateModalOpen, addPost, addStory, activeCollege } = useCampus();

  const [mode, setMode] = useState<'post' | 'story'>('post');
  const [postType, setPostType] = useState<FeedPost['postType']>('project');
  const [projectTitle, setProjectTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [mediaUrl, setMediaUrl] = useState(PRESET_MEDIA[0].url);
  const [tagsRaw, setTagsRaw] = useState('CampusVerse, Hackathon, AI');
  const [visibility, setVisibility] = useState<FeedPost['visibility']>('public_cross_college');
  const [storyCategory, setStoryCategory] = useState<StoryItem['category']>('campus_life');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isCreateModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCreateModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCreateModalOpen, setIsCreateModalOpen]);

  if (!isCreateModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) return;

    if (mode === 'story') {
      addStory({
        title: projectTitle.trim() || 'Campus Moment',
        subtitle: caption.trim(),
        mediaUrl,
        category: storyCategory,
      });
    } else {
      addPost({
        postType,
        projectTitle: projectTitle.trim() || undefined,
        caption: caption.trim(),
        mediaUrl,
        tags: tagsRaw
          .split(',')
          .map((t) => t.trim().replace(/^#/, ''))
          .filter(Boolean),
        visibility,
        locationLabel: `${activeCollege.shortName} • ${activeCollege.city}`,
      });
    }

    setProjectTitle('');
    setCaption('');
    setIsCreateModalOpen(false);
  };

  return (
    <div
      onClick={() => setIsCreateModalOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Create and share post or story"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-3d max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl p-6"
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Create & Share on CampusVerse</h2>
            <p className="text-xs text-slate-400">Inspire peers across {activeCollege.shortName} and partner campuses</p>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(false)}
            aria-label="Close create dialog"
            className="rounded-full bg-white/10 p-2 text-slate-300 hover:bg-white/20 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Post vs Story switch */}
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl bg-slate-900/70 p-1">
          <button
            type="button"
            onClick={() => setMode('post')}
            className={`rounded-xl py-2 text-sm font-semibold transition ${
              mode === 'post' ? 'ig-btn-gradient text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Feed Post / Reel
          </button>
          <button
            type="button"
            onClick={() => setMode('story')}
            className={`rounded-xl py-2 text-sm font-semibold transition ${
              mode === 'story' ? 'ig-btn-gradient text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            24h Campus Story
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'post' ? (
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'project', label: 'Project', icon: Rocket },
                { id: 'photo', label: 'Photo', icon: Camera },
                { id: 'reel', label: 'Reel', icon: Film },
                { id: 'achievement', label: 'Win', icon: Trophy },
              ].map((item) => {
                const Icon = item.icon;
                const active = postType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPostType(item.id as FeedPost['postType'])}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border-fuchsia-400 bg-fuchsia-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {(['campus_life', 'hackathon', 'lab_demo', 'club_event', 'achievement'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setStoryCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                    storyCategory === cat
                      ? 'bg-fuchsia-500 text-white'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  {cat.replace('_', ' ')}
                </button>
              ))}
            </div>
          )}

          <input
            type="text"
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            placeholder={mode === 'story' ? 'Story headline (e.g. Robotics Demo)' : 'Headline / Project Name (optional)'}
            className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-500 focus:outline-none"
          />

          <textarea
            rows={3}
            required
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write your caption, tech stack, or invite teammates..."
            className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-500 focus:outline-none"
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-400">Visual Media (Upload, Preset, or URL)</label>
              <label className="flex cursor-pointer items-center gap-1 rounded-full bg-fuchsia-500/20 px-3 py-1 text-[11px] font-semibold text-fuchsia-300 hover:bg-fuchsia-500/30">
                <Upload className="h-3 w-3" />
                {uploadingMedia ? 'Processing...' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const inputEl = e.currentTarget;
                    const file = inputEl.files?.[0];
                    if (!file) return;
                    setUploadError(null);
                    setUploadingMedia(true);
                    try {
                      setMediaUrl(await compressImageFile(file, 900, 0.72));
                    } catch (err) {
                      setUploadError(err instanceof Error ? err.message : 'Could not load selected image.');
                    } finally {
                      setUploadingMedia(false);
                      inputEl.value = '';
                    }
                  }}
                />
              </label>
            </div>
            {uploadError && (
              <p className="mb-2 text-xs text-rose-300">{uploadError}</p>
            )}
            {mediaUrl && (
              <div className="mb-2 overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
                <img src={mediaUrl} alt="Preview" className="h-32 w-full object-cover" />
              </div>
            )}
            <div className="mb-2 flex flex-wrap gap-2">
              {PRESET_MEDIA.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setMediaUrl(preset.url)}
                  className={`rounded-full border px-3 py-1 text-xs transition ${
                    mediaUrl === preset.url
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <input
              type="url"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2 text-xs text-slate-200 focus:border-fuchsia-500 focus:outline-none"
            />
          </div>

          {mode === 'post' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="Tags (comma separated)"
                className="rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-2 text-xs text-white focus:border-fuchsia-500 focus:outline-none"
              />
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 px-3 py-2">
                {visibility === 'public_cross_college' ? (
                  <Globe className="h-4 w-4 text-cyan-400" />
                ) : (
                  <Lock className="h-4 w-4 text-amber-400" />
                )}
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as FeedPost['visibility'])}
                  className="w-full bg-transparent text-xs text-white focus:outline-none"
                >
                  <option value="public_cross_college" className="bg-slate-900">
                    Public • Cross-College
                  </option>
                  <option value="campus_only" className="bg-slate-900">
                    {activeCollege.shortName} Only
                  </option>
                  <option value="department_only" className="bg-slate-900">
                    My Department Only
                  </option>
                </select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="rounded-2xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ig-btn-gradient flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-semibold text-white"
            >
              <Sparkles className="h-4 w-4" />
              Publish Now
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
